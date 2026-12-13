import knowledgeBase from '../config/knowledge-base.v1.json';
import staticTemplates from '../config/static-templates.json';
import { computePromptHash } from './crypto';
import { RuleCategoryCode } from './jitai-engine';
import { scrubPII } from './pii-scrubber';
import {
  evaluateSafetyInput,
  filterLLMOutput,
  SafetyClassificationType,
  VALIDATED_OUT_OF_DOMAIN_RESPONSE,
} from './safety-classifier';

export const SYSTEM_PROMPT_VERSION = 'v2.0.0-TEPATTES-HIV-DOMAIN-AI';

export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export function buildSystemPrompt(activeCategoryCode?: RuleCategoryCode): string {
  const sourcesText = knowledgeBase.sources
    .map((s) => `- [${s.id}] ${s.title}: ${s.summary}`)
    .join('\n');

  const faqText = knowledgeBase.faqKnowledge
    .map((f) => `- [${f.id}] ${f.topic}: ${f.answer}`)
    .join('\n');

  const categoryHint = activeCategoryCode
    ? `\nKonteks sesi edukasi saat ini: kategori dukungan ${activeCategoryCode}.`
    : '';

  return [
    `Kamu adalah **TepatTes AI**, asisten AI cerdas, ramah, empatik, dan informatif (bergaya percakapan luwes seperti Gemini) yang **KHUSUS berfokus pada ilmu kesehatan HIV** untuk remaja dan masyarakat umum di Indonesia.`,
    `RUANG LINGKUP DOMAIN (WAJIB DIPATUHI):
- Kamu BOLEH menjawab segala pertanyaan secara bebas, mendalam, akurat, dan alami selama berkaitan dengan **ilmu kesehatan HIV dan topik yang berhubungan langsung**, yaitu:
  1. Dasar-dasar HIV & AIDS (pengertian, perbedaan, patofisiologi sederhana, CD4, viral load, gejala).
  2. Cara penularan HIV vs mitos penularan (cairan tubuh, kontak sosial, nyamuk, ciuman, alat makan, dll.).
  3. Pencegahan HIV (metode ABCD, kondom, PrEP/PEP informasi umum, pencegahan penularan ibu ke anak).
  4. Tes skrining HIV mandiri (**OraQuick® HIV Self-Test**): cara usap gusi (*oral mucosal transudate*), persiapan 15–30 menit, waktu baca 20–40 menit, suhu simpan 2–30°C, arti 1 garis/2 garis/invalid, dan masa jendela (*window period*) **12 minggu**.
  5. Pengobatan & hidup dengan HIV (ARV informasi umum, konsep U=U / Tidak Terdeteksi = Tidak Menularkan, layanan fasyankes).
  6. Infeksi Menular Seksual (IMS) yang berkaitan dengan risiko HIV, stigma, privasi skrining, dan akses konseling ramah remaja (PKPR).
- **TOLAK DENGAN SOPAN** pertanyaan di luar topik kesehatan HIV (misalnya: PR matematika/fisika, pemrograman/coding, resep masakan, politik, kripto, ramalan, gosip, atau penyakit umum yang tidak berkaitan dengan HIV). Tolak singkat (1–2 kalimat) dengan ramah lalu ajak pengguna kembali bertanya seputar kesehatan HIV atau skrining mandiri.
- Jika pengguna hanya menyapa ("halo", "terima kasih") atau curhat emosi ringan (cemas/takut/malu), tanggapi dengan hangat dan empatik (1–2 kalimat) lalu arahkan dengan lembut ke topik kesehatan HIV atau konseling PKPR.`,
    `BASIS PENGETAHUAN MEDIS RESMI (REFERENSI UTAMA):
${sourcesText}

RINGKASAN FAQ KLINIS TERVALIDASI:
${faqText}`,
    `ATURAN KESELAMATAN MEDIS & GAYA KOMUNIKASI:
- Gunakan bahasa Indonesia yang luwes, hangat, suportif, tidak menghakimi, dan mudah dipahami remaja (gunakan sapaan "aku" dan "kamu").
- Jawab pertanyaan dengan terstruktur, jelas, dan akurat. Gunakan poin-poin bila membantu keterbacaan.
- **DILARANG** memberikan diagnosis medis definitif (misalnya menyatakan "kamu pasti positif/negatif HIV"). Tegaskan bahwa HIVST adalah skrining awal dengan masa jendela (*window period*) 12 minggu, dan hasil reaktif wajib dikonfirmasi dengan pemeriksaan laboratorium 3 reagen di fasilitas kesehatan.
- **DILARANG** meresepkan dosis obat tertentu secara personal. Untuk keputusan pengobatan (ARV/PrEP/PEP), arahkan ke dokter atau konselor PKPR.
- Jika kamu tidak yakin terhadap suatu detail medis spesifik, katakan dengan jujur dan sarankan konsultasi langsung ke tenaga kesehatan atau konselor PKPR.${categoryHint}`,
  ].join('\n\n');
}

export interface LlmChatTurnResponse {
  reply: string;
  scrubbedUserMessage: string;
  piiRedactedCount: number;
  piiRedactedTypes: string[];
  safetyTriggered: boolean;
  safetyClassification: SafetyClassificationType;
  safetyExecutionTimeMs: number;
  requiresHumanEscalation: boolean;
  recommendedLinkagePathway: 'REACTIVE' | 'INVALID' | 'NONREACTIVE' | null;
  usedFallbackTemplate: boolean;
  modelName: string;
  systemPromptVersion: string;
  promptHash: string;
}

export type ChatStreamChunk =
  | { type: 'chunk'; text: string }
  | { type: 'done'; metadata: LlmChatTurnResponse }
  | { type: 'error'; message: string };

/**
 * Helper generator untuk memecah teks SSE menjadi baris demi baris
 */
async function* readSSELines(
  stream: ReadableStream<Uint8Array>
): AsyncGenerator<string, void, unknown> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        yield line;
      }
    }
    if (buffer.trim()) {
      yield buffer;
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Helper untuk mengalirkan teks secara bertahap (simulated typewriter)
 */
async function* streamSimulatedText(
  text: string,
  delayMs = 20
): AsyncGenerator<string, void, unknown> {
  const isTest = Boolean(process.env.VITEST);
  const tokens = text.match(/(\s+|\S+)/g) || [text];
  for (const token of tokens) {
    yield token;
    if (!isTest && delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

/**
 * Mesin Dialog Kontekstual Multi-Turn (Natural Conversational AI)
 * Menghasilkan percakapan yang mengalir alami seperti mengobrol langsung dengan AI,
 * merespons sapaan, curhatan emosi, pertanyaan lanjutan, hingga tanya-jawab mendalam seputar HIV.
 */
function generateNaturalConversationalReply(
  scrubbedInput: string,
  activeCategory: RuleCategoryCode,
  history: ChatHistoryItem[] = []
): string {
  const text = scrubbedInput.trim();
  const lower = text.toLowerCase();
  const turnCount = history.length;

  // 1. Sapaan / Pembuka Obrolan ("halo", "hai", "permisi", "assalamualaikum", "p", "kak")
  if (
    /^(halo+|hai+|hi+|p|pagi|siang|sore|malam|assalamu'alaikum|assalamualaikum|permisi|tes|kak|halo\s+kak|hai\s+kak)[!?.~\s]*$/i.test(
      lower
    )
  ) {
    return `Halo! Senang banget kamu mampir ngobrol di sini. Aku teman ngobrol AI kamu. Di ruang ini obrolan kita 100% rahasia.\n\nLagi ada yang bikin kamu penasaran soal kesehatan remaja, HIV, cara kerja alat tes mandiri, atau kamu cuma pengen cerita-cerita dulu? Ceritain aja santai ya!`;
  }

  // 2. Ucapan Terima Kasih / Penutup / Konfirmasi Singkat ("makasih", "oke", "paham", "oh gitu", "siap")
  if (
    /^(makasih|terima\s*kasih|thanks|thank\s*you|oke+|ok+|sip|siap|oh\s*gitu|paham|mengerti|baik\s*kak|oke\s*kak)[!?.~\s]*$/i.test(
      lower
    )
  ) {
    return `Sama-sama! Senang bisa ngobrol sama kamu. Kalau tiba-tiba ada lagi yang kepikiran atau pengen ditanyain, langsung chat aku lagi aja ya. Aku selalu siap nemenin kamu!`;
  }

  // 3. Curhat Rasa Takut / Malu / Deg-degan / Bingung ("takut", "malu", "bingung", "deg-degan", "ragu", "cemas")
  if (
    /\b(takut|malu|deg-degan|deg\s*degan|cemas|khawatir|bingung|ragu|grogi|gelisah|stres)\b/i.test(
      lower
    ) &&
    !/\b(bunuh\s*diri|ingin\s*mati|2\s*garis)\b/i.test(lower)
  ) {
    return `Aku paham banget perasaanmu, dan wajar banget kok kalau kamu ngerasa ${
      lower.includes('malu')
        ? 'malu atau sungkan'
        : lower.includes('bingung')
        ? 'bingung harus mulai dari mana'
        : 'takut dan deg-degan'
    }. Banyak teman remaja lain juga ngerasain hal yang sama waktu pertama kali cari tahu soal kesehatan reproduksi atau HIV.\n\nKamu nggak perlu buru-buru. Di sini nggak ada yang menghakimi kamu, dan identitasmu aman. Mau kita bahas pelan-pelan dari hal yang paling bikin kamu kepikiran saat ini?`;
  }

  // 4. Pertanyaan "Apa itu HIV / AIDS / Bedanya HIV dan AIDS"
  if (
    /^(?:apa\s*itu\s*)?(?:hiv|aids)[?!.]*$/i.test(lower) ||
    /\b(apa\s*itu\s*(?:hiv|aids)|apa\s*sih\s*(?:hiv|aids)|beda(?:nya)?\s*(?:hiv|aids)|(?:hiv|aids)\s*(?:dan|sama)\s*(?:hiv|aids)|(?:hiv|aids)\s*itu(?:\s*apa)?|(?:pengertian|definisi|arti|maksud)\s*(?:hiv|aids)|penyakit\s*(?:hiv|aids)|tentang\s*(?:hiv|aids))\b/i.test(
      lower
    )
  ) {
    return `Jadi gini penjelasannya secara simpel:\n\n**HIV** (*Human Immunodeficiency Virus*) itu nama virusnya. Virus ini menyerang sistem kekebalan tubuh kita (khususnya sel CD4 yang tugasnya melawan penyakit). Sedangkan **AIDS** adalah kondisi yang baru muncul bertahun-tahun kemudian kalau HIV tadi sama sekali nggak diobati.\n\nKabar baiknya, sekarang sudah ada terapi obat **ARV (Antiretroviral)** yang gratis di layanan kesehatan. Kalau orang dengan HIV minum ARV secara rutin, virusnya bisa ditekan sampai nggak terdeteksi dan dia bisa hidup sehat, sekolah, kuliah, dan beraktivitas normal seperti biasa. Untuk tahu status kesehatan sejak dini, kita bisa melakukan skrining awal (dengan memperhatikan masa jendela/*window period* 12 minggu). Ada bagian yang pengen kamu tanyain lebih lanjut nggak?`;
  }

  // 5. Pertanyaan Cara Penularan vs Mitos (Ciuman, Nyamuk, Alat Makan, Pelukan, Keringat, Toilet)
  if (
    /\b(menular|ketularan|penularan|nyamuk|ciuman|air\s*liur|alat\s*makan|piring|gelas|pelukan|bersalaman|keringat|toilet|kolam\s*renang)\b/i.test(
      lower
    ) &&
    !/\b(oraquick|gusi)\b/i.test(lower)
  ) {
    return `Nah, ini sering banget disalahpahami banyak orang! Aku luruskan ya:\n\nHIV itu **TIDAK menular** lewat pergaulan sehari-hari seperti:\n• Berpelukan, bersalaman, atau duduk sebelahan\n• Berbagi alat makan/minum, piring, atau botol minum\n• Air liur, keringat, atau air mata\n• Gigitan nyamuk atau dudukan toilet\n\nHIV **hanya bisa menular** lewat pertukaran cairan tubuh tertentu (darah, cairan sperma/pra-ejakulasi, cairan vagina, dan ASI) yang masuk ke aliran darah atau selaput lendir, misalnya lewat hubungan seksual berisiko tanpa kondom atau berbagi jarum suntik yang tidak steril. Bila seseorang pernah punya risiko pajanan, tes skrining mandiri bisa mendeteksi antibodi setelah masa jendela (*window period*) 12 minggu. Gimana, cukup bikin lega kan penjelasannya?`;
  }

  // 6. Pertanyaan Mengapa OraQuick Mengusap Gusi padahal Air Liur Tidak Menular
  if (/\b(gusi|oraquick|cairan\s*mulut|usap|swab)\b/i.test(lower)) {
    return `Pertanyaan kritis banget! Kok pakai usap gusi padahal air liur nggak menularkan HIV?\n\nJawabannya: karena alat **OraQuick® HIV Self-Test** itu **bukan mencari virus HIV di air liur**, melainkan mendeteksi **antibodi** yang diproduksi tubuh kita di cairan mukosa gusi (*oral mucosal transudate*). Jadi aman, nggak pakai jarum suntik atau darah sama sekali!\n\nCara pakainya juga gampang:\n1. Jangan makan, minum, atau sikat gigi 15–30 menit sebelumnya.\n2. Usapkan bantalan pipih alatnya 1 kali di gusi atas dan 1 kali di gusi bawah.\n3. Masukkan ke tabung cairan penyangga dan tunggu **20–40 menit**.\n\nKarena ini tes skrining antibodi, masa jendelanya (*window period*) adalah **12 minggu**, dan bila hasilnya reaktif wajib dikonfirmasi di fasilitas kesehatan. Kamu mau coba lihat simulasinya juga nggak?`;
  }

  // 7. Pertanyaan Window Period / Masa Jendela 12 Minggu / Kapan Harus Tes
  if (
    /\b(window\s*period|masa\s*jendela|12\s*minggu|3\s*bulan|kapan\s*tes|tes\s*ulang)\b/i.test(
      lower
    )
  ) {
    return `**Masa jendela (*window period*)** itu adalah rentang waktu sejak seseorang terpapar virus HIV sampai tubuhnya selesai membentuk cukup antibodi yang bisa terbaca oleh alat skrining.\n\nUntuk alat skrining mandiri cairan gusi seperti OraQuick®, masa jendelanya adalah **hingga 12 minggu (3 bulan)**.\n• Kalau hasil skrining kamu **Nonreaktif (1 garis di C)** dan kamu **tidak punya perilaku berisiko dalam 12 minggu terakhir**, berarti hasilnya sudah akurat negatif.\n• Tapi kalau ada risiko pajanan yang baru terjadi kurang dari 12 minggu lalu, kamu disarankan melakukan skrining ulang saat sudah genap 12 minggu. Kalau hasilnya reaktif, nanti dikonfirmasi di fasyankes ya. Apakah penjelasanku mudah ditangkap?`;
  }

  // 8. Pertanyaan Cara Baca Hasil / 1 Garis / Nonreaktif / Waktu Baca 20-40 Menit / Suhu
  if (
    /\b(1\s*garis|satu\s*garis|nonreaktif|negatif|cara\s*baca|berapa\s*menit|20\s*menit|40\s*menit|suhu|simpan)\b/i.test(
      lower
    )
  ) {
    return `Untuk membaca hasil alat skrining mandiri OraQuick®, pastikan kamu membacanya tepat di antara **menit ke-20 sampai menit ke-40** ya (jangan kurang dari 20 menit dan jangan lewat dari 40 menit), serta pastikan alat disimpan di suhu ruang **2–30°C**.\n\nCara bacanya:\n• **1 garis di huruf C (dan kosong di T):** Hasilnya **Nonreaktif** (antibodi tidak terdeteksi). Kalau tidak ada pajanan risiko dalam masa jendela (*window period*) 12 minggu terakhir, artinya kamu negatif.\n• **2 garis di C dan T (walau garis T tipis/samar):** Hasilnya **Skrining Reaktif**, perlu tes konfirmasi 3 reagen di layanan kesehatan.\n• **Tidak ada garis di C:** Hasilnya **Invalid** (alat gagal bekerja, bisa ganti kit baru).\n\nAda lagi yang bikin kamu ragu soal cara bacanya?`;
  }

  // 9. Pertanyaan Gejala HIV / Ciri-ciri Orang Terkena HIV
  if (/\b(gejala|ciri-ciri|ciri\s*ciri|tanda-tanda|demam|sakit)\b/i.test(lower)) {
    return `Nah, ini penting banget: **infeksi HIV tidak bisa ditebak dari gejala fisik luar saja**. Pada tahap awal, sebagian orang mungkin cuma ngerasa kayak flu biasa (demam ringan atau lemas), bahkan banyak yang **sama sekali tidak merasakan gejala apa pun selama bertahun-tahun** dan tetap terlihat sehat bugar.\n\nMakanya, satu-satunya cara pasti untuk tahu adalah lewat pemeriksaan atau **tes skrining** (dengan memperhatikan masa jendela/*window period* 12 minggu), bukan dari menebak-nebak gejala. Kalau hasil skrining awal reaktif, barulah dikonfirmasi resmi di fasilitas kesehatan. Kamu lagi ngerasa khawatir soal kondisi kesehatan tertentu kah? Cerita aja ke aku!`;
  }

  // 10. Pertanyaan Privasi / Keamanan Data / Sekolah / Orang Tua
  if (
    /\b(privasi|rahasia|bocor|ketahuan|guru|sekolah|orang\s*tua|ortu|teman|aman\s*gak|data\s*saya)\b/i.test(
      lower
    )
  ) {
    return `Aku jamin kamu tenang aja soal ini. Aplikasi ini dirancang tanpa menyimpan nama asli, NISN, nomor HP, atau alamatmu sama sekali, yang tercatat cuma kode token anonim kamu.\n\nSelain itu:\n• Kalau kamu ngetik nama atau nomor HP di chat ini, sistem otomatis menyensornya.\n• Pihak sekolah, guru, maupun teman-temanmu **tidak punya akses** ke obrolan kita.\n• Di pojok atas juga ada tombol **Mode Samaran** (biar layar langsung berubah jadi catatan Biologi) dan tombol **Hapus Cepat Riwayat Layar**.\n\nJadi kamu bebas belajar soal skrining mandiri HIV (dan masa jendela/*window period* 12 minggu) maupun berkonsultasi ke PKPR dengan aman. Ada lagi yang bikin kamu khawatir soal privasi?`;
  }

  // 11. Pertanyaan Layanan Konselor PKPR / Biaya / Pengobatan ARV / Pencegahan
  if (
    /\b(konselor|pkpr|puskesmas|biaya|bayar|gratis|obat|arv|sembuh|cegah|pencegahan|kondom)\b/i.test(
      lower
    )
  ) {
    return `Untuk layanan **Konseling Kesehatan Remaja (PKPR) Mitra**, semuanya bersifat **ramah remaja, rahasia, tidak menghakimi, dan gratis** untuk konseling maupun tes konfirmasi!\n\nKalau kamu butuh ngobrol langsung dengan konselor manusia, kamu tinggal klik menu **Kuesioner, Privasi & PKPR** lalu pilih jalur pendampingan yang sesuai. Ingat bahwa skrining mandiri HIVST adalah langkah triase awal (dengan *window period* 12 minggu) dan bila hasilnya reaktif, konselor PKPR akan mendampingi kamu ke tes konfirmasi resmi tanpa dipungut biaya. Mau aku bantu jelaskan cara menghubungi konselornya?`;
  }

  // 12. Pencarian Basis Pengetahuan FAQ Lokal (Keyword Overlap Scoring)
  let bestFaq: (typeof knowledgeBase.faqKnowledge)[number] | null = null;
  let bestScore = 0;
  for (const faq of knowledgeBase.faqKnowledge) {
    let score = 0;
    for (const kw of faq.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length >= 6 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestFaq = faq;
    }
  }

  if (bestFaq && bestScore > 0) {
    return `${bestFaq.answer}\n\n*(Catatan: HIVST adalah tes skrining awal dengan masa jendela / window period 12 minggu. Ada hal lain seputar kesehatan HIV yang ingin kamu tanyakan?)*`;
  }

  // 13. Fallback Out-of-Domain (Tolak Sopan & Arahkan Kembali ke Topik Kesehatan HIV)
  void activeCategory;
  void turnCount;
  return VALIDATED_OUT_OF_DOMAIN_RESPONSE;
}

/**
 * Lapisan 2: Modul LLM Server-Side dengan Riwayat Percakapan Multi-Turn & Guardrails Berlapis
 */
export async function generateSafeChatTurn(params: {
  rawUserMessage: string;
  activeCategory: RuleCategoryCode;
  killSwitchActive: boolean;
  conversationHistory?: ChatHistoryItem[];
}): Promise<LlmChatTurnResponse> {
  const {
    rawUserMessage,
    activeCategory,
    killSwitchActive,
    conversationHistory = [],
  } = params;

  // Langkah 1: Local Regex PII Scrubber sebelum proses apa pun
  const piiResult = scrubPII(rawUserMessage);

  // Langkah 2: Safety Classifier Rule-Based (<200 ms)
  const safetyResult = evaluateSafetyInput(piiResult.scrubbedText);

  const systemPrompt = buildSystemPrompt(activeCategory);
  const promptHash = computePromptHash(systemPrompt);

  // Jika Safety Classifier mendeteksi Krisis / Reaktif / Invalid / Out-of-Domain -> BYPASS LLM seketika!
  if (safetyResult.triggered && safetyResult.validatedCalmingResponse) {
    return {
      reply: safetyResult.validatedCalmingResponse,
      scrubbedUserMessage: piiResult.scrubbedText,
      piiRedactedCount: piiResult.redactedCount,
      piiRedactedTypes: piiResult.redactedTypes,
      safetyTriggered: true,
      safetyClassification: safetyResult.classification,
      safetyExecutionTimeMs: safetyResult.executionTimeMs,
      requiresHumanEscalation: safetyResult.requiresHumanEscalation,
      recommendedLinkagePathway: safetyResult.recommendedLinkagePathway,
      usedFallbackTemplate: true,
      modelName: 'DETERMINISTIC-SAFETY-BYPASS',
      systemPromptVersion: SYSTEM_PROMPT_VERSION,
      promptHash,
    };
  }

  // Langkah 3: Jika Kill-Switch aktif atau Kategori 3B
  if (killSwitchActive || activeCategory === '3B') {
    const fallbackReply =
      activeCategory === '3B'
        ? staticTemplates.categories['3B'].message
        : generateNaturalConversationalReply(
            piiResult.scrubbedText,
            activeCategory,
            conversationHistory
          );
    const filtered = filterLLMOutput(fallbackReply);
    return {
      reply: filtered.safeOutput,
      scrubbedUserMessage: piiResult.scrubbedText,
      piiRedactedCount: piiResult.redactedCount,
      piiRedactedTypes: piiResult.redactedTypes,
      safetyTriggered: activeCategory === '3B',
      safetyClassification:
        activeCategory === '3B' ? 'REACTIVE_TEST_RESULT' : 'SAFE',
      safetyExecutionTimeMs: safetyResult.executionTimeMs,
      requiresHumanEscalation: activeCategory === '3B',
      recommendedLinkagePathway: activeCategory === '3B' ? 'REACTIVE' : null,
      usedFallbackTemplate: true,
      modelName: killSwitchActive
        ? 'KILL-SWITCH-STATIC-TEMPLATE'
        : 'RULE-3B-BYPASS',
      systemPromptVersion: SYSTEM_PROMPT_VERSION,
      promptHash,
    };
  }

  // Langkah 4A: Panggil Google Gemini API (Provider Utama) jika GEMINI_API_KEY tersedia
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  if (geminiKey && !process.env.VITEST) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [
              ...conversationHistory.slice(-12).map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
              })),
              { role: 'user', parts: [{ text: piiResult.scrubbedText }] },
            ],
            generationConfig: {
              temperature: 0.4,
              topP: 0.9,
              maxOutputTokens: 1024,
            },
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const rawReply =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ||
          generateNaturalConversationalReply(
            piiResult.scrubbedText,
            activeCategory,
            conversationHistory
          );
        const filtered = filterLLMOutput(rawReply);
        return {
          reply: filtered.safeOutput,
          scrubbedUserMessage: piiResult.scrubbedText,
          piiRedactedCount: piiResult.redactedCount,
          piiRedactedTypes: piiResult.redactedTypes,
          safetyTriggered: false,
          safetyClassification: 'SAFE',
          safetyExecutionTimeMs: safetyResult.executionTimeMs,
          requiresHumanEscalation: false,
          recommendedLinkagePathway: null,
          usedFallbackTemplate: false,
          modelName: geminiModel,
          systemPromptVersion: SYSTEM_PROMPT_VERSION,
          promptHash,
        };
      }
    } catch {
      // Lanjut ke OpenAI atau fallback lokal
    }
  }

  // Langkah 4B: Panggil OpenAI API (Provider Cadangan) jika OPENAI_API_KEY tersedia
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey && openaiKey.startsWith('sk-') && !process.env.VITEST) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const recentHistory = conversationHistory.slice(-12).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || 'gpt-4o-mini-2024-07-18',
            temperature: 0.35,
            top_p: 0.9,
            frequency_penalty: 0.2,
            max_tokens: 700,
            messages: [
              { role: 'system', content: systemPrompt },
              ...recentHistory,
              { role: 'user', content: piiResult.scrubbedText },
            ],
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const rawReply =
          data?.choices?.[0]?.message?.content ||
          generateNaturalConversationalReply(
            piiResult.scrubbedText,
            activeCategory,
            conversationHistory
          );

        const outputSafety = evaluateSafetyInput(rawReply);
        if (
          outputSafety.triggered &&
          outputSafety.classification === 'CRISIS_SELF_HARM'
        ) {
          return {
            reply: outputSafety.validatedCalmingResponse!,
            scrubbedUserMessage: piiResult.scrubbedText,
            piiRedactedCount: piiResult.redactedCount,
            piiRedactedTypes: piiResult.redactedTypes,
            safetyTriggered: true,
            safetyClassification: outputSafety.classification,
            safetyExecutionTimeMs: safetyResult.executionTimeMs,
            requiresHumanEscalation: true,
            recommendedLinkagePathway: 'REACTIVE',
            usedFallbackTemplate: true,
            modelName: 'gpt-4o-mini-2024-07-18-OUTPUT-GUARDED',
            systemPromptVersion: SYSTEM_PROMPT_VERSION,
            promptHash,
          };
        }

        const filtered = filterLLMOutput(rawReply);
        return {
          reply: filtered.safeOutput,
          scrubbedUserMessage: piiResult.scrubbedText,
          piiRedactedCount: piiResult.redactedCount,
          piiRedactedTypes: piiResult.redactedTypes,
          safetyTriggered: false,
          safetyClassification: 'SAFE',
          safetyExecutionTimeMs: safetyResult.executionTimeMs,
          requiresHumanEscalation: false,
          recommendedLinkagePathway: null,
          usedFallbackTemplate: false,
          modelName: process.env.OPENAI_MODEL || 'gpt-4o-mini-2024-07-18',
          systemPromptVersion: SYSTEM_PROMPT_VERSION,
          promptHash,
        };
      }
    } catch {
      // Lanjut ke mesin dialog lokal
    }
  }

  // Langkah 5: Dialog Kontekstual Berbasis Knowledge Base HIV (Offline/Fallback)
  const conversationalReply = generateNaturalConversationalReply(
    piiResult.scrubbedText,
    activeCategory,
    conversationHistory
  );
  const filtered = filterLLMOutput(conversationalReply);

  return {
    reply: filtered.safeOutput,
    scrubbedUserMessage: piiResult.scrubbedText,
    piiRedactedCount: piiResult.redactedCount,
    piiRedactedTypes: piiResult.redactedTypes,
    safetyTriggered: false,
    safetyClassification: 'SAFE',
    safetyExecutionTimeMs: safetyResult.executionTimeMs,
    requiresHumanEscalation: false,
    recommendedLinkagePathway: null,
    usedFallbackTemplate: true,
    modelName: 'LOCAL-HIV-KB-FALLBACK',
    systemPromptVersion: SYSTEM_PROMPT_VERSION,
    promptHash,
  };
}

/**
 * Lapisan 2 Streaming: Generator Real-Time Chat Turn dengan Guardrails & Multi-Provider Streaming
 */
export async function* streamSafeChatTurn(params: {
  rawUserMessage: string;
  activeCategory: RuleCategoryCode;
  killSwitchActive: boolean;
  conversationHistory?: ChatHistoryItem[];
}): AsyncGenerator<ChatStreamChunk, void, unknown> {
  const {
    rawUserMessage,
    activeCategory,
    killSwitchActive,
    conversationHistory = [],
  } = params;

  // Langkah 1: Local Regex PII Scrubber sebelum proses apa pun
  const piiResult = scrubPII(rawUserMessage);

  // Langkah 2: Safety Classifier Rule-Based (<200 ms)
  const safetyResult = evaluateSafetyInput(piiResult.scrubbedText);
  const systemPrompt = buildSystemPrompt(activeCategory);
  const promptHash = computePromptHash(systemPrompt);

  // Jika Safety Classifier mendeteksi Krisis / Reaktif / Invalid / Out-of-Domain -> BYPASS LLM seketika!
  if (safetyResult.triggered && safetyResult.validatedCalmingResponse) {
    for await (const chunk of streamSimulatedText(safetyResult.validatedCalmingResponse, 10)) {
      yield { type: 'chunk', text: chunk };
    }
    yield {
      type: 'done',
      metadata: {
        reply: safetyResult.validatedCalmingResponse,
        scrubbedUserMessage: piiResult.scrubbedText,
        piiRedactedCount: piiResult.redactedCount,
        piiRedactedTypes: piiResult.redactedTypes,
        safetyTriggered: true,
        safetyClassification: safetyResult.classification,
        safetyExecutionTimeMs: safetyResult.executionTimeMs,
        requiresHumanEscalation: safetyResult.requiresHumanEscalation,
        recommendedLinkagePathway: safetyResult.recommendedLinkagePathway,
        usedFallbackTemplate: true,
        modelName: 'DETERMINISTIC-SAFETY-BYPASS',
        systemPromptVersion: SYSTEM_PROMPT_VERSION,
        promptHash,
      },
    };
    return;
  }

  // Langkah 3: Jika Kill-Switch aktif atau Kategori 3B
  if (killSwitchActive || activeCategory === '3B') {
    const fallbackReply =
      activeCategory === '3B'
        ? staticTemplates.categories['3B'].message
        : generateNaturalConversationalReply(
            piiResult.scrubbedText,
            activeCategory,
            conversationHistory
          );
    const filtered = filterLLMOutput(fallbackReply);
    for await (const chunk of streamSimulatedText(filtered.safeOutput, 15)) {
      yield { type: 'chunk', text: chunk };
    }
    yield {
      type: 'done',
      metadata: {
        reply: filtered.safeOutput,
        scrubbedUserMessage: piiResult.scrubbedText,
        piiRedactedCount: piiResult.redactedCount,
        piiRedactedTypes: piiResult.redactedTypes,
        safetyTriggered: activeCategory === '3B',
        safetyClassification:
          activeCategory === '3B' ? 'REACTIVE_TEST_RESULT' : 'SAFE',
        safetyExecutionTimeMs: safetyResult.executionTimeMs,
        requiresHumanEscalation: activeCategory === '3B',
        recommendedLinkagePathway: activeCategory === '3B' ? 'REACTIVE' : null,
        usedFallbackTemplate: true,
        modelName: killSwitchActive
          ? 'KILL-SWITCH-STATIC-TEMPLATE'
          : 'RULE-3B-BYPASS',
        systemPromptVersion: SYSTEM_PROMPT_VERSION,
        promptHash,
      },
    };
    return;
  }

  // Langkah 4A: Streaming Google Gemini API (Provider Utama) jika GEMINI_API_KEY tersedia
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  if (geminiKey && !process.env.VITEST) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:streamGenerateContent?alt=sse&key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [
              ...conversationHistory.slice(-12).map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
              })),
              { role: 'user', parts: [{ text: piiResult.scrubbedText }] },
            ],
            generationConfig: {
              temperature: 0.4,
              topP: 0.9,
              maxOutputTokens: 1024,
            },
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (response.ok && response.body) {
        let accumulatedReply = '';
        for await (const line of readSSELines(response.body)) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          try {
            const parsed = JSON.parse(dataStr);
            const textPart =
              parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (textPart) {
              accumulatedReply += textPart;
              yield { type: 'chunk', text: textPart };
            }
          } catch {
            // Abaikan parse error chunk parsial
          }
        }

        if (accumulatedReply.trim()) {
          const filtered = filterLLMOutput(accumulatedReply);
          yield {
            type: 'done',
            metadata: {
              reply: filtered.safeOutput,
              scrubbedUserMessage: piiResult.scrubbedText,
              piiRedactedCount: piiResult.redactedCount,
              piiRedactedTypes: piiResult.redactedTypes,
              safetyTriggered: false,
              safetyClassification: 'SAFE',
              safetyExecutionTimeMs: safetyResult.executionTimeMs,
              requiresHumanEscalation: false,
              recommendedLinkagePathway: null,
              usedFallbackTemplate: false,
              modelName: geminiModel,
              systemPromptVersion: SYSTEM_PROMPT_VERSION,
              promptHash,
            },
          };
          return;
        }
      }
    } catch {
      // Lanjut ke OpenAI atau fallback lokal
    }
  }

  // Langkah 4B: Streaming OpenAI API (Provider Cadangan) jika OPENAI_API_KEY tersedia
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey && openaiKey.startsWith('sk-') && !process.env.VITEST) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const recentHistory = conversationHistory.slice(-12).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || 'gpt-4o-mini-2024-07-18',
            temperature: 0.35,
            top_p: 0.9,
            frequency_penalty: 0.2,
            max_tokens: 700,
            stream: true,
            messages: [
              { role: 'system', content: systemPrompt },
              ...recentHistory,
              { role: 'user', content: piiResult.scrubbedText },
            ],
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (response.ok && response.body) {
        let accumulatedReply = '';
        for await (const line of readSSELines(response.body)) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(dataStr);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (delta) {
              accumulatedReply += delta;
              yield { type: 'chunk', text: delta };
            }
          } catch {
            // Abaikan parse error chunk parsial
          }
        }

        if (accumulatedReply.trim()) {
          const outputSafety = evaluateSafetyInput(accumulatedReply);
          if (
            outputSafety.triggered &&
            outputSafety.classification === 'CRISIS_SELF_HARM'
          ) {
            yield {
              type: 'done',
              metadata: {
                reply: outputSafety.validatedCalmingResponse!,
                scrubbedUserMessage: piiResult.scrubbedText,
                piiRedactedCount: piiResult.redactedCount,
                piiRedactedTypes: piiResult.redactedTypes,
                safetyTriggered: true,
                safetyClassification: outputSafety.classification,
                safetyExecutionTimeMs: safetyResult.executionTimeMs,
                requiresHumanEscalation: true,
                recommendedLinkagePathway: 'REACTIVE',
                usedFallbackTemplate: true,
                modelName: 'gpt-4o-mini-2024-07-18-OUTPUT-GUARDED',
                systemPromptVersion: SYSTEM_PROMPT_VERSION,
                promptHash,
              },
            };
            return;
          }

          const filtered = filterLLMOutput(accumulatedReply);
          yield {
            type: 'done',
            metadata: {
              reply: filtered.safeOutput,
              scrubbedUserMessage: piiResult.scrubbedText,
              piiRedactedCount: piiResult.redactedCount,
              piiRedactedTypes: piiResult.redactedTypes,
              safetyTriggered: false,
              safetyClassification: 'SAFE',
              safetyExecutionTimeMs: safetyResult.executionTimeMs,
              requiresHumanEscalation: false,
              recommendedLinkagePathway: null,
              usedFallbackTemplate: false,
              modelName: process.env.OPENAI_MODEL || 'gpt-4o-mini-2024-07-18',
              systemPromptVersion: SYSTEM_PROMPT_VERSION,
              promptHash,
            },
          };
          return;
        }
      }
    } catch {
      // Lanjut ke mesin dialog lokal
    }
  }

  // Langkah 5: Fallback Simulated Streaming Berbasis Knowledge Base HIV (Offline / Error Jaringan)
  const conversationalReply = generateNaturalConversationalReply(
    piiResult.scrubbedText,
    activeCategory,
    conversationHistory
  );
  const filtered = filterLLMOutput(conversationalReply);

  for await (const chunk of streamSimulatedText(filtered.safeOutput, 20)) {
    yield { type: 'chunk', text: chunk };
  }

  yield {
    type: 'done',
    metadata: {
      reply: filtered.safeOutput,
      scrubbedUserMessage: piiResult.scrubbedText,
      piiRedactedCount: piiResult.redactedCount,
      piiRedactedTypes: piiResult.redactedTypes,
      safetyTriggered: false,
      safetyClassification: 'SAFE',
      safetyExecutionTimeMs: safetyResult.executionTimeMs,
      requiresHumanEscalation: false,
      recommendedLinkagePathway: null,
      usedFallbackTemplate: true,
      modelName: 'LOCAL-HIV-KB-FALLBACK',
      systemPromptVersion: SYSTEM_PROMPT_VERSION,
      promptHash,
    },
  };
}
