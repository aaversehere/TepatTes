import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { decryptAES256, encryptAES256, hashToken } from './crypto';
import {
  CheckinInput,
  DecisionPointId,
  evaluateJitaiRule,
  RuleCategoryCode,
} from './jitai-engine';

export type GroupAllocation = 'INTERVENTION' | 'CONTROL';

export interface ParticipantRecord {
  id: string;
  username: string;
  passwordHash: string;
  token: string;
  tokenHash: string;
  clusterCode: string;
  groupAllocation: GroupAllocation;
  consentGiven: boolean;
  consentAgeCategory: 'ASSENT_15_17' | 'ADULT_18_19' | null;
  parentalConsentWaiver: boolean;
  consentTimestamp: string | null;
  withdrawnAt: string | null;
  eligible: boolean;
  currentDay: number;
  waitlistCrossoverUnlocked: boolean;
  covariates: {
    age?: string;
    gender?: string;
    grade?: string;
    priorHivInfo?: string;
    sharedDevice?: string;
  } | null;
  activeCategory: RuleCategoryCode;
  completedVideos: string[];
  completedModules?: string[];
  createdAt: string;
}

export interface QuestionnaireSubmission {
  id: string;
  participantToken: string;
  phase: 'PRETEST' | 'POSTTEST';
  isDraft: boolean;
  ptTotal: number;
  seTotal: number;
  intTotal: number;
  hsTotal: number;
  itemAnswers: Record<string, number>;
  randomizedOrder: string[];
  submittedAt: string;
}

export interface CheckinSubmission {
  id: string;
  participantToken: string;
  decisionPoint: DecisionPointId;
  dayIndex: number;
  prScore: number;
  pcScore: number;
  stScore: number;
  seScore: number;
  deltaSe: number | null;
  preTestAnxiety: number | null;
  windowPeriodUnderstanding: number | null;
  readinessScore: number | null;
  doubtReadingResult: boolean;
  crisisOrReactiveFlag: boolean;
  ruleMatched: RuleCategoryCode;
  interventionCategory: string;
  llmBypassed: boolean;
  createdAt: string;
}

export interface StoredChatMessage {
  id: string;
  participantToken: string;
  senderRole: 'USER' | 'ASSISTANT' | 'SYSTEM_BYPASS';
  encryptedContent: string;
  piiRedactedCount: number;
  safetyFlagTriggered: boolean;
  safetyClassification: string;
  safetyBypassMs: number;
  modelName: string;
  systemPromptVersion: string;
  promptHash: string;
  screenCleared: boolean;
  createdAt: string;
}

export interface DecryptedChatMessage extends Omit<StoredChatMessage, 'encryptedContent'> {
  content: string;
}

export interface LinkageRequestRecord {
  id: string;
  participantToken: string;
  pathway: 'REACTIVE' | 'NONREACTIVE' | 'INVALID';
  requestType: 'COUNSELOR_CHAT' | 'CALLBACK_REQUEST' | 'KIT_REPLACEMENT';
  highAnxietyPriority: boolean;
  slaTargetHours: number;
  preferredTimeSlot: string;
  anonymousKitCode: string | null;
  retestReminderDate: string | null;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  counselorNotes: string;
  createdAt: string;
  respondedAt: string | null;
}

export interface KitStatusRecord {
  participantToken: string;
  kitCode: string;
  receivedConfirmed: boolean;
  receivedAt: string | null;
  storageChecked: boolean;
  simulationCompleted: boolean;
  selfReportedLineReading: 'UNREAD' | 'NONREACTIVE' | 'REACTIVE' | 'INVALID';
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorRole: 'PARTICIPANT' | 'ADMIN' | 'COUNSELOR' | 'SYSTEM';
  actorId: string;
  actionType: string;
  targetEntity: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AppDatabaseState {
  llmKillSwitch: boolean;
  supabaseConnected: boolean;
  participants: ParticipantRecord[];
  questionnaires: QuestionnaireSubmission[];
  checkins: CheckinSubmission[];
  chatMessages: StoredChatMessage[];
  linkageRequests: LinkageRequestRecord[];
  kitStatuses: KitStatusRecord[];
  auditLogs: AuditLogEntry[];
}

const DATA_FILE_PATH = path.join(process.cwd(), 'data', 'senyap-store.json');

export function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();
  if (
    url &&
    key &&
    url.startsWith('http') &&
    !url.includes('your-project-id') &&
    !key.includes('your-supabase')
  ) {
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return null;
}

/**
 * Helper Sinkronisasi Real-Time ke Tabel Supabase PostgreSQL
 */
export async function syncParticipantToSupabase(participant: ParticipantRecord): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const nowIso = new Date().toISOString();
  try {
    await supabase.from('participants').upsert(
      {
        token: participant.token,
        id: participant.id,
        username: participant.username.toLowerCase(),
        password_hash: participant.passwordHash || '',
        token_hash: participant.tokenHash,
        cluster_code: participant.clusterCode,
        group_allocation: participant.groupAllocation,
        consent_given: participant.consentGiven,
        consent_age_category: participant.consentAgeCategory,
        parental_consent_waiver: participant.parentalConsentWaiver,
        consent_timestamp: participant.consentTimestamp,
        withdrawn_at: participant.withdrawnAt,
        eligible: participant.eligible,
        current_day: participant.currentDay,
        waitlist_crossover_unlocked: participant.waitlistCrossoverUnlocked,
        covariates: participant.covariates || {},
        active_category: participant.activeCategory,
        completed_videos: participant.completedVideos || [],
        completed_modules: participant.completedModules || [],
        updated_at: nowIso,
      },
      { onConflict: 'token' }
    );

    if (participant.groupAllocation === 'INTERVENTION') {
      await supabase.from('control_group_participants').delete().eq('token', participant.token);
      await supabase.from('intervention_group_participants').upsert(
        {
          token: participant.token,
          username: participant.username.toLowerCase(),
          cluster_code: participant.clusterCode || 'CLUSTER-INT-01',
          age: participant.covariates?.age || '',
          gender: participant.covariates?.gender || '',
          grade: participant.covariates?.grade || '',
          prior_hiv_info: participant.covariates?.priorHivInfo || '',
          shared_device: participant.covariates?.sharedDevice || '',
          active_category: participant.activeCategory || '1A',
          completed_videos: participant.completedVideos || [],
          completed_modules: participant.completedModules || [],
          updated_at: nowIso,
        },
        { onConflict: 'token' }
      );
    } else {
      await supabase.from('intervention_group_participants').delete().eq('token', participant.token);
      await supabase.from('control_group_participants').upsert(
        {
          token: participant.token,
          username: participant.username.toLowerCase(),
          cluster_code: participant.clusterCode || 'CLUSTER-CTL-01',
          age: participant.covariates?.age || '',
          gender: participant.covariates?.gender || '',
          grade: participant.covariates?.grade || '',
          prior_hiv_info: participant.covariates?.priorHivInfo || '',
          shared_device: participant.covariates?.sharedDevice || '',
          completed_modules: participant.completedModules || [],
          updated_at: nowIso,
        },
        { onConflict: 'token' }
      );
    }
  } catch {
    // Fallback silent jika jaringan terputus sementara
  }
}

export async function hydrateParticipantFromSupabase(
  state: AppDatabaseState,
  identifierOrToken: string
): Promise<ParticipantRecord | undefined> {
  const clean = identifierOrToken.trim();
  if (!clean) return undefined;
  const supabase = getSupabaseClient();
  if (!supabase) {
    return state.participants.find(
      (p) =>
        p.token.toLowerCase() === clean.toLowerCase() ||
        p.username.toLowerCase() === clean.toLowerCase()
    );
  }

  try {
    const { data: sbUser } = await supabase
      .from('participants')
      .select('*')
      .or(`token.ilike.${clean},username.eq.${clean.toLowerCase()}`)
      .maybeSingle();

    if (sbUser) {
      const mapped: ParticipantRecord = {
        id: sbUser.id,
        username: sbUser.username,
        passwordHash: sbUser.password_hash || '',
        token: sbUser.token,
        tokenHash: sbUser.token_hash,
        clusterCode: sbUser.cluster_code,
        groupAllocation:
          sbUser.group_allocation === 'CONTROL' ? 'CONTROL' : 'INTERVENTION',
        consentGiven: Boolean(sbUser.consent_given),
        consentAgeCategory: sbUser.consent_age_category || 'ASSENT_15_17',
        parentalConsentWaiver: Boolean(sbUser.parental_consent_waiver),
        consentTimestamp: sbUser.consent_timestamp || null,
        withdrawnAt: sbUser.withdrawn_at || null,
        eligible: sbUser.eligible !== false,
        currentDay: Number(sbUser.current_day ?? 0),
        waitlistCrossoverUnlocked: Boolean(sbUser.waitlist_crossover_unlocked),
        covariates: sbUser.covariates || null,
        activeCategory: (sbUser.active_category as RuleCategoryCode) || '1A',
        completedVideos: Array.isArray(sbUser.completed_videos)
          ? sbUser.completed_videos
          : [],
        completedModules: Array.isArray(sbUser.completed_modules)
          ? sbUser.completed_modules
          : [],
        createdAt: sbUser.created_at || new Date().toISOString(),
      };

      const existingIdx = state.participants.findIndex(
        (p) => p.token.toLowerCase() === mapped.token.toLowerCase()
      );
      if (existingIdx >= 0) {
        state.participants[existingIdx] = mapped;
      } else {
        state.participants.push(mapped);
      }

      // Hydrate questionnaires, checkins, and active chat messages for this participant
      const [qRes, cRes, mRes] = await Promise.all([
        supabase
          .from('questionnaire_submissions')
          .select('*')
          .eq('participant_token', mapped.token),
        supabase
          .from('checkins')
          .select('*')
          .eq('participant_token', mapped.token),
        supabase
          .from('chat_messages')
          .select('*')
          .eq('participant_token', mapped.token)
          .order('created_at', { ascending: true }),
      ]);

      if (Array.isArray(qRes.data) && qRes.data.length > 0) {
        state.questionnaires = state.questionnaires.filter(
          (q) => q.participantToken !== mapped.token
        );
        for (const row of qRes.data) {
          state.questionnaires.push({
            id: row.id,
            participantToken: row.participant_token,
            phase: row.phase === 'POSTTEST' ? 'POSTTEST' : 'PRETEST',
            isDraft: Boolean(row.is_draft),
            ptTotal: Number(row.pt_total),
            seTotal: Number(row.se_total),
            intTotal: Number(row.int_total),
            hsTotal: Number(row.hs_total),
            itemAnswers: row.item_answers || {},
            randomizedOrder: Array.isArray(row.randomized_order)
              ? row.randomized_order
              : [],
            submittedAt: row.submitted_at,
          });
        }
      }

      if (Array.isArray(cRes.data) && cRes.data.length > 0) {
        state.checkins = state.checkins.filter(
          (c) => c.participantToken !== mapped.token
        );
        for (const row of cRes.data) {
          state.checkins.push({
            id: row.id,
            participantToken: row.participant_token,
            decisionPoint: row.decision_point as DecisionPointId,
            dayIndex: Number(row.day_index ?? 1),
            prScore: Number(row.pr_score),
            pcScore: Number(row.pc_score),
            stScore: Number(row.st_score),
            seScore: Number(row.se_score),
            deltaSe: row.delta_se !== null ? Number(row.delta_se) : null,
            preTestAnxiety:
              row.pre_test_anxiety !== null ? Number(row.pre_test_anxiety) : null,
            windowPeriodUnderstanding:
              row.window_period_understanding !== null
                ? Number(row.window_period_understanding)
                : null,
            readinessScore:
              row.readiness_score !== null ? Number(row.readiness_score) : null,
            doubtReadingResult: Boolean(row.doubt_reading_result),
            crisisOrReactiveFlag: Boolean(row.crisis_or_reactive_flag),
            ruleMatched: row.rule_matched as RuleCategoryCode,
            interventionCategory: row.intervention_category,
            llmBypassed: Boolean(row.llm_bypassed),
            createdAt: row.created_at,
          });
        }
      }

      if (Array.isArray(mRes.data) && mRes.data.length > 0) {
        state.chatMessages = state.chatMessages.filter(
          (m) => m.participantToken !== mapped.token
        );
        for (const row of mRes.data) {
          state.chatMessages.push({
            id: row.id,
            participantToken: row.participant_token,
            senderRole: row.sender_role,
            encryptedContent: row.encrypted_content,
            piiRedactedCount: Number(row.pii_redacted_count ?? 0),
            safetyFlagTriggered: Boolean(row.safety_flag_triggered),
            safetyClassification: row.safety_classification || 'SAFE',
            safetyBypassMs: Number(row.safety_bypass_ms ?? 0),
            modelName: row.model_name || 'TEPATTES-AI',
            systemPromptVersion:
              row.system_prompt_version || 'v1.1.0-TEPATTES-CONVERSATIONAL-AI',
            promptHash: row.prompt_hash || '',
            screenCleared: Boolean(row.screen_cleared),
            createdAt: row.created_at,
          });
        }
      }

      return mapped;
    }
  } catch {
    // Fallback to local memory
  }

  return state.participants.find(
    (p) =>
      p.token.toLowerCase() === clean.toLowerCase() ||
      p.username.toLowerCase() === clean.toLowerCase()
  );
}

export async function syncQuestionnaireToSupabase(
  submission: QuestionnaireSubmission,
  covariates?: ParticipantRecord['covariates'],
  groupAllocation: GroupAllocation = 'INTERVENTION'
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('questionnaire_submissions').upsert(
      {
        id: submission.id,
        participant_token: submission.participantToken,
        phase: submission.phase,
        is_draft: submission.isDraft,
        pt_total: submission.ptTotal,
        se_total: submission.seTotal,
        int_total: submission.intTotal,
        hs_total: submission.hsTotal,
        item_answers: submission.itemAnswers,
        covariates: covariates || {},
        randomized_order: submission.randomizedOrder,
        submitted_at: submission.submittedAt,
      },
      { onConflict: 'participant_token,phase' }
    );

    const groupTable =
      groupAllocation === 'CONTROL'
        ? 'control_group_questionnaires'
        : 'intervention_group_questionnaires';
    await supabase.from(groupTable).upsert(
      {
        id: submission.id,
        participant_token: submission.participantToken,
        phase: submission.phase,
        is_draft: submission.isDraft,
        pt_total: submission.ptTotal,
        se_total: submission.seTotal,
        int_total: submission.intTotal,
        hs_total: submission.hsTotal,
        item_answers: submission.itemAnswers,
        covariates: covariates || {},
        submitted_at: submission.submittedAt,
      },
      { onConflict: 'participant_token,phase' }
    );
  } catch {
    // Fallback silent
  }
}

export async function syncQuizSubmissionToSupabase(params: {
  id: string;
  participantToken: string;
  groupAllocation: GroupAllocation;
  scoreCount: number;
  totalQuestions: number;
  selections: Record<string, string>;
  submittedAt: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('quiz_submissions').upsert(
      {
        id: params.id,
        participant_token: params.participantToken,
        group_allocation: params.groupAllocation,
        score_count: params.scoreCount,
        total_questions: params.totalQuestions,
        selections: params.selections,
        submitted_at: params.submittedAt,
      },
      { onConflict: 'id' }
    );

    const participantTable =
      params.groupAllocation === 'CONTROL'
        ? 'control_group_participants'
        : 'intervention_group_participants';
    await supabase
      .from(participantTable)
      .update({
        quiz_score: params.scoreCount,
        updated_at: params.submittedAt,
      })
      .eq('token', params.participantToken);
  } catch {
    // Fallback silent
  }
}

export async function syncCheckinToSupabase(checkin: CheckinSubmission): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('checkins').upsert(
      {
        id: checkin.id,
        participant_token: checkin.participantToken,
        decision_point: checkin.decisionPoint,
        day_index: checkin.dayIndex,
        pr_score: checkin.prScore,
        pc_score: checkin.pcScore,
        st_score: checkin.stScore,
        se_score: checkin.seScore,
        delta_se: checkin.deltaSe,
        pre_test_anxiety: checkin.preTestAnxiety,
        window_period_understanding: checkin.windowPeriodUnderstanding,
        readiness_score: checkin.readinessScore,
        doubt_reading_result: checkin.doubtReadingResult,
        crisis_or_reactive_flag: checkin.crisisOrReactiveFlag,
        rule_matched: checkin.ruleMatched,
        intervention_category: checkin.interventionCategory,
        llm_bypassed: checkin.llmBypassed,
        created_at: checkin.createdAt,
      },
      { onConflict: 'participant_token,decision_point' }
    );

    await supabase.from('intervention_group_checkins').upsert(
      {
        id: checkin.id,
        participant_token: checkin.participantToken,
        decision_point: checkin.decisionPoint,
        day_index: checkin.dayIndex,
        pr_score: checkin.prScore,
        pc_score: checkin.pcScore,
        st_score: checkin.stScore,
        se_score: checkin.seScore,
        delta_se: checkin.deltaSe,
        rule_matched: checkin.ruleMatched,
        intervention_category: checkin.interventionCategory,
        created_at: checkin.createdAt,
      },
      { onConflict: 'participant_token,decision_point' }
    );
  } catch {
    // Fallback silent
  }
}

export async function syncChatMessageToSupabase(msg: StoredChatMessage): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('chat_messages').upsert(
      {
        id: msg.id,
        participant_token: msg.participantToken,
        sender_role: msg.senderRole,
        encrypted_content: msg.encryptedContent,
        pii_redacted_count: msg.piiRedactedCount,
        safety_flag_triggered: msg.safetyFlagTriggered,
        safety_classification: msg.safetyClassification,
        safety_bypass_ms: msg.safetyBypassMs,
        model_name: msg.modelName,
        system_prompt_version: msg.systemPromptVersion,
        prompt_hash: msg.promptHash,
        screen_cleared: msg.screenCleared,
        created_at: msg.createdAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Fallback silent
  }
}

export async function markSupabaseChatHistoryCleared(token: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase
      .from('chat_messages')
      .update({ screen_cleared: true })
      .eq('participant_token', token);
  } catch {
    // Fallback silent
  }
}

export async function syncKitStatusToSupabase(kit: KitStatusRecord): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('kit_status').upsert(
      {
        participant_token: kit.participantToken,
        kit_code: kit.kitCode,
        received_confirmed: kit.receivedConfirmed,
        received_at: kit.receivedAt,
        storage_checked: kit.storageChecked,
        simulation_completed: kit.simulationCompleted,
        self_reported_line_reading: kit.selfReportedLineReading,
        updated_at: kit.updatedAt,
      },
      { onConflict: 'participant_token' }
    );
  } catch {
    // Fallback silent
  }
}

export async function syncLinkageToSupabase(reqRecord: LinkageRequestRecord): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('linkage_requests').upsert(
      {
        id: reqRecord.id,
        participant_token: reqRecord.participantToken,
        pathway: reqRecord.pathway,
        request_type: reqRecord.requestType,
        high_anxiety_priority: reqRecord.highAnxietyPriority,
        sla_target_hours: reqRecord.slaTargetHours,
        preferred_time_slot: reqRecord.preferredTimeSlot,
        anonymous_kit_code: reqRecord.anonymousKitCode,
        retest_reminder_date: reqRecord.retestReminderDate,
        status: reqRecord.status,
        counselor_notes: reqRecord.counselorNotes,
        created_at: reqRecord.createdAt,
        responded_at: reqRecord.respondedAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Fallback silent
  }
}

function createInitialSeedState(): AppDatabaseState {
  const now = new Date().toISOString();
  const participants: ParticipantRecord[] = [];
  const kitStatuses: KitStatusRecord[] = [];

  // Bangkitkan N=130 token pseudonim (65 Intervensi X=1, 65 Kontrol X=0) dengan alokasi klaster kelas
  for (let i = 1; i <= 130; i++) {
    const padded = String(i).padStart(3, '0');
    const token = `ID-REMAJA-${padded}`;
    const isIntervention = i <= 65;
    const clusterNum = isIntervention
      ? Math.ceil(i / 22)
      : Math.ceil((i - 65) / 22);
    const clusterCode = isIntervention
      ? `CLUSTER-INT-0${clusterNum}`
      : `CLUSTER-CTL-0${clusterNum}`;

    // Buat 2 akun demo pertama sudah terisi contoh progres agar peneliti bisa langsung menguji
    const isDemoReady = i === 1 || i === 66;
    const defaultUsername =
      i === 1
        ? 'siswa_intervensi'
        : i === 66
        ? 'siswa_kontrol'
        : `remaja_${padded}`;

    participants.push({
      id: `p-${padded}`,
      username: defaultUsername,
      passwordHash: hashToken('123456'),
      token,
      tokenHash: hashToken(token),
      clusterCode,
      groupAllocation: isIntervention ? 'INTERVENTION' : 'CONTROL',
      consentGiven: isDemoReady,
      consentAgeCategory: isDemoReady ? 'ASSENT_15_17' : null,
      parentalConsentWaiver: isDemoReady,
      consentTimestamp: isDemoReady ? now : null,
      withdrawnAt: null,
      eligible: true,
      currentDay: i === 1 ? 4 : i === 66 ? 4 : 0,
      waitlistCrossoverUnlocked: false,
      covariates: isDemoReady
        ? {
            age: '16',
            gender: i === 1 ? 'Perempuan' : 'Laki-laki',
            grade: 'Kelas XI',
            priorHivInfo: 'Pernah',
            sharedDevice: 'Tidak, milik pribadi',
          }
        : null,
      activeCategory: '1A',
      completedVideos: i === 1 ? ['VID-01', 'VID-02'] : [],
      createdAt: now,
    });

    kitStatuses.push({
      participantToken: token,
      kitCode: `OQ-ANON-${padded}`,
      receivedConfirmed: i === 1,
      receivedAt: i === 1 ? now : null,
      storageChecked: i === 1,
      simulationCompleted: i === 1,
      selfReportedLineReading: 'UNREAD',
      updatedAt: now,
    });
  }

  // Contoh data Pretest & Check-in DP1 pada ID-REMAJA-001 agar dasbor & progres langsung hidup
  const demoPretestAnswers: Record<string, number> = {};
  for (let k = 1; k <= 8; k++) {
    demoPretestAnswers[`PT${k}`] = 3;
    demoPretestAnswers[`SE${k}`] = 3;
    demoPretestAnswers[`HS${k}`] = 3;
  }
  for (let k = 1; k <= 6; k++) {
    demoPretestAnswers[`INT${k}`] = 3;
  }

  const questionnaires: QuestionnaireSubmission[] = [
    {
      id: 'q-demo-001',
      participantToken: 'ID-REMAJA-001',
      phase: 'PRETEST',
      isDraft: false,
      ptTotal: 24,
      seTotal: 24,
      intTotal: 18,
      hsTotal: 24,
      itemAnswers: demoPretestAnswers,
      randomizedOrder: Object.keys(demoPretestAnswers),
      submittedAt: now,
    },
    {
      id: 'q-demo-066',
      participantToken: 'ID-REMAJA-066',
      phase: 'PRETEST',
      isDraft: false,
      ptTotal: 25,
      seTotal: 23,
      intTotal: 18,
      hsTotal: 24,
      itemAnswers: demoPretestAnswers,
      randomizedOrder: Object.keys(demoPretestAnswers),
      submittedAt: now,
    },
  ];

  const checkins: CheckinSubmission[] = [
    {
      id: 'chk-demo-dp1',
      participantToken: 'ID-REMAJA-001',
      decisionPoint: 'DP1',
      dayIndex: 1,
      prScore: 2.5,
      pcScore: 4.0,
      stScore: 3.8,
      seScore: 3.0,
      deltaSe: null,
      preTestAnxiety: null,
      windowPeriodUnderstanding: null,
      readinessScore: null,
      doubtReadingResult: false,
      crisisOrReactiveFlag: false,
      ruleMatched: '1A',
      interventionCategory: 'Privacy & Stigma Reassurance',
      llmBypassed: false,
      createdAt: now,
    },
  ];

  const chatMessages: StoredChatMessage[] = [
    {
      id: 'msg-demo-01',
      participantToken: 'ID-REMAJA-001',
      senderRole: 'ASSISTANT',
      encryptedContent: encryptAES256(
        'Halo! Selamat datang di ruang aman & rahasia TepatTes. Identitasmu terlindungi dengan Token Pseudonim. Berdasarkan check-in pertamamu (Kategori 1A: Privacy & Stigma Reassurance), kamu bebas bertanya apa pun seputar HIV, cara kerja kit usap gusi OraQuick®, maupun perlindungan privasi di sini. Ingat bahwa HIVST adalah tes skrining awal dengan masa jendela (window period) 12 minggu.'
      ),
      piiRedactedCount: 0,
      safetyFlagTriggered: false,
      safetyClassification: 'SAFE',
      safetyBypassMs: 0.2,
      modelName: 'SYSTEM-WELCOME-1A',
      systemPromptVersion: 'v1.0.0-TEPATTES-WHO2024-PMK2026',
      promptHash: 'seed-hash',
      screenCleared: false,
      createdAt: now,
    },
  ];

  const linkageRequests: LinkageRequestRecord[] = [
    {
      id: 'lnk-demo-01',
      participantToken: 'ID-REMAJA-002',
      pathway: 'REACTIVE',
      requestType: 'CALLBACK_REQUEST',
      highAnxietyPriority: true,
      slaTargetHours: 2,
      preferredTimeSlot: 'Sore (15.00 - 17.00 WIB) via Chat/Telepon Privat',
      anonymousKitCode: 'OQ-ANON-002',
      retestReminderDate: null,
      status: 'PENDING',
      counselorNotes: '',
      createdAt: now,
      respondedAt: null,
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-init-001',
      actorRole: 'SYSTEM',
      actorId: 'SYSTEM-BOOT',
      actionType: 'INITIALIZE_COHORT_N130',
      targetEntity: 'participants',
      metadata: {
        totalParticipants: 130,
        interventionCount: 65,
        controlCount: 65,
        privacyByDesign: 'UU_PDP_27_2022_AES256',
      },
      createdAt: now,
    },
  ];

  return {
    llmKillSwitch: false,
    supabaseConnected: Boolean(getSupabaseClient()),
    participants,
    questionnaires,
    checkins,
    chatMessages,
    linkageRequests,
    kitStatuses,
    auditLogs,
  };
}

export function loadStore(): AppDatabaseState {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as AppDatabaseState;
      parsed.supabaseConnected = Boolean(getSupabaseClient());
      // Backfill username & passwordHash bila file lama belum memilikinya
      parsed.participants.forEach((p, idx) => {
        if (!p.username) {
          const num = idx + 1;
          p.username =
            num === 1
              ? 'siswa_intervensi'
              : num === 66
              ? 'siswa_kontrol'
              : `remaja_${String(num).padStart(3, '0')}`;
        }
        if (!p.passwordHash) {
          p.passwordHash = hashToken('123456');
        }
      });
      return parsed;
    }
  } catch {
    // Fallback to seed state
  }
  const initial = createInitialSeedState();
  saveStore(initial);
  return initial;
}

export function saveStore(state: AppDatabaseState): void {
  try {
    const dir = path.dirname(DATA_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore write error in read-only edge environments
  }
}

export function appendAuditLog(
  state: AppDatabaseState,
  entry: Omit<AuditLogEntry, 'id' | 'createdAt'>
): AuditLogEntry {
  const newLog: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  state.auditLogs.unshift(newLog);

  // Jika Supabase dikonfigurasi, sinkronkan ke tabel audit_log secara asinkron
  const supabase = getSupabaseClient();
  if (supabase) {
    void Promise.resolve(
      supabase.from('audit_log').insert({
        actor_role: newLog.actorRole,
        actor_id: newLog.actorId,
        action_type: newLog.actionType,
        target_entity: newLog.targetEntity,
        metadata: newLog.metadata,
      })
    ).catch(() => {});
  }

  return newLog;
}

export function getDecryptedChatForParticipant(
  state: AppDatabaseState,
  token: string
): DecryptedChatMessage[] {
  return state.chatMessages
    .filter((m) => m.participantToken === token && !m.screenCleared)
    .map((m) => {
      const { encryptedContent, ...rest } = m;
      return {
        ...rest,
        content: decryptAES256(encryptedContent),
      };
    });
}

export async function recordCheckinAndTriggerJitai(
  state: AppDatabaseState,
  token: string,
  input: CheckinInput,
  dayIndex: number
) {
  const participant = state.participants.find((p) => p.token === token);
  if (!participant) {
    throw new Error('Participant token not found');
  }

  // Ambil skor SE sebelumnya untuk DP2 (menghitung ΔSE = SE2 - SE1)
  const prevCheckins = state.checkins.filter(
    (c) => c.participantToken === token
  );
  const previousSeScore =
    prevCheckins.length > 0
      ? prevCheckins[prevCheckins.length - 1].seScore
      : null;

  const decision = evaluateJitaiRule({
    ...input,
    previousSeScore,
  });

  const checkinRecord: CheckinSubmission = {
    id: `chk-${Date.now()}`,
    participantToken: token,
    decisionPoint: input.decisionPoint,
    dayIndex,
    prScore: input.prScore,
    pcScore: input.pcScore,
    stScore: input.stScore,
    seScore: input.seScore,
    deltaSe: decision.deltaSe,
    preTestAnxiety: input.preTestAnxiety ?? null,
    windowPeriodUnderstanding: input.windowPeriodUnderstanding ?? null,
    readinessScore: input.readinessScore ?? null,
    doubtReadingResult: Boolean(input.doubtReadingResult),
    crisisOrReactiveFlag: Boolean(input.crisisOrReactiveFlag),
    ruleMatched: decision.ruleMatched,
    interventionCategory: decision.interventionCategory,
    llmBypassed: decision.llmBypassed,
    createdAt: new Date().toISOString(),
  };

  // Ganti check-in pada DP yang sama bila sudah ada, atau tambahkan baru
  const existingIdx = state.checkins.findIndex(
    (c) =>
      c.participantToken === token && c.decisionPoint === input.decisionPoint
  );
  if (existingIdx >= 0) {
    state.checkins[existingIdx] = checkinRecord;
  } else {
    state.checkins.push(checkinRecord);
  }

  participant.activeCategory = decision.ruleMatched;
  if (participant.currentDay < dayIndex) {
    participant.currentDay = dayIndex;
  }

  // Tambahkan pesan intervensi otomatis ke ruang chat
  const autoChatMsg: StoredChatMessage = {
    id: `msg-dp-${Date.now()}`,
    participantToken: token,
    senderRole: decision.llmBypassed ? 'SYSTEM_BYPASS' : 'ASSISTANT',
    encryptedContent: encryptAES256(decision.staticTemplateMessage),
    piiRedactedCount: 0,
    safetyFlagTriggered: decision.llmBypassed,
    safetyClassification: decision.llmBypassed
      ? 'REACTIVE_TEST_RESULT'
      : 'SAFE',
    safetyBypassMs: 0.15,
    modelName: decision.llmBypassed
      ? 'HARD-RULE-3B-BYPASS'
      : `JITAI-LAYER1-${decision.ruleMatched}`,
    systemPromptVersion: 'v1.0.0-TEPATTES-WHO2024-PMK2026',
    promptHash: 'layer1-deterministic-trigger',
    screenCleared: false,
    createdAt: new Date().toISOString(),
  };
  state.chatMessages.push(autoChatMsg);

  // Sinkronkan langsung ke Supabase sebelum mengembalikan response
  await Promise.all([
    syncParticipantToSupabase(participant),
    syncCheckinToSupabase(checkinRecord),
    syncChatMessageToSupabase(autoChatMsg),
  ]);

  appendAuditLog(state, {
    actorRole: 'PARTICIPANT',
    actorId: token,
    actionType: `JITAI_${input.decisionPoint}_EVALUATED`,
    targetEntity: 'decision_events',
    metadata: {
      decisionPoint: input.decisionPoint,
      ruleMatched: decision.ruleMatched,
      interventionCategory: decision.interventionCategory,
      llmBypassed: decision.llmBypassed,
      deltaSe: decision.deltaSe,
      auditRationale: decision.auditRationale,
    },
  });

  saveStore(state);
  return { checkinRecord, decision };
}
