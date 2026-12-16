import { NextRequest, NextResponse } from 'next/server';
import {
  appendAuditLog,
  getSupabaseClient,
  loadStore,
  saveStore,
} from '@/lib/store';

export async function GET(req: NextRequest) {
  const groupParam = req.nextUrl.searchParams
    .get('group')
    ?.trim()
    .toUpperCase();
  const filterGroup =
    groupParam === 'INTERVENTION'
      ? 'INTERVENTION'
      : groupParam === 'CONTROL'
      ? 'CONTROL'
      : 'ALL';

  const state = loadStore();
  const supabase = getSupabaseClient();

  appendAuditLog(state, {
    actorRole: 'ADMIN',
    actorId: 'RESEARCHER-ADMIN',
    actionType: 'EXPORT_ANONYMIZED_SPSS_CSV',
    targetEntity: 'questionnaire_responses',
    metadata: {
      filterGroup,
      exportedCohortSize: state.participants.length,
      supabaseSource: Boolean(supabase),
    },
  });
  saveStore(state);

  const headers = [
    'Token_Pseudonim',
    'Cluster_Code',
    'Group_Allocation_X',
    'Consent_Given',
    'Age',
    'Gender',
    'Grade',
    'Prior_HIV_Info',
    'Shared_Device',
    'Pre_PT_Total',
    'Pre_SE_Total',
    'Pre_INT_Total',
    'Pre_HS_Total',
    'Post_PT_Total',
    'Post_SE_Total',
    'Post_INT_Total',
    'Post_HS_Total',
    'Delta_PT',
    'Delta_SE',
    'Delta_INT',
    'Delta_HS',
    'DP1_Rule',
    'DP2_Rule',
    'DP3_Rule',
    'Completed_DP_Count',
    'Fidelity_Min_2of3_DP',
    'Active_Linkage_Requested',
  ];

  const exportFilename =
    filterGroup === 'INTERVENTION'
      ? 'TEPATTES_SPSS_INTERVENTION_GROUP_X1.csv'
      : filterGroup === 'CONTROL'
      ? 'TEPATTES_SPSS_CONTROL_GROUP_X0.csv'
      : 'TEPATTES_SPSS_ALL_GROUPS.csv';

  // Ambil langsung dari View terpisah di Supabase (v_spss_intervention_group / v_spss_control_group)
  if (supabase) {
    try {
      const targetView =
        filterGroup === 'INTERVENTION'
          ? 'v_spss_intervention_group'
          : filterGroup === 'CONTROL'
          ? 'v_spss_control_group'
          : 'v_spss_research_dataset';

      const { data: sbRows, error } = await supabase
        .from(targetView)
        .select('*')
        .order('created_at', { ascending: true });

      if (!error && Array.isArray(sbRows) && sbRows.length > 0) {
        const csvEscape = (val: unknown) => {
          if (val === null || val === undefined) return '';
          const str = String(val);
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        };

        const dbCsvRows = sbRows.map((r) => {
          const dpCount =
            (r.dp1_rule ? 1 : 0) + (r.dp2_rule ? 1 : 0) + (r.dp3_rule ? 1 : 0);
          return [
            r.token_pseudonim,
            r.cluster_code,
            r.group_allocation_x,
            r.consent_given,
            r.usia,
            r.jenis_kelamin,
            r.kelas,
            r.riwayat_info_hiv,
            r.status_perangkat,
            r.pre_pt_total ?? '',
            r.pre_se_total ?? '',
            r.pre_int_total ?? '',
            r.pre_hs_total ?? '',
            r.post_pt_total ?? '',
            r.post_se_total ?? '',
            r.post_int_total ?? '',
            r.post_hs_total ?? '',
            r.delta_pt ?? '',
            r.delta_se ?? '',
            r.delta_int ?? '',
            r.delta_hs ?? '',
            r.dp1_rule ?? '',
            r.dp2_rule ?? '',
            r.dp3_rule ?? '',
            dpCount,
            dpCount >= 2 ? 1 : 0,
            0,
          ]
            .map(csvEscape)
            .join(',');
        });

        const dbCsvContent = [headers.join(','), ...dbCsvRows].join('\n');
        return new NextResponse(dbCsvContent, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${exportFilename}"`,
          },
        });
      }
    } catch {
      // Fallback ke store lokal
    }
  }

  const filteredParticipants =
    filterGroup === 'ALL'
      ? state.participants
      : state.participants.filter((p) => p.groupAllocation === filterGroup);

  const rows = filteredParticipants.map((p) => {
    const pre = state.questionnaires.find(
      (q) =>
        q.participantToken === p.token && q.phase === 'PRETEST' && !q.isDraft
    );
    const post = state.questionnaires.find(
      (q) =>
        q.participantToken === p.token && q.phase === 'POSTTEST' && !q.isDraft
    );
    const pCheckins = state.checkins.filter(
      (c) => c.participantToken === p.token
    );
    const dp1 = pCheckins.find((c) => c.decisionPoint === 'DP1');
    const dp2 = pCheckins.find((c) => c.decisionPoint === 'DP2');
    const dp3 = pCheckins.find((c) => c.decisionPoint === 'DP3');
    const dpCount = pCheckins.length;
    const fidelity = dpCount >= 2 ? 1 : 0;
    const hasLinkage = state.linkageRequests.some(
      (l) => l.participantToken === p.token
    )
      ? 1
      : 0;

    return [
      p.token,
      p.clusterCode,
      p.groupAllocation === 'INTERVENTION' ? 1 : 0,
      p.consentGiven ? 1 : 0,
      p.covariates?.age || '',
      p.covariates?.gender || '',
      p.covariates?.grade || '',
      p.covariates?.priorHivInfo || '',
      p.covariates?.sharedDevice || '',
      pre ? pre.ptTotal : '',
      pre ? pre.seTotal : '',
      pre ? pre.intTotal : '',
      pre ? pre.hsTotal : '',
      post ? post.ptTotal : '',
      post ? post.seTotal : '',
      post ? post.intTotal : '',
      post ? post.hsTotal : '',
      pre && post ? post.ptTotal - pre.ptTotal : '',
      pre && post ? post.seTotal - pre.seTotal : '',
      pre && post ? post.intTotal - pre.intTotal : '',
      pre && post ? post.hsTotal - pre.hsTotal : '',
      dp1 ? dp1.ruleMatched : '',
      dp2 ? dp2.ruleMatched : '',
      dp3 ? dp3.ruleMatched : '',
      dpCount,
      fidelity,
      hasLinkage,
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${exportFilename}"`,
    },
  });
}
