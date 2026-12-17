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

/**
 * Daftar prioritas model Gemini resmi yang valid.
 * Jika env GEMINI_MODEL di Vercel/server disetel ke nama model tidak valid (mis. gemini-3.5-flash-lite -> 404),
 * sistem otomatis mencoba kandidat resmi berikutnya (gemini-2.5-flash, gemini-2.5-flash-lite, gemini-flash-latest)
 * sehingga Agent AI tidak pernah gagal konyol ke fallback statis!
 */
function getGeminiCandidateModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const defaults = [
    'gemini-flash-lite-latest',
    'gemini-3-flash-preview',
    'gemini-flash-latest',
  ];
  // Abaikan model yang mengembalikan 404 pada key ini (seperti gemini-3.5-* atau gemini-2.5-*)
  const validConfigured =
    configured &&
    !configured.startsWith('gemini-3.5') &&
    !configured.startsWith('gemini-2.5')
      ? [configured]
      : [];
  return Array.from(new Set([...validConfigured, ...defaults]));
}

/**
 * Normalisasi riwayat obrolan untuk Gemini API:
 * - Membuang sapaan UI awal yang bukan bagian dari giliran user
 * - Menggabungkan pesan berurutan dengan role yang sama agar Gemini API tidak pernah menolak (400 Bad Request)
 */
function buildGeminiContents(
  conversationHistory: ChatHistoryItem[],
  currentUserText: string
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const rawItems: Array<{ role: 'user' | 'model'; text: string }> = [];

  for (const m of conversationHistory.slice(-14)) {
    const clean = (m.content || '').trim();
    if (!clean) continue;
    const role: 'user' | 'model' = m.role === 'assistant' ? 'model' : 'user';
    // Gemini mensyaratkan turn pertama di `contents` sebaiknya dimulai dari `user`
    if (rawItems.length === 0 && role === 'model') {
      continue;
    }
    const prev = rawItems[rawItems.length - 1];
    if (prev && prev.role === role) {
      prev.text += `\n\n${clean}`;
    } else {
      rawItems.push({ role, text: clean });
    }
  }

  const last = rawItems[rawItems.length - 1];
  if (last && last.role === 'user') {
    last.text += `\n\n${currentUserText}`;
  } else {
    rawItems.push({ role: 'user', text: currentUserText });
  }

  return rawItems.map((item) => ({
    role: item.role,
    parts: [{ text: item.text }],
  }));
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
    `Kamu adalah **TepatTes AI**, asisten AI kesehatan remaja yang cerdas, akurat secara medis, empatik, dan responsif yang **KHUSUS berfokus pada ilmu kesehatan HIV** (setara konselor edukasi HIV profesional) untuk aplikasi **TepatTes** di Indonesia.`,
    `ATURAN KETEPATAN JAWABAN & KONTEKS PERCAKAPAN (SANGAT PENTING - WAJIB DIPATUHI):
1. **JAWAB LANGSUNG INTI PERTANYAAN PENGGUNA SECARA AKURAT!** Jangan pernah melenceng atau memberi template yang tidak nyambung.
   - Jika pengguna bertanya **"Apa obat HIV?" / "Obat HIV apa?" / "Apakah HIV ada obatnya?"**: Jelaskan secara langsung dan akurat bahwa pengobatan utama HIV adalah **ARV (Antiretroviral)** — terapi kombinasi beberapa golongan obat antivirus (misalnya rejimen kombinasi lini pertama WHO/Kemenkes seperti **TLD**: *Tenofovir + Lamivudine + Dolutegravir*) yang bekerja menekan replikasi virus HIV di dalam tubuh hingga tidak terdeteksi (*Undetectable = Untransmittable* / **U=U**), menjaga sel imun CD4 tetap kuat, dan disediakan **gratis** oleh pemerintah di Puskesmas/RS rujukan. Jelaskan juga bahwa HIV belum memiliki obat yang menghilangkan virus 100% sampai sembuh total tanpa obat, sehingga ARV diminum rutin seumur hidup sesuai resep dokter, serta bedakan secara jelas dengan **PEP** (obat pencegahan darurat ≤72 jam pasca-paparan) dan **PrEP** (obat pencegahan sebelum paparan).
   - Jika pengguna membalas singkat seperti **"Iya"**, **"Ya"**, **"Mau"**, **"Boleh"**, **"Jelaskan"**, **"Lanjut"**, **"Terus?"**, atau **"Kenapa?"**: **BACA PESAN TERAKHIRMU DI RIWAYAT OBROLAN!** Itu adalah jawaban lanjutan atas tawaran/pertanyaanmu sebelumnya — JANGAN PERNAH menolaknya sebagai di luar topik! Lanjutkan penjelasan yang baru saja kamu tawarkan secara tuntas dan relevan.
   - Jangan menyebut nama menu lama yang tidak ada di aplikasi. Menu yang benar di aplikasi TepatTes saat ini adalah: **Kuesioner**, **Check-In**, **Video**, **Materi**, **Kuis**, **Konsultasi**, serta tombol merah muda **"Darurat PEP ≤72j & Rujukan PKPR"** di kanan atas ruang Konsultasi.`,
    `RUANG LINGKUP DOMAIN KESEHATAN:
- Jawab dengan akurat, jelas, ilmiah, dan mudah dipahami remaja untuk semua pertanyaan seputar:
  1. Dasar HIV & AIDS (perbedaan HIV vs AIDS, cara kerja virus pada sel T CD4, viral load, tahapan infeksi, gejala).
  2. Obat & Terapi HIV (**ARV / Antiretroviral**, cara kerja ARV, konsep **U=U**, kepatuhan minum obat, efek samping umum, akses ARV gratis di Puskesmas/RS), serta obat pencegahan **PrEP** (*Pre-Exposure Prophylaxis*) dan **PEP** (*Post-Exposure Prophylaxis* maksimal ≤72 jam setelah paparan berisiko).
  3. Penularan HIV vs Mitos (cairan tubuh penular: darah, sperma/cairan pra-ejakulasi, cairan vagina/rektal, ASI; serta penegasan tidak menular lewat air liur, alat makan, nyamuk, pelukan, keringat, toilet).
  4. Tes Skrining Mandiri **OraQuick® HIV Self-Test** (alasan usap gusi mendeteksi antibodi pada *oral mucosal transudate*, puasa makan/minum/sikat gigi 15–30 menit sebelum tes, usap gusi atas 1× & bawah 1×, waktu baca tepat **20–40 menit**, suhu simpan **2–30°C**, arti 1 garis C = Nonreaktif, 2 garis C & T = Reaktif skrining, tanpa garis C = Invalid, dan masa jendela / *window period* **12 minggu**).
  5. Infeksi Menular Seksual (IMS), pencegahan (ABCD, kondom), mengatasi rasa cemas/stigma, privasi aplikasi, dan rujukan layanan ramah remaja **PKPR Puskesmas** / klinik VCT.
- **HANYA TOLAK DENGAN SOPAN** jika pengguna benar-benar bertanya hal yang sama sekali tidak ada hubungannya dengan kesehatan/percakapan (misalnya meminta kode pemrograman, PR matematika/fisika, resep masakan, prediksi bola/kripto, politik).`,
    `BASIS PENGETAHUAN MEDIS RESMI (WHO 2024 & KEMENKES RI):
${sourcesText}

RINGKASAN PENGETAHUAN KLINIS TERVALIDASI:
${faqText}`,
    `ATURAN KESELAMATAN MEDIS & GAYA BAHASA:
- Gunakan bahasa Indonesia yang hangat, cerdas, empatik, jelas, tidak menghakimi (sapaan "aku" dan "kamu"), serta susun dengan poin-poin rapi bila menjelaskan konsep medis.
- **DILARANG** memberikan vonis diagnosis medis definitif kepada pengguna (mis. menyatakan "kamu pasti positif HIV") karena HIVST adalah tes skrining awal dengan masa jendela (*window period*) 12 minggu dan hasil reaktif wajib dikonfirmasi dengan tes laboratorium 3 reagen di fasyankes.
- **DILARANG** memberikan resep obat personal untuk dibeli sendiri tanpa dokter (kamu BOLEH dan WAJIB menjelaskan nama jenis/golongan obat HIV seperti ARV, PEP, PrEP secara edukatif ilmiah, sembari mengingatkan bahwa pemberian resep dan pemantauannya dilakukan oleh dokter di Puskesmas/RS/PKPR).${categoryHint}`,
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

async function* streamSimulatedText(
  text: string,
  delayMs = 14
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
 * Mesin Dialog Medis Kontekstual Multi-Turn (High-Accuracy Local Medical Engine)
 * Digunakan saat offline/test atau bila seluruh jaringan API eksternal terputus.
 * Memahami konteks pesan sebelumnya (termasuk jawaban singkat "Iya", "Mau", "Lanjut")
 * dan membedakan secara presisi setiap topik HIV (Obat ARV vs PEP/PrEP vs PKPR vs OraQuick vs Gejala, dll.).
 */
function generateNaturalConversationalReply(
  scrubbedInput: string,
  activeCategory: RuleCategoryCode,
  history: ChatHistoryItem[] = []
): string {
  const text = scrubbedInput.trim();
  const lower = text.toLowerCase();
  const lastAssistantMsg =
    [...history]
      .reverse()
      .find((m) => m.role === 'assistant')
      ?.content.toLowerCase() || '';

  // 0. Respons Konfirmasi / Tindak Lanjut Kontekstual ("iya", "ya", "mau", "boleh", "lanjut", "jelaskan", "gimana caranya")
  if (
    /^(iya+|ya+|yap|yup|mau+|boleh+|lanjut(?:kan)?|jelaskan|jelasin|gimana|bagaimana|caranya(?:\s*gimana)?|tolong(?:\s*jelaskan)?|ayo|coba|apa\s*aja|terus)[!?.~\s]*$/i.test(
      lower
    )
  ) {
    if (
      lastAssistantMsg.includes('konselor') ||
      lastAssistantMsg.includes('pkpr') ||
      lastAssistantMsg.includes('rujukan')
    ) {
      return `Begini langkah mudah mengakses **Layanan Ramah Remaja (PKPR) atau Konseling VCT**:\n\n1. **Klik tombol merah muda "Darurat PEP ≤72j & Rujukan PKPR"** di pojok kanan atas ruang Konsultasi ini — di sana sudah tersedia panduan langkah tenang pasca-tes serta fitur **Salin Pesan Minta Ditemani**.\n2. **Kunjungi Puskesmas terdekat yang memiliki poli PKPR (Pelayanan Kesehatan Peduli Remaja)** atau klinik VCT RSUD. Sampaikan saja bahwa kamu ingin konsultasi kesehatan remaja atau tes skrining/konfirmasi HIV.\n3. **Rahasia & Terjangkau/Gratis:** Sesuai Permenkes RI, pemeriksaan konfirmasi HIV (tes serial 3 reagen) dan obat terapi ARV disubsidi pemerintah serta rekam medismu dijaga rahasia.\n\n*(Catatan: HIVST merupakan tes skrining awal dengan masa jendela / window period 12 minggu).* Ada hal lain soal persiapan ke Puskesmas/PKPR yang ingin kamu tanyakan?`;
    }

    if (
      lastAssistantMsg.includes('arv') ||
      lastAssistantMsg.includes('obat') ||
      lastAssistantMsg.includes('u=u')
    ) {
      return `Aku lanjutkan penjelasan soal **cara kerja terapi ARV dan aturan minumnya** ya:\n\n• **Kombinasi Obat Modern (1 Tablet Sehari):** Saat ini pedoman WHO & Kemenkes umumnya menggunakan kombinasi dosis tetap (seperti **TLD**: *Tenofovir + Lamivudine + Dolutegravir*) yang cukup diminum **1 kali sehari** pada jam yang sama.\n• **Target *Undetectable* (U=U):** Dalam 3–6 bulan terapi rutin, jumlah virus (*viral load*) di darah biasanya turun hingga tidak terdeteksi, sehingga sistem imun (CD4) pulih kembali dan risiko penularan seksual dapat dicegah.\n• **Cara Mendapatkannya:** ARV hanya diberikan melalui pemeriksaan dokter setelah seseorang melewati skrining awal (dengan *window period* 12 minggu) dan dinyatakan positif pada **tes konfirmasi 3 reagen** di Puskesmas/RS.\n\nApakah kamu juga ingin tahu bedanya ARV dengan obat pencegahan **PEP (≤72 jam)** dan **PrEP**?`;
    }

    if (
      lastAssistantMsg.includes('oraquick') ||
      lastAssistantMsg.includes('simulasi') ||
      lastAssistantMsg.includes('usap gusi')
    ) {
      return `Ini panduan praktis langkah demi langkah memakai **OraQuick® HIV Self-Test**:\n\n1. **Persiapan (15–30 Menit Sebelumnya):** Jangan makan, minum, merokok, atau sikat gigi/pakai obat kumur minimal 15–30 menit sebelum tes.\n2. **Buka Tabung Penyangga:** Buka tutup tabung cairan (*developer vial*) perlahan agar tidak tumpah, lalu letakkan tegak di dudukan plastik.\n3. **Usap Gusi:** Ambil stik tes (jangan sentuh bantalan pipihnya dengan jari). Usapkan bantalan ke **gusi luar atas 1 kali penuh** dan **gusi luar bawah 1 kali penuh**.\n4. **Celupkan & Tunggu 20–40 Menit:** Masukkan ujung bantalan sampai menyentuh dasar tabung. Baca hasil tepat di **menit ke-20 s/d menit ke-40** (1 garis C = Nonreaktif; 2 garis C & T = Reaktif skrining; tanpa garis C = Invalid).\n\nIngat bahwa tes skrining antibodi cairan gusi memiliki masa jendela (*window period*) **12 minggu**. Kamu juga bisa menonton peragaan visualnya di menu **Video** atau membaca ringkasannya di menu **Materi**!`;
    }

    return `Siap, mari kita bahas lebih dalam! Seputar kesehatan HIV dan skrining mandiri (yang memiliki *window period* 12 minggu), kamu paling ingin aku jelaskan bagian mana dulu:\n\n1. **Obat HIV (ARV, PrEP, & PEP darurat ≤72 jam)**\n2. **Cara penularan asli vs mitos sehari-hari**\n3. **Cara pakai & baca garis alat tes gusi OraQuick®**\n4. **Langkah konseling rahasia di PKPR Puskesmas**\n\nKetik saja topik atau pertanyaanmu secara bebas ya!`;
  }

  // 1. Sapaan Pembuka ("halo", "hai", "pagi", "permisi", "p", "kak")
  if (
    /^(halo+|hai+|hi+|p|pagi|siang|sore|malam|assalamu'alaikum|assalamualaikum|permisi|tes|kak|halo\s+kak|hai\s+kak)[!?.~\s]*$/i.test(
      lower
    )
  ) {
    return `Halo! Senang kamu mampir di ruang **Konsultasi AI TepatTes**. Semua obrolan kita di sini anonim dan terenkripsi.\n\nKamu bebas bertanya apa saja seputar kesehatan HIV, obat HIV (**ARV, PEP, PrEP**), cara penularan vs mitos, maupun cara pakai alat skrining mandiri **OraQuick®** (*window period* 12 minggu). Lagi ada pertanyaan apa hari ini?`;
  }

  // 2. Ucapan Terima Kasih / Penutup ("makasih", "oke", "paham", "sip")
  if (
    /^(makasih|terima\s*kasih|thanks|thank\s*you|oke+|ok+|sip|siap|oh\s*gitu|paham|mengerti|baik\s*kak|oke\s*kak)[!?.~\s]*$/i.test(
      lower
    )
  ) {
    return `Sama-sama! Senang bisa membantu menjawab pertanyaanmu. Ingat bahwa HIVST adalah tes skrining awal dengan masa jendela (*window period*) 12 minggu. Kalau ada hal lain yang ingin kamu pastikan kapan saja, langsung ketik pertanyaanmu di sini ya!`;
  }

  // 3. PERTANYAAN KHUSUS OBAT HIV / ARV / PENGOBATAN / BISA SEMBUH TIDAK / PEP / PREP
  if (
    /\b(obat|arv|antiretroviral|pengobatan|mengobati|diobati|terapi|sembuh|menyembuhkan|tld|tenofovir|dolutegravir|lamivudine|u\s*=\s*u|undetectable)\b/i.test(
      lower
    )
  ) {
    return `Obat utama untuk menangani infeksi HIV adalah **ARV (*Antiretroviral*)**.\n\nBerikut penjelasan lengkap dan akuratnya:\n1. **Apa Itu ARV & Cara Kerjanya?**\n   ARV adalah kombinasi obat antivirus (contoh lini pertama rekomendasi WHO & Kemenkes RI: kombinasi **TLD** — *Tenofovir, Lamivudine, dan Dolutegravir* dalam 1 tablet sehari) yang berfungsi **menghentikan perkembangbiakan virus HIV** di dalam tubuh sehingga jumlah virus (*viral load*) turun hingga **tidak terdeteksi** dan sel imun **CD4** tetap sehat.\n2. **Apakah HIV Bisa Sembuh Total?**\n   Saat ini belum ada obat yang memusnahkan virus HIV 100% dari tubuh, tetapi dengan minum **ARV secara rutin**, orang dengan HIV bisa hidup sehat, berumur panjang, sekolah/bekerja normal, mencegah AIDS, dan mencapai kondisi **U=U (*Undetectable = Untransmittable* / Tidak Terdeteksi = Tidak Menularkan secara seksual)**.\n3. **Bedanya dengan Obat Pencegahan (PEP & PrEP):**\n   • **ARV Terapi:** Diminum rutin oleh orang yang sudah terkonfirmasi positif HIV.\n   • **PEP (*Post-Exposure Prophylaxis*):** Obat ARV darurat untuk **mencegah** infeksi yang wajib diminum **maksimal ≤72 jam** setelah paparan berisiko.\n   • **PrEP (*Pre-Exposure Prophylaxis*):** Obat pencegahan sebelum paparan bagi kelompok berisiko tinggi.\n\nObat ARV disediakan **gratis** oleh pemerintah di Puskesmas dan RS rujukan melalui resep dokter setelah seseorang menjalani skrining awal (*window period* 12 minggu) dan tes konfirmasi resmi 3 reagen. Mau aku jelaskan lebih lanjut soal cara kerja ARV atau bedanya dengan PEP?`;
  }

  // 4. PERTANYAAN KHUSUS PEP (<=72 JAM) & PREP
  if (/\b(pep|prep|72\s*jam|profilaksis|pasca\s*paparan|habis\s*berhubungan)\b/i.test(lower)) {
    return `Berikut perbedaan penting antara **PEP** dan **PrEP** untuk pencegahan HIV:\n\n• **PEP (*Post-Exposure Prophylaxis* — Darurat ≤ 72 Jam):**\n  Adalah obat antiretroviral pencegahan darurat yang diminum **setelah** seseorang baru saja mengalami paparan berisiko (misalnya kondom bocor, tertusuk jarum berisiko, atau kekerasan seksual). PEP **wajib dimulai sesegera mungkin, paling lambat dalam 72 jam (3 hari)** setelah kejadian dan diminum selama 28 hari di bawah pengawasan dokter IGD RS atau Puskesmas rujukan. Jangan menunggu masa jendela (*window period*) 12 minggu jika masih dalam 72 jam pertama!\n• **PrEP (*Pre-Exposure Prophylaxis*):**\n  Adalah obat pencegahan yang diminum **sebelum** terjadi paparan pada orang dengan status HIV negatif yang memiliki risiko tinggi secara berkelanjutan.\n\nUntuk menilai kebutuhan PEP/PrEP serta jadwal tes skrining awal dan konfirmasi, segera konsultasikan ke dokter di Puskesmas/RS atau tekan tombol **Darurat PEP ≤72j & Rujukan PKPR** di kanan atas.`;
  }

  // 5. Curhat Rasa Takut / Malu / Deg-degan / Cemas
  if (
    /\b(takut|malu|deg-degan|deg\s*degan|cemas|khawatir|bingung|ragu|grogi|gelisah|stres)\b/i.test(
      lower
    ) &&
    !/\b(bunuh\s*diri|ingin\s*mati|2\s*garis)\b/i.test(lower)
  ) {
    return `Wajar banget kok kalau kamu merasa ${
      lower.includes('malu')
        ? 'malu atau sungkan'
        : lower.includes('bingung')
        ? 'bingung harus mulai dari mana'
        : 'cemas dan deg-degan'
    }. Banyak remaja merasakan hal yang sama saat pertama kali mencari tahu soal kesehatan reproduksi atau skrining mandiri HIV.\n\nTenang saja, di ruang ini tidak ada yang menghakimi kamu dan identitasmu menggunakan ID samaran anonim. Ingat bahwa HIVST hanyalah skrining awal (*window period* 12 minggu) untuk membantu kita tahu lebih dini. Ceritakan saja bagian mana yang paling bikin kamu kepikiran saat ini, aku siap bantu jelaskan pelan-pelan.`;
  }

  // 6. Pertanyaan "Apa itu HIV / AIDS / Bedanya HIV dan AIDS"
  if (
    /^(?:apa\s*itu\s*)?(?:hiv|aids)[?!.]*$/i.test(lower) ||
    /\b(apa\s*itu\s*(?:hiv|aids)|apa\s*sih\s*(?:hiv|aids)|beda(?:nya)?\s*(?:hiv|aids)|(?:hiv|aids)\s*(?:dan|sama|dengan)\s*(?:hiv|aids)|(?:pengertian|definisi|arti|maksud|jelaskan)\s*(?:hiv|aids))\b/i.test(
      lower
    )
  ) {
    return `Berikut perbedaan jelas antara **HIV** dan **AIDS**:\n\n• **HIV (*Human Immunodeficiency Virus*):** Adalah **virusnya**. HIV menyerang sel darah putih **CD4** yang menjadi tentara pertahanan tubuh kita terhadap infeksi.\n• **AIDS (*Acquired Immunodeficiency Syndrome*):** Adalah **stadium lanjut / kumpulan gejala infeksi oportunistik** yang baru muncul bertahun-tahun kemudian apabila infeksi HIV **tidak diobati** sehingga kekebalan tubuh sangat menurun.\n\n**Poin pentingnya:** Orang yang terinfeksi HIV **belum tentu mengalami AIDS**. Dengan deteksi dini lewat tes skrining (memperhatikan masa jendela / *window period* 12 minggu, diikuti tes konfirmasi di fasyankes) serta rutin minum obat **ARV**, perkembangan menjadi AIDS dapat dicegah dan seseorang tetap hidup sehat normal.`;
  }

  // 7. Pertanyaan Cara Penularan vs Mitos (Ciuman, Nyamuk, Alat Makan, Pelukan, Keringat, Toilet)
  if (
    /\b(menular|ketularan|penularan|nular|nyamuk|ciuman|air\s*liur|alat\s*makan|piring|gelas|pelukan|bersalaman|keringat|toilet|kolam\s*renang)\b/i.test(
      lower
    ) &&
    !/\b(oraquick|gusi)\b/i.test(lower)
  ) {
    return `Mari kita luruskan fakta medisnya secara tegas:\n\n**1. HIV TIDAK MENULAR melalui kontak sosial sehari-hari:**\n• Air liur, keringat, atau air mata (termasuk ciuman sosial, batuk, atau bersin)\n• Berbagi piring, sendok, gelas, makanan, atau minuman\n• Berpelukan, berjabat tangan, atau duduk bersebelahan\n• Gigitan nyamuk/serangga, kolam renang, atau dudukan toilet\n\n**2. HIV HANYA MENULAR melalui pertukaran cairan tubuh spesifik** dari orang dengan HIV yang memiliki *viral load* terdeteksi ke aliran darah atau selaput lendir:\n• **Darah**, **cairan sperma/pra-ejakulasi**, **cairan vagina/rektal**, dan **ASI** (misalnya lewat hubungan seksual berisiko tanpa kondom, berbagi jarum suntik tidak steril, atau dari ibu ke bayi tanpa terapi ARV).\n\nBila pernah ada pajanan berisiko, skrining mandiri HIVST dapat mendeteksi antibodi dengan memperhatikan masa jendela (*window period*) **12 minggu**.`;
  }

  // 8. Pertanyaan OraQuick / Usap Gusi / Sakit atau Tidak / Suhu Penyimpanan
  if (
    /\b(gusi|oraquick|cairan\s*mulut|usap|swab|sakit\s*gak|apakah.*sakit|pakai\s*darah|jarum|suhu|simpan)\b/i.test(
      lower
    )
  ) {
    return `Alat skrining mandiri **OraQuick® HIV Self-Test** itu **tidak sakit sama sekali dan bebas jarum/darah**!\n\n• **Kenapa mengusap gusi padahal air liur tidak menular?** Karena OraQuick® tidak mencari virus di air liur, melainkan mendeteksi **antibodi HIV-1/HIV-2** pada cairan transudat mukosa gusi (*oral mucosal transudate*).\n• **Spesifikasi & Cara Pakai Tepat (WHO PQDx 0159-055-00):**\n  1. Simpan kit pada suhu **2°C–30°C**.\n  2. Puasa makan, minum, atau sikat gigi/obat kumur minimal **15–30 menit** sebelum tes.\n  3. Usapkan bantalan pipih 1× di gusi luar atas dan 1× di gusi luar bawah, lalu masukkan ke tabung cairan penyangga.\n  4. Baca hasil tepat pada **menit ke-20 hingga menit ke-40** (jangan lewat 40 menit).\n\nSebagai tes skrining awal antibodi, masa jendelanya (*window period*) adalah **12 minggu**, dan bila muncul hasil reaktif wajib dikonfirmasi di layanan kesehatan.`;
  }

  // 9. Pertanyaan Window Period / Masa Jendela 12 Minggu / Kapan Tes
  if (
    /\b(window\s*period|masa\s*jendela|12\s*minggu|3\s*bulan|kapan\s*(?:harus\s*)?tes|tes\s*ulang|akurat)\b/i.test(
      lower
    )
  ) {
    return `**Masa jendela (*window period*)** adalah rentang waktu sejak virus HIV masuk ke tubuh sampai tubuh membentuk cukup **antibodi** agar bisa terdeteksi oleh alat tes.\n\n• Pada alat skrining mandiri cairan gusi (**OraQuick®**), masa jendela berlangsung hingga **12 minggu (3 bulan)** sejak paparan terakhir.\n• Jika hasil skriningmu **Nonreaktif (1 garis di C)** dan **tidak ada paparan berisiko dalam 12 minggu terakhir**, maka hasilnya dapat dipercaya negatif.\n• Namun jika baru ada paparan dalam <12 minggu terakhir, lakukan **tes skrining ulang** saat sudah genap 12 minggu (dan bila paparan baru terjadi ≤72 jam yang lalu, segera tanyakan **PEP** ke IGD/Puskesmas). Setiap hasil skrining reaktif wajib dikonfirmasi dengan tes 3 reagen di fasyankes.`;
  }

  // 10. Pertanyaan Cara Baca Hasil / 1 Garis / Nonreaktif / Waktu Baca 20-40 Menit
  if (
    /\b(1\s*garis|satu\s*garis|nonreaktif|negatif|cara\s*baca|berapa\s*menit|20\s*menit|40\s*menit|garis\s*c)\b/i.test(
      lower
    )
  ) {
    return `Berikut cara membaca jendela hasil skrining mandiri **OraQuick®** pada **menit ke-20 s/d ke-40**:\n\n• **1 Garis di C (dan kosong di T) = NONREAKTIF:** Antibodi HIV tidak terdeteksi saat ini. Bila tidak ada pajanan berisiko dalam masa jendela (*window period*) **12 minggu** terakhir, statusmu negatif.\n• **2 Garis di C dan T (meskipun garis T tipis/samar) = SKRINING REAKTIF:** Belum merupakan vonis akhir; wajib dilanjutkan ke **tes konfirmasi laboratorium 3 reagen** di Puskesmas/PKPR atau RS.\n• **Tidak Ada Garis di C = INVALID (Tidak Sah):** Alat tidak bekerja sempurna (misalnya cairan tumpah atau pembacaan keliru); ulangi memakai kit baru.`;
  }

  // 11. Pertanyaan Gejala HIV / Ciri-ciri Fisik
  if (/\b(gejala|ciri-ciri|ciri\s*ciri|tanda-tanda|demam|ruam|sariawan|kurus)\b/i.test(lower)) {
    return `Penting untuk dipahami: **status HIV seseorang TIDAK BISA dipastikan maupun disingkirkan hanya dari gejala fisik**.\n\n• Pada 2–4 minggu awal pasca-infeksi, sebagian orang bisa mengalami gejala mirip flu biasa (demam, nyeri tenggorokan, ruam ringan, atau kelenjar getah bening bengkak) yang sembuh sendiri, namun **banyak orang tidak merasakan gejala apa pun selama bertahun-tahun**.\n• Sebaliknya, demam atau sariawan biasa juga sangat sering disebabkan oleh flu atau infeksi umum lainnya, bukan HIV.\n\nSatu-satunya cara akurat mengetahuinya adalah melalui **tes skrining HIV** (dengan memperhatikan masa jendela / *window period* **12 minggu**, diikuti tes konfirmasi di fasyankes bila reaktif).`;
  }

  // 12. Pertanyaan Pencegahan HIV / Kondom / ABCD / IMS
  if (/\b(cegah|pencegahan|mencegah|kondom|abcd|ims|sifilis|gonore|seks)\b/i.test(lower)) {
    return `Pencegahan penularan HIV yang efektif menurut pedoman Kemenkes RI & WHO meliputi:\n\n1. **Prinsip ABCD:**\n   • **A (*Abstinence*):** Menunda atau tidak melakukan hubungan seksual berisiko, terutama bagi remaja.\n   • **B (*Be Faithful*):** Saling setia pada satu pasangan yang diketahui status kesehatannya.\n   • **C (*Condom*):** Menggunakan kondom secara konsisten dan benar pada setiap situasi berisiko.\n   • **D (*No Drugs*):** Tidak menggunakan narkotika suntik dan tidak pernah berbagi jarum/alat tajam tidak steril.\n2. **Pencegahan Medis & Skrining Berkala:** Penggunaan **PrEP** bagi populasi kunci, **PEP darurat (≤72 jam)** pasca-paparan tak terduga, pengobatan **IMS** sejak dini, serta tes skrining HIV (*window period* 12 minggu).`;
  }

  // 13. Pertanyaan Privasi / Keamanan Data / Sekolah / Orang Tua
  if (
    /\b(privasi|rahasia|bocor|ketahuan|guru|sekolah|orang\s*tua|ortu|teman|aman\s*gak|data\s*saya)\b/i.test(
      lower
    )
  ) {
    return `Privasi kamu di **TepatTes** dijaga berlapis sesuai prinsip *Privacy-by-Design* (UU PDP No. 27/2022):\n\n• **100% Tanpa Nama Asli:** Kamu hanya memakai ID samaran acak (tanpa nomor HP, email, atau NISN).\n• **Penyaring Identitas & Enkripsi AES-256:** Bila kamu tidak sengaja mengetik identitas pribadi di ruang chat, *PII Scrubber* otomatis menyensornya sebelum diproses.\n• **Kendali Penuh di Layarmu:** Gunakan tombol **Sembunyikan** di kanan atas untuk menyamarkan layar seketika ke catatan Biologi, atau tombol **Hapus Layar** untuk membersihkan percakapan.\n\nKamu bisa mempelajari skrining mandiri HIV (*window period* 12 minggu) dengan tenang tanpa diketahui pihak sekolah maupun teman.`;
  }

  // 14. Pertanyaan Layanan Konselor PKPR / Puskesmas / Biaya Tes Konfirmasi
  if (/\b(konselor|pkpr|puskesmas|vct|biaya|bayar|gratis|rujukan|rumah\s*sakit|fasyankes)\b/i.test(lower)) {
    return `Layanan **PKPR (Pelayanan Kesehatan Peduli Remaja)** di Puskesmas maupun klinik VCT Rumah Sakit dirancang khusus agar **ramah remaja, rahasia, bebas stigma, dan terjangkau/gratis**!\n\n• Jika kamu ingin berkonsultasi tatap muka atau melakukan **tes konfirmasi resmi (serial 3 reagen)** setelah skrining mandiri (*window period* 12 minggu), konselor PKPR akan mendampingimu tanpa menghakimi.\n• Kamu juga bisa menekan tombol **Darurat PEP ≤72j & Rujukan PKPR** di kanan atas layar ini untuk melihat panduan triase hasil tes serta menyalin draf pesan untuk meminta teman/kakak tepercaya menemani ke Puskesmas.`;
  }

  // 15. Pencarian Basis Pengetahuan FAQ Lokal (Whole-Word / Phrase Scoring yang Ketat)
  let bestFaq: (typeof knowledgeBase.faqKnowledge)[number] | null = null;
  let bestScore = 0;
  for (const faq of knowledgeBase.faqKnowledge) {
    let score = 0;
    for (const kw of faq.keywords) {
      const kwLower = kw.toLowerCase();
      if (lower.includes(kwLower)) {
        score += kwLower.includes(' ') ? 4 : kwLower.length >= 6 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestFaq = faq;
    }
  }

  if (bestFaq && bestScore >= 2) {
    return `${bestFaq.answer}\n\n*(Catatan: HIVST adalah tes skrining awal dengan masa jendela / window period 12 minggu. Silakan tanyakan lagi jika ingin penjelasan lebih detail!)*`;
  }

  // 16. Pertanyaan Umum yang Masih Menyebut Kata "HIV" / "AIDS" / "Tes" namun Tidak Tertangkap Pola Spesifik
  if (/\b(hiv|aids|hivst|tes\s*mandiri|skrining|reaktif|virus|cd4|antibodi)\b/i.test(lower)) {
    return `Terkait pertanyaanmu mengenai kesehatan **HIV & skrining mandiri**:\n\n• **HIV** adalah virus yang menyerang sel imun **CD4**, dapat dideteksi awal menggunakan skrining mandiri cairan gusi **OraQuick®** (baca hasil di **menit 20–40**, dengan masa jendela / *window period* **12 minggu**) dan dikonfirmasi resmi melalui tes 3 reagen di Puskesmas/RS.\n• Meski belum ada obat yang menghilangkan virus 100%, terapi rutin **ARV (Antiretroviral)** yang gratis di fasyankes mampu menekan virus hingga tidak terdeteksi (**U=U**) sehingga orang dengan HIV tetap hidup sehat dan tidak menularkan secara seksual.\n\nBoleh ceritakan sedikit lebih spesifik bagian mana yang ingin kamu ketahui (misalnya soal gejala, obat ARV/PEP, cara penularan, atau cara tesnya) supaya aku bisa menjawabnya tepat sasaran?`;
  }

  void activeCategory;
  return VALIDATED_OUT_OF_DOMAIN_RESPONSE;
}

/**
 * Helper memanggil Google Gemini API (Non-Streaming) dengan rotasi otomatis model resmi
 */
async function tryGenerateWithGemini(params: {
  geminiKey: string;
  systemPrompt: string;
  conversationHistory: ChatHistoryItem[];
  scrubbedText: string;
}): Promise<{ text: string; modelUsed: string } | null> {
  const { geminiKey, systemPrompt, conversationHistory, scrubbedText } = params;
  const candidateModels = getGeminiCandidateModels();
  const contents = buildGeminiContents(conversationHistory, scrubbedText);

  for (const modelName of candidateModels) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.3,
              topP: 0.9,
              maxOutputTokens: 2048,
              ...(modelName.includes('gemini-3') || modelName.includes('2.5')
                ? { thinkingConfig: { thinkingBudget: 0 } }
                : {}),
            },
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts;
        const combinedText = Array.isArray(parts)
          ? parts.map((p: { text?: string }) => p.text || '').join('')
          : '';
        if (combinedText.trim()) {
          return { text: combinedText.trim(), modelUsed: modelName };
        }
      }
      // Jika 404 (model deprecated/salah nama) atau 429/503, lanjut coba model kandidat berikutnya
    } catch {
      // Lanjut coba model kandidat berikutnya
    }
  }

  return null;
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

  const piiResult = scrubPII(rawUserMessage);
  const safetyResult = evaluateSafetyInput(piiResult.scrubbedText);

  const systemPrompt = buildSystemPrompt(activeCategory);
  const promptHash = computePromptHash(systemPrompt);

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

  // Langkah 4A: Google Gemini API dengan Auto-Model Fallback
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && !process.env.VITEST) {
    const geminiResult = await tryGenerateWithGemini({
      geminiKey,
      systemPrompt,
      conversationHistory,
      scrubbedText: piiResult.scrubbedText,
    });
    if (geminiResult) {
      const filtered = filterLLMOutput(geminiResult.text);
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
        modelName: geminiResult.modelUsed,
        systemPromptVersion: SYSTEM_PROMPT_VERSION,
        promptHash,
      };
    }
  }

  // Langkah 4B: OpenAI API (Provider Cadangan)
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
            temperature: 0.3,
            top_p: 0.9,
            frequency_penalty: 0.2,
            max_tokens: 850,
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
        const rawReply = data?.choices?.[0]?.message?.content;
        if (rawReply && rawReply.trim()) {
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
      }
    } catch {
      // Lanjut ke mesin medis lokal
    }
  }

  // Langkah 5: Mesin Dialog Medis Kontekstual Lokal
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
 * Lapisan 2 Streaming: Generator Real-Time Chat Turn dengan Guardrails & Multi-Model Auto-Fallback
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

  const piiResult = scrubPII(rawUserMessage);
  const safetyResult = evaluateSafetyInput(piiResult.scrubbedText);
  const systemPrompt = buildSystemPrompt(activeCategory);
  const promptHash = computePromptHash(systemPrompt);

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
    for await (const chunk of streamSimulatedText(filtered.safeOutput, 14)) {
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

  // Langkah 4A: Streaming Google Gemini API dengan Rotasi Model Resmi (Anti-404)
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && !process.env.VITEST) {
    const candidateModels = getGeminiCandidateModels();
    const contents = buildGeminiContents(
      conversationHistory,
      piiResult.scrubbedText
    );

    for (const modelName of candidateModels) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 18000);

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?alt=sse&key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: {
                temperature: 0.3,
                topP: 0.9,
                maxOutputTokens: 2048,
                ...(modelName.includes('gemini-3') || modelName.includes('2.5')
                  ? { thinkingConfig: { thinkingBudget: 0 } }
                  : {}),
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
              const parts = parsed?.candidates?.[0]?.content?.parts;
              if (Array.isArray(parts)) {
                for (const p of parts) {
                  if (p?.text) {
                    accumulatedReply += p.text;
                    yield { type: 'chunk', text: p.text };
                  }
                }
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
                modelName,
                systemPromptVersion: SYSTEM_PROMPT_VERSION,
                promptHash,
              },
            };
            return;
          }
        }
      } catch {
        // Coba kandidat model Gemini berikutnya
      }
    }
  }

  // Langkah 4B: Streaming OpenAI API (Provider Cadangan)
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
            temperature: 0.3,
            top_p: 0.9,
            frequency_penalty: 0.2,
            max_tokens: 850,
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
      // Lanjut ke mesin medis lokal
    }
  }

  // Langkah 5: Mesin Dialog Medis Kontekstual Lokal
  const conversationalReply = generateNaturalConversationalReply(
    piiResult.scrubbedText,
    activeCategory,
    conversationHistory
  );
  const filtered = filterLLMOutput(conversationalReply);

  for await (const chunk of streamSimulatedText(filtered.safeOutput, 14)) {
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
