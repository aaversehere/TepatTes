import { NextRequest, NextResponse } from 'next/server';
import { encryptAES256 } from '@/lib/crypto';
import { generateSafeChatTurn, streamSafeChatTurn } from '@/lib/llm-service';
import { scrubPII } from '@/lib/pii-scrubber';
import {
  appendAuditLog,
  getDecryptedChatForParticipant,
  hydrateParticipantFromSupabase,
  loadStore,
  saveStore,
  syncChatMessageToSupabase,
  syncParticipantToSupabase,
} from '@/lib/store';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const token = String(body.token || 'ID-REMAJA-001').trim();
  const groupChoice =
    body.groupAllocation === 'CONTROL' ? 'CONTROL' : 'INTERVENTION';
  const rawMessage = String(body.message || '').trim();
  const wantStream = body.stream !== false;

  if (!rawMessage) {
    return NextResponse.json(
      { error: 'Pesan tidak boleh kosong.' },
      { status: 400 }
    );
  }

  const state = loadStore();
  let participant = await hydrateParticipantFromSupabase(state, token);

  // Auto-provision peserta baru jika menggunakan username acak mandiri (misal Bintang-6789)
  // agar riwayat obrolan terisolasi per pengguna dan tidak tercampur ke ID-REMAJA-001
  if (!participant) {
    const now = new Date().toISOString();
    participant = {
      id: `p-custom-${Date.now()}`,
      username: token.toLowerCase(),
      passwordHash: '',
      token,
      tokenHash: token,
      clusterCode:
        groupChoice === 'CONTROL' ? 'CLUSTER-CTL-01' : 'CLUSTER-INT-01',
      groupAllocation: groupChoice,
      consentGiven: true,
      consentAgeCategory: 'ASSENT_15_17',
      parentalConsentWaiver: true,
      consentTimestamp: now,
      withdrawnAt: null,
      eligible: true,
      currentDay: 1,
      waitlistCrossoverUnlocked: false,
      covariates: null,
      activeCategory: '1A',
      completedVideos: [],
      createdAt: now,
    };
    state.participants.push(participant);
    await syncParticipantToSupabase(participant);
  }

  const existingMessages = getDecryptedChatForParticipant(
    state,
    participant.token
  );
  const storedHistory = existingMessages.map((m) => ({
    role: (m.senderRole === 'USER' ? 'user' : 'assistant') as
      | 'user'
      | 'assistant',
    content: m.content,
  }));

  // Gunakan riwayat obrolan aktif dari klien (penting di Vercel serverless) atau fallback ke Supabase/store
  const rawClientHistory = Array.isArray(body.history) ? body.history : [];
  const clientHistory = rawClientHistory
    .filter(
      (item: unknown): item is { role: string; content: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as { content?: unknown }).content === 'string' &&
        ((item as { role?: unknown }).role === 'user' ||
          (item as { role?: unknown }).role === 'assistant')
    )
    .slice(-12)
    .map((item: { role: string; content: string }) => ({
      role: (item.role === 'user' ? 'user' : 'assistant') as
        | 'user'
        | 'assistant',
      content: scrubPII(item.content).scrubbedText,
    }));

  const conversationHistory =
    clientHistory.length > 0 ? clientHistory : storedHistory;

  // JIKA KLIEN MEMINTA RESPONSE JSON NON-STREAMING (COMPATIBILITY MODE)
  if (!wantStream) {
    const turn = await generateSafeChatTurn({
      rawUserMessage: rawMessage,
      activeCategory: participant.activeCategory || '1A',
      killSwitchActive: state.llmKillSwitch,
      conversationHistory,
    });

    const now = new Date().toISOString();

    const userChatEntry = {
      id: `msg-u-${Date.now()}`,
      participantToken: participant.token,
      senderRole: 'USER' as const,
      encryptedContent: encryptAES256(turn.scrubbedUserMessage),
      piiRedactedCount: turn.piiRedactedCount,
      safetyFlagTriggered: turn.safetyTriggered,
      safetyClassification: turn.safetyClassification,
      safetyBypassMs: turn.safetyExecutionTimeMs,
      modelName: 'USER-INPUT-SCRUBBED',
      systemPromptVersion: turn.systemPromptVersion,
      promptHash: turn.promptHash,
      screenCleared: false,
      createdAt: now,
    };
    state.chatMessages.push(userChatEntry);

    const aiChatEntry = {
      id: `msg-a-${Date.now() + 1}`,
      participantToken: participant.token,
      senderRole: (turn.safetyTriggered ? 'SYSTEM_BYPASS' : 'ASSISTANT') as
        | 'SYSTEM_BYPASS'
        | 'ASSISTANT',
      encryptedContent: encryptAES256(turn.reply),
      piiRedactedCount: 0,
      safetyFlagTriggered: turn.safetyTriggered,
      safetyClassification: turn.safetyClassification,
      safetyBypassMs: turn.safetyExecutionTimeMs,
      modelName: turn.modelName,
      systemPromptVersion: turn.systemPromptVersion,
      promptHash: turn.promptHash,
      screenCleared: false,
      createdAt: new Date(Date.now() + 10).toISOString(),
    };
    state.chatMessages.push(aiChatEntry);

    await syncChatMessageToSupabase(userChatEntry);
    await syncChatMessageToSupabase(aiChatEntry);

    appendAuditLog(state, {
      actorRole: 'SYSTEM',
      actorId: participant.token,
      actionType: turn.safetyTriggered
        ? `SAFETY_BYPASS_${turn.safetyClassification}`
        : 'LLM_CHAT_TURN_COMPLETED',
      targetEntity: 'chat_messages',
      metadata: {
        activeCategory: participant.activeCategory,
        piiRedactedCount: turn.piiRedactedCount,
        piiRedactedTypes: turn.piiRedactedTypes,
        safetyTriggered: turn.safetyTriggered,
        safetyClassification: turn.safetyClassification,
        safetyExecutionTimeMs: turn.safetyExecutionTimeMs,
        usedFallbackTemplate: turn.usedFallbackTemplate,
        modelName: turn.modelName,
        systemPromptVersion: turn.systemPromptVersion,
        promptHash: turn.promptHash.slice(0, 16),
      },
    });

    saveStore(state);

    return NextResponse.json({
      ok: true,
      reply: turn.reply,
      turn,
      messages: getDecryptedChatForParticipant(state, participant.token),
    });
  }

  // MODE REAL-TIME STREAMING (SERVER-SENT EVENTS / SSE)
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const streamGenerator = streamSafeChatTurn({
          rawUserMessage: rawMessage,
          activeCategory: participant.activeCategory || '1A',
          killSwitchActive: state.llmKillSwitch,
          conversationHistory,
        });

        let userSaved = false;

        for await (const chunk of streamGenerator) {
          if (chunk.type === 'chunk') {
            // Simpan pesan user yang sudah di-scrub PII saat stream mulai mengalir pertama kali
            if (!userSaved) {
              userSaved = true;
              const scrubbedInitial = scrubPII(rawMessage);
              state.chatMessages.push({
                id: `msg-u-${Date.now()}`,
                participantToken: participant.token,
                senderRole: 'USER',
                encryptedContent: encryptAES256(scrubbedInitial.scrubbedText),
                piiRedactedCount: scrubbedInitial.redactedCount,
                safetyFlagTriggered: false,
                safetyClassification: 'SAFE',
                safetyBypassMs: 0,
                modelName: 'USER-INPUT-SCRUBBED',
                systemPromptVersion: 'v1.1.0-TEPATTES-CONVERSATIONAL-AI',
                promptHash: '',
                screenCleared: false,
                createdAt: new Date().toISOString(),
              });
            }

            const dataPayload = `data: ${JSON.stringify({
              type: 'chunk',
              text: chunk.text,
            })}\n\n`;
            controller.enqueue(encoder.encode(dataPayload));
          } else if (chunk.type === 'done') {
            const turn = chunk.metadata;

            // Perbarui entri pesan user dengan metadata PII & Safety yang valid
            const lastUserMsg = state.chatMessages.find(
              (m) =>
                m.participantToken === participant.token &&
                m.senderRole === 'USER' &&
                !m.promptHash
            );
            if (lastUserMsg) {
              lastUserMsg.encryptedContent = encryptAES256(
                turn.scrubbedUserMessage
              );
              lastUserMsg.piiRedactedCount = turn.piiRedactedCount;
              lastUserMsg.safetyFlagTriggered = turn.safetyTriggered;
              lastUserMsg.safetyClassification = turn.safetyClassification;
              lastUserMsg.safetyBypassMs = turn.safetyExecutionTimeMs;
              lastUserMsg.promptHash = turn.promptHash;
              lastUserMsg.systemPromptVersion = turn.systemPromptVersion;
            } else if (!userSaved) {
              state.chatMessages.push({
                id: `msg-u-${Date.now()}`,
                participantToken: participant.token,
                senderRole: 'USER',
                encryptedContent: encryptAES256(turn.scrubbedUserMessage),
                piiRedactedCount: turn.piiRedactedCount,
                safetyFlagTriggered: turn.safetyTriggered,
                safetyClassification: turn.safetyClassification,
                safetyBypassMs: turn.safetyExecutionTimeMs,
                modelName: 'USER-INPUT-SCRUBBED',
                systemPromptVersion: turn.systemPromptVersion,
                promptHash: turn.promptHash,
                screenCleared: false,
                createdAt: new Date().toISOString(),
              });
            }

            // Simpan balasan asisten (dienkripsi AES-256)
            const aiStreamEntry = {
              id: `msg-a-${Date.now() + 1}`,
              participantToken: participant.token,
              senderRole: (turn.safetyTriggered ? 'SYSTEM_BYPASS' : 'ASSISTANT') as
                | 'SYSTEM_BYPASS'
                | 'ASSISTANT',
              encryptedContent: encryptAES256(turn.reply),
              piiRedactedCount: 0,
              safetyFlagTriggered: turn.safetyTriggered,
              safetyClassification: turn.safetyClassification,
              safetyBypassMs: turn.safetyExecutionTimeMs,
              modelName: turn.modelName,
              systemPromptVersion: turn.systemPromptVersion,
              promptHash: turn.promptHash,
              screenCleared: false,
              createdAt: new Date(Date.now() + 10).toISOString(),
            };
            state.chatMessages.push(aiStreamEntry);

            const syncedUserMsg =
              lastUserMsg ||
              state.chatMessages
                .slice()
                .reverse()
                .find(
                  (m) =>
                    m.participantToken === participant.token &&
                    m.senderRole === 'USER'
                );
            if (syncedUserMsg) {
              await syncChatMessageToSupabase(syncedUserMsg);
            }
            await syncChatMessageToSupabase(aiStreamEntry);

            appendAuditLog(state, {
              actorRole: 'SYSTEM',
              actorId: participant.token,
              actionType: turn.safetyTriggered
                ? `SAFETY_BYPASS_${turn.safetyClassification}`
                : 'LLM_CHAT_TURN_COMPLETED',
              targetEntity: 'chat_messages',
              metadata: {
                activeCategory: participant.activeCategory,
                piiRedactedCount: turn.piiRedactedCount,
                piiRedactedTypes: turn.piiRedactedTypes,
                safetyTriggered: turn.safetyTriggered,
                safetyClassification: turn.safetyClassification,
                safetyExecutionTimeMs: turn.safetyExecutionTimeMs,
                usedFallbackTemplate: turn.usedFallbackTemplate,
                modelName: turn.modelName,
                systemPromptVersion: turn.systemPromptVersion,
                promptHash: turn.promptHash.slice(0, 16),
              },
            });

            saveStore(state);

            const donePayload = `data: ${JSON.stringify({
              type: 'done',
              metadata: turn,
            })}\n\n`;
            controller.enqueue(encoder.encode(donePayload));
            controller.close();
            return;
          }
        }
        controller.close();
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error ? err.message : 'Terjadi kendala pada streaming.';
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: 'error', message: errorMsg })}\n\n`
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
