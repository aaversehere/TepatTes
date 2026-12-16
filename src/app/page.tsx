'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  HeartHandshake,
  Info,
  ListVideo,
  Lock,
  LogOut,
  Moon,
  Play,
  RotateCcw,
  Send,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import {
  IconCheckInPulse,
  IconConsult,
  IconCounselorAvatar,
  IconLibrary,
  IconQuizCheck,
  IconShieldLock,
  IconSliders,
  IconStealth,
  IconSupportHeart,
  IconSurvey,
  IconVideoPlay,
} from '@/components/icons/TepatTesIcons';
import questionnaireSeed from '@/config/questionnaire.seed.json';

/**
 * Perender format teks Markdown ringan (tebal **...**, miring *...*, dan baris daftar)
 * sehingga respons Chatbot AI tidak pernah menampilkan tanda bintang mentah (**HIV**).
 */
function renderFormattedChatText(rawText: string): React.ReactNode {
  if (!rawText) return null;

  const parseInline = (line: string, lineKey: string) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return tokens.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={`${lineKey}-b-${idx}`}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={`${lineKey}-i-${idx}`}>{part.slice(1, -1)}</em>;
      }
      return <React.Fragment key={`${lineKey}-t-${idx}`}>{part}</React.Fragment>;
    });
  };

  const lines = rawText.split('\n');
  return lines.map((line, i) => (
    <React.Fragment key={`ln-${i}`}>
      {parseInline(line, `ln-${i}`)}
      {i < lines.length - 1 && <br />}
    </React.Fragment>
  ));
}

type AppTab = 'KUESIONER' | 'CHECKIN' | 'VIDEO' | 'MODUL' | 'KUIS' | 'CHATBOT';

/**
 * Logo TepatTes — Adaptif | Aman | Mandiri
 */
function TepatTesLogo({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="TepatTes"
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        borderRadius: Math.max(8, Math.round(size * 0.25)),
        border: '2px solid var(--border)',
        background: 'var(--surface)',
        boxShadow: '2px 2px 0px var(--shadow-color)',
        flexShrink: 0,
        display: 'inline-block',
      }}
    />
  );
}

// Alias kompatibilitas
const SenyapMark = TepatTesLogo;

// Data Video Edukasi (Terintegrasi langsung dari folder /public/Video — 28 Episode Lengkap)
type VideoChapterGroup = 'ALL' | 'BAGIAN_1' | 'BAGIAN_2' | 'BAGIAN_3' | 'BAGIAN_4';

interface VideoItem {
  id: string;
  episode: number;
  title: string;
  category: string;
  chapterGroup: Exclude<VideoChapterGroup, 'ALL'>;
  duration: string;
  description: string;
  src: string;
  mimeType: string;
}

const educationalVideos: VideoItem[] = [
  // BAGIAN 1: Pengenalan, Dasar Kesehatan & Perlindungan Privasi (Episode 1–7)
  {
    id: 'VID-01',
    episode: 1,
    title: 'Episode 1 · Pengenalan TepatTes & Ruang Aman Remaja',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:36',
    description:
      'Memahami tujuan aplikasi TepatTes, panduan belajar mandiri, dan jaminan perlindungan identitas anonim bagi remaja.',
    src: '/Video/1.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-02',
    episode: 2,
    title: 'Episode 2 · Mengapa Kesehatan Reproduksi Remaja Penting?',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:28',
    description:
      'Pentingnya literasi kesehatan sejak remaja agar lebih percaya diri menjaga kesehatan diri tanpa rasa takut atau tabu.',
    src: '/Video/2.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-03',
    episode: 3,
    title: 'Episode 3 · Mengenal Apa Itu HIV secara Ilmiah',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:34',
    description:
      'Penjelasan sederhana mengenai Human Immunodeficiency Virus dan bagaimana virus bekerja menyerang sistem pertahanan tubuh (sel CD4).',
    src: '/Video/3.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-04',
    episode: 4,
    title: 'Episode 4 · Perbedaan Mendasar antara HIV dan AIDS',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:31',
    description:
      'Membedakan infeksi virus HIV dengan kondisi AIDS serta bagaimana terapi ARV menjaga orang dengan HIV tetap sehat dan produktif.',
    src: '/Video/4.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-05',
    episode: 5,
    title: 'Episode 5 · Cara Penularan HIV yang Sebenarnya',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:30',
    description:
      'Memahami jalur penularan HIV berbasis bukti medis melalui pertukaran cairan tubuh berisiko agar tidak salah kaprah.',
    src: '/Video/5.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-06',
    episode: 6,
    title: 'Episode 6 · Membongkar Mitos Penularan Sehari-hari',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:24',
    description:
      'Fakta ilmiah bahwa HIV tidak menular lewat berjabat tangan, pelukan, alat makan bersama, kolam renang, toilet, atau gigitan nyamuk.',
    src: '/Video/6.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-07',
    episode: 7,
    title: 'Episode 7 · Menghapus Stigma & Menjaga Kerahasiaan Data',
    category: 'Bagian 1 · Dasar & Privasi',
    chapterGroup: 'BAGIAN_1',
    duration: '00:30',
    description:
      'Mengapa stigma harus dihindari dan bagaimana sistem Token Pseudonim serta Mode Samaran melindungi privasi Anda sepenuhnya.',
    src: '/Video/7.mp4',
    mimeType: 'video/mp4',
  },

  // BAGIAN 2: Pencegahan, Kesiapan Diri & Pengenalan Kit OraQuick® (Episode 8–14)
  {
    id: 'VID-08',
    episode: 8,
    title: 'Episode 8 · Langkah Pencegahan Komprehensif bagi Remaja',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:27',
    description:
      'Prinsip pencegahan perilaku berisiko dan kebiasaan hidup sehat untuk melindungi masa depan remaja.',
    src: '/Video/8.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-09',
    episode: 9,
    title: 'Episode 9 · Mengapa Deteksi & Skrining Dini Sangat Bermanfaat?',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:30',
    description:
      'Manfaat mengetahui status kesehatan lebih awal sebagai langkah berani, bijak, dan bertanggung jawab.',
    src: '/Video/9.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-10',
    episode: 10,
    title: 'Episode 10 · Mengenal Skrining Mandiri HIV (HIVST)',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:44',
    description:
      'Konsep skrining mandiri sesuai pedoman WHO & Kemenkes RI yang nyaman, praktis, dan dilakukan di ruang privat sendiri.',
    src: '/Video/10.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-11',
    episode: 11,
    title: 'Episode 11 · Cara Kerja OraQuick® Cairan Mukosa Gusi',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:44',
    description:
      'Mengapa alat OraQuick® mengusap gusi tanpa jarum suntik: mendeteksi antibodi pada cairan transudat mukosa gusi.',
    src: '/Video/11.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-12',
    episode: 12,
    title: 'Episode 12 · Mengenal Komponen di Dalam Kemasan Kit',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:44',
    description:
      'Mengenal bagian bantalan pipih pengusap, jendela baca C/T, tabung penyangga (developer vial), dan dudukan plastik.',
    src: '/Video/12.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-13',
    episode: 13,
    title: 'Episode 13 · Aturan Penyimpanan Suhu Ruang & Cek Kedaluwarsa',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:41',
    description:
      'Cara memeriksa keutuhan segel kemasan, tanggal kedaluwarsa, serta menjaga suhu penyimpanan pada 2°C hingga 30°C.',
    src: '/Video/13.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-14',
    episode: 14,
    title: 'Episode 14 · Persiapan Penting 15–30 Menit Sebelum Tes',
    category: 'Bagian 2 · Pencegahan & Kit',
    chapterGroup: 'BAGIAN_2',
    duration: '00:43',
    description:
      'Aturan tidak makan, minum, merokok, mengunyah permen, sikat gigi, atau memakai obat kumur minimal 15–30 menit sebelum tes.',
    src: '/Video/14.mp4',
    mimeType: 'video/mp4',
  },

  // BAGIAN 3: Praktik Langkah-demi-Langkah Penggunaan OraQuick® (Episode 15–21)
  {
    id: 'VID-15',
    episode: 15,
    title: 'Episode 15 · Menyiapkan Ruang Privat & Dudukan Tabung',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:43',
    description:
      'Memilih tempat yang tenang, membuka tutup tabung cairan penyangga secara hati-hati agar tidak tumpah, dan memasangnya di penyangga.',
    src: '/Video/15.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-16',
    episode: 16,
    title: 'Episode 16 · Cara Memegang Alat Tes yang Benar',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:44',
    description:
      'Mengeluarkan stik dari kemasan dengan memegang gagangnya dan memastikan jari tidak menyentuh bantalan pipih penyerap.',
    src: '/Video/16.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-17',
    episode: 17,
    title: 'Episode 17 · Teknik Mengusap Gusi Atas & Gusi Bawah',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:39',
    description:
      'Panduan visual menempelkan dan mengusapkan bantalan pipih 1 kali sepanjang garis gusi luar atas dan 1 kali gusi luar bawah.',
    src: '/Video/17.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-18',
    episode: 18,
    title: 'Episode 18 · Memasukkan Alat ke Tabung Penyangga',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:40',
    description:
      'Memastikan ujung bantalan menyentuh dasar tabung developer vial dengan jendela hasil menghadap ke depan.',
    src: '/Video/18.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-19',
    episode: 19,
    title: 'Episode 19 · Mengamati Aliran Cairan & Waktu Tunggu 20–40 Menit',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:44',
    description:
      'Cairan merah muda akan naik perlahan di jendela baca; nyalakan pengatur waktu dan baca hasil tepat di menit ke-20 hingga ke-40.',
    src: '/Video/19.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-20',
    episode: 20,
    title: 'Episode 20 · Hal yang Harus Dihindari Saat Menunggu Hasil',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:44',
    description:
      'Jangan mencabut alat dari tabung sebelum 20 menit dan jangan membaca hasil apabila sudah melewati batas 40 menit.',
    src: '/Video/20.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-21',
    episode: 21,
    title: 'Episode 21 · Cara Membaca Hasil Nonreaktif (1 Garis pada C)',
    category: 'Bagian 3 · Tutorial Praktis',
    chapterGroup: 'BAGIAN_3',
    duration: '00:43',
    description:
      'Interpretasi 1 garis jelas pada huruf C dan kosong pada huruf T sebagai hasil Nonreaktif (antibodi tidak terdeteksi).',
    src: '/Video/21.mp4',
    mimeType: 'video/mp4',
  },

  // BAGIAN 4: Interpretasi Hasil, Masa Jendela & Layanan Konseling PKPR (Episode 22–28)
  {
    id: 'VID-22',
    episode: 22,
    title: 'Episode 22 · Cara Membaca Hasil Skrining Reaktif (2 Garis C & T)',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:40',
    description:
      'Arti munculnya 2 garis pada C dan T (meskipun garis T tipis/samar) sebagai hasil skrining awal yang perlu tes konfirmasi resmi.',
    src: '/Video/22.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-23',
    episode: 23,
    title: 'Episode 23 · Mengenali Hasil Invalid (Garis C Tidak Muncul)',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:44',
    description:
      'Mengapa hasil tanpa garis kontrol C dinyatakan tidak sah (Invalid) dan cara mengajukan penggantian kit baru secara anonim.',
    src: '/Video/23.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-24',
    episode: 24,
    title: 'Episode 24 · Memahami Masa Jendela (Window Period) 12 Minggu',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:36',
    description:
      'Waktu hingga 12 minggu (3 bulan) yang dibutuhkan tubuh membentuk antibodi dan kapan seseorang perlu melakukan tes ulang.',
    src: '/Video/24.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-25',
    episode: 25,
    title: 'Episode 25 · Mengelola Rasa Gugup & Cemas Saat Skrining',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:44',
    description:
      'Teknik menenangkan diri dan pengingat bahwa hasil skrining mandiri adalah langkah awal triase, bukan vonis sendirian.',
    src: '/Video/25.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-26',
    episode: 26,
    title: 'Episode 26 · Cara Membuang Kit Bekas Pakai dengan Aman & Privat',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:32',
    description:
      'Menutup kembali tabung penyangga, memasukkan alat ke kantong pembuangan tertutup agar aman dan tetap menjaga kerahasiaan.',
    src: '/Video/26.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-27',
    episode: 27,
    title: 'Episode 27 · Mengenal Layanan Ramah Remaja PKPR Puskesmas',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:42',
    description:
      'Mengenal ruang konseling PKPR yang ramah remaja, bebas penghakiman, rahasia, dan gratis untuk konsultasi maupun tes konfirmasi.',
    src: '/Video/27.mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'VID-28',
    episode: 28,
    title: 'Episode 28 · Rencana Mandiri TACT & Penutup Rangkaian Edukasi',
    category: 'Bagian 4 · Hasil & Rujukan PKPR',
    chapterGroup: 'BAGIAN_4',
    duration: '00:41',
    description:
      'Menyusun komitmen Target, Action, Context, dan Time serta langkah melanjutkan tanya jawab bersama Asisten AI & Modul Bacaan.',
    src: '/Video/28.mp4',
    mimeType: 'video/mp4',
  },
];

// Data Modul Materi
interface ModuleItem {
  id: string;
  code: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  sections: Array<{ heading: string; body: string }>;
  keyTakeaways: string[];
}

const modulesData: ModuleItem[] = [
  {
    id: 'MOD-01',
    code: 'Modul 1',
    title: 'Dasar HIV, IMS & Pencegahan Komprehensif',
    category: 'Kesehatan Dasar',
    readTime: '5 menit baca',
    summary:
      'Membedakan HIV dan AIDS, memahami cara penularan berbasis bukti ilmiah, membantah mitos stigma, dan prinsip hidup sehat.',
    sections: [
      {
        heading: '1. Apa Itu HIV & AIDS?',
        body: 'HIV (Human Immunodeficiency Virus) adalah virus yang menyerang sistem pertahanan tubuh manusia, khususnya sel darah putih CD4. Tanpa pengobatan, HIV dapat berkembang menjadi AIDS (Acquired Immunodeficiency Syndrome). Namun dengan terapi Antiretroviral (ARV) yang teratur, jumlah virus dapat ditekan hingga tidak terdeteksi, sehingga penderita tetap dapat hidup produktif, sehat, dan tidak menularkan virus (konsep U=U: Undetectable = Untransmittable).',
      },
      {
        heading: '2. Cara Penularan vs Mitos yang Keliru',
        body: 'HIV HANYA menular melalui darah, cairan seksual (sperma, cairan vagina), dan ASI dari orang yang terinfeksi ke dalam aliran darah orang lain. HIV TIDAK menular melalui bersalaman, berpelukan, alat makan bersama, kolam renang, dudukan toilet, gigitan nyamuk, atau berbicara bersama.',
      },
      {
        heading: '3. Langkah Pencegahan Mandiri',
        body: 'Menghindari perilaku berisiko seperti hubungan seksual tanpa pengaman dan penggunaan jarum suntik bersama secara tidak steril. Meningkatkan literasi kesehatan reproduksi dan melakukan skrining rutin merupakan langkah bijak melindungi diri dan orang tercinta.',
      },
    ],
    keyTakeaways: [
      'HIV menyerang sel CD4, namun dapat dikontrol dengan terapi ARV.',
      'HIV tidak menular lewat pergaulan sehari-hari, alat makan, atau gigitan serangga.',
      'Deteksi dini memberikan kesempatan penanganan medis terbaik.',
    ],
  },
  {
    id: 'MOD-02',
    code: 'Modul 2',
    title: 'Panduan Skrining Mandiri Kit OraQuick®',
    category: 'Panduan Praktis',
    readTime: '6 menit baca',
    summary:
      'Metode skrining oral tanpa jarum suntik, persiapan puasa makan/minum, teknik usap gusi atas & bawah, dan aturan waktu baca.',
    sections: [
      {
        heading: '1. Mengapa Mengusap Gusi?',
        body: 'Kit OraQuick® HIV Self-Test mendeteksi antibodi terhadap HIV yang keluar pada cairan mukosa transudat gusi (oral fluid). Metode ini sangat nyaman karena tidak memerlukan suntikan jarum darah.',
      },
      {
        heading: '2. Persiapan Sebelum Melakukan Tes',
        body: 'Pastikan Anda tidak makan, minum, merokok, mengunyah permen karet, sikat gigi, atau memakai obat kumur selama minimal 15–30 menit sebelum tes dilakukan. Simpan alat pada suhu ruang (2–30°C) dan periksa tanggal kedaluwarsa.',
      },
      {
        heading: '3. Langkah Penggunaan 4 Tahap',
        body: '1) Buka tabung developer vial dan letakkan tegak pada dudukan. 2) Pegang alat tes pada pegangannya (jangan sentuh bantalan pipih). 3) Usap bantalan pipih 1 kali sepanjang gusi atas luar dan 1 kali sepanjang gusi bawah luar. 4) Masukkan alat ke tabung cairan dan tunggu 20–40 menit.',
      },
    ],
    keyTakeaways: [
      'Puasa makan dan minum 15–30 menit sebelum tes sangat krusial.',
      'Hanya perlu satu usapan lembut pada gusi atas dan gusi bawah.',
      'Waktu baca yang valid adalah tepat antara menit ke-20 hingga ke-40.',
    ],
  },
  {
    id: 'MOD-03',
    code: 'Modul 3',
    title: 'Interpretasi Garis Hasil & Masa Jendela (Window Period)',
    category: 'Interpretasi Hasil',
    readTime: '5 menit baca',
    summary:
      'Cara akurat membedakan hasil Nonreaktif, Reaktif, atau Invalid, serta memahami makna masa jendela 12 minggu.',
    sections: [
      {
        heading: '1. Cara Membaca Garis Kontrol (C) dan Garis Tes (T)',
        body: '• Nonreaktif (Negatif): Muncul 1 garis merah muda kemerahan pada huruf C, dan TIDAK ADA garis pada huruf T. \n• Reaktif (Skrining Positif Awal): Muncul 2 garis, yaitu satu garis pada huruf C dan satu garis pada huruf T (meskipun garis T terlihat sangat samar). \n• Invalid (Tidak Sah): Tidak muncul garis pada huruf C sama sekali. Tes harus diulang menggunakan kit baru.',
      },
      {
        heading: '2. Memahami Masa Jendela (Window Period)',
        body: 'Masa jendela adalah jarak waktu antara saat kemungkinan terpapar virus hingga tubuh memproduksi antibodi yang cukup untuk dideteksi oleh alat tes. Untuk tes cairan oral, masa jendela dapat mencapai hingga 12 minggu (3 bulan). Jika hasil Anda Nonreaktif namun terdapat risiko dalam 12 minggu terakhir, ulangi tes setelah genap 12 minggu.',
      },
      {
        heading: '3. Tindak Lanjut Hasil Reaktif',
        body: 'Hasil reaktif pada skrining mandiri adalah tes awal (triase) dan BUKAN vonis akhir. Anda disarankan melakukan tes konfirmasi di fasilitas kesehatan (Puskesmas/Rumah Sakit) dengan pendampingan konselor ramah remaja.',
      },
    ],
    keyTakeaways: [
      '1 Garis di C = Nonreaktif (Negatif).',
      '2 Garis (C dan T) = Reaktif (perlu tes konfirmasi fasyankes).',
      'Tanpa garis di C = Invalid (tes tidak sah, harus diulang).',
      'Perhatikan masa jendela 12 minggu sebelum menyimpulkan hasil negatif permanen.',
    ],
  },
  {
    id: 'MOD-04',
    code: 'Modul 4',
    title: 'Privasi, Kerahasiaan & Layanan Dukungan Ramah Remaja',
    category: 'Privasi & Rujukan',
    readTime: '4 menit baca',
    summary:
      'Hak atas kerahasiaan medis, layanan konseling PKPR di Puskesmas, dan cara mendapatkan pendampingan tanpa rasa takut.',
    sections: [
      {
        heading: '1. Hak Kerahasiaan Anda',
        body: 'Kesehatan adalah hak mendasar setiap individu. Berdasarkan undang-undang perlindungan data pribadi dan pedoman kesehatan reproduksi, seluruh riwayat konsultasi dan skrining Anda bersifat rahasia dan terlindungi.',
      },
      {
        heading: '2. Apa Itu Layanan PKPR?',
        body: 'Pelayanan Kesehatan Peduli Remaja (PKPR) adalah program khusus di Puskesmas yang menyediakan ruang konseling privat, bebas stigma, dan didampingi tenaga medis yang ramah terhadap remaja. Anda dapat berkonsultasi mengenai keluhan fisik, kesehatan reproduksi, maupun kecemasan psikologis.',
      },
      {
        heading: '3. Menghadapi Kecemasan',
        body: 'Merasa cemas adalah hal yang wajar. Mengambil langkah untuk mencari tahu status kesehatan Anda adalah bukti keberanian dan tanggung jawab terhadap masa depan Anda sendiri.',
      },
    ],
    keyTakeaways: [
      'Setiap remaja berhak mendapatkan layanan kesehatan tanpa diskriminasi.',
      'PKPR di Puskesmas memberikan ruang aman dan rahasia untuk berkonsultasi.',
      'Anda tidak sendiri, selalu ada pendamping profesional yang siap membantu.',
    ],
  },
];

// Kuis Pemahaman Formatif (5 Soal Non-Menghakimi Sesuai Pedoman WHO & Kemenkes)
interface FormativeQuizQuestion {
  id: string;
  question: string;
  relatedModuleId: string;
  options: Array<{
    letter: 'A' | 'B' | 'C';
    text: string;
    isCorrect: boolean;
  }>;
  explanation: string;
}

const formativeQuizQuestions: FormativeQuizQuestion[] = [
  {
    id: 'QZ-1',
    question:
      'Jika pada alat skrining mandiri OraQuick® muncul 2 garis (satu di C dan satu di T, walau garis T terlihat samar), apa artinya?',
    relatedModuleId: 'MOD-03',
    options: [
      {
        letter: 'A',
        text: 'Berarti sudah pasti divonis diagnosis positif HIV permanen saat itu juga.',
        isCorrect: false,
      },
      {
        letter: 'B',
        text: 'Hasil skrining awal Reaktif — belum merupakan diagnosis akhir, sehingga perlu tes konfirmasi di Puskesmas/klinik.',
        isCorrect: true,
      },
      {
        letter: 'C',
        text: 'Alat rusak karena garis T samar, jadi tidak perlu diperhatikan.',
        isCorrect: false,
      },
    ],
    explanation:
      'Sesuai pedoman WHO & Kemenkes RI, hasil 2 garis (C dan T, meskipun T tipis/samar) adalah hasil skrining awal Reaktif. Ini belum diagnosis akhir—kamu hanya perlu melanjutkan tes konfirmasi resmi di Puskesmas/PKPR atau klinik.',
  },
  {
    id: 'QZ-2',
    question:
      'Apa yang harus dilakukan jika setelah 20–40 menit TIDAK ada garis sama sekali pada huruf C (Kontrol)?',
    relatedModuleId: 'MOD-03',
    options: [
      {
        letter: 'A',
        text: 'Hasil dinyatakan Invalid (tidak sah) dan skrining perlu diulang dengan kit baru.',
        isCorrect: true,
      },
      {
        letter: 'B',
        text: 'Berarti hasilnya negatif dan bebas dari HIV.',
        isCorrect: false,
      },
      {
        letter: 'C',
        text: 'Menunggu sampai besok pagi siapa tahu garisnya muncul.',
        isCorrect: false,
      },
    ],
    explanation:
      'Garis C (Control) adalah penanda bahwa cairan reagen bekerja dengan benar. Tanpa garis di C (walaupun ada atau tidak ada garis di T), hasilnya tidak dapat dibaca (Invalid) dan perlu kit baru. Hasil juga tidak boleh dibaca lewat dari 40 menit.',
  },
  {
    id: 'QZ-3',
    question:
      'Mengapa konsep "masa jendela" (window period) hingga 12 minggu penting dipahami saat memakai OraQuick®?',
    relatedModuleId: 'MOD-03',
    options: [
      {
        letter: 'A',
        text: 'Karena alat tes hanya boleh disimpan di kamar selama 12 minggu.',
        isCorrect: false,
      },
      {
        letter: 'B',
        text: 'Karena tubuh membutuhkan waktu hingga 12 minggu sejak paparan terakhir untuk membentuk antibodi yang cukup agar terdeteksi.',
        isCorrect: true,
      },
      {
        letter: 'C',
        text: 'Karena hasil tes baru keluar setelah ditunggu selama 12 minggu.',
        isCorrect: false,
      },
    ],
    explanation:
      'OraQuick® mendeteksi antibodi pada cairan mukosa gusi. Bila seseorang baru saja mengalami paparan berisiko dalam 12 minggu terakhir, antibodi mungkin belum cukup tinggi sehingga tes perlu diulang setelah melewati masa 12 minggu.',
  },
  {
    id: 'QZ-4',
    question:
      'Persiapan mana yang WAJIB dipatuhi sebelum mengusapkan bantalan OraQuick® ke gusi?',
    relatedModuleId: 'MOD-02',
    options: [
      {
        letter: 'A',
        text: 'Berkumur dengan obat kumur antiseptik tepat 1 menit sebelum tes agar mulut bersih.',
        isCorrect: false,
      },
      {
        letter: 'B',
        text: 'Tidak makan, minum, merokok, sikat gigi, atau memakai obat kumur minimal 15–30 menit sebelum tes.',
        isCorrect: true,
      },
      {
        letter: 'C',
        text: 'Mengusap gusi berkali-kali sekeras mungkin sampai berdarah.',
        isCorrect: false,
      },
    ],
    explanation:
      'Makanan, minuman, pasta gigi, atau obat kumur dapat mengganggu pembacaan cairan mukosa gusi. Cukup puasa makan/minum 15–30 menit (dan tunda 30 menit setelah produk pembersih mulut), lalu usap lembut 1 kali di gusi atas dan 1 kali di gusi bawah.',
  },
  {
    id: 'QZ-5',
    question:
      'Bagaimana prinsip hak privasi dan sifat pelaksanaan tes HIV bagi remaja menurut pedoman kesehatan?',
    relatedModuleId: 'MOD-04',
    options: [
      {
        letter: 'A',
        text: 'Bersifat sukarela (tanpa paksaan), rahasia, dan didukung layanan ramah remaja seperti PKPR Puskesmas.',
        isCorrect: true,
      },
      {
        letter: 'B',
        text: 'Hasilnya boleh disebarkan ke teman sekolah tanpa izin.',
        isCorrect: false,
      },
      {
        letter: 'C',
        text: 'Harus selalu dihakimi terlebih dahulu sebelum boleh berkonsultasi.',
        isCorrect: false,
      },
    ],
    explanation:
      'Tes HIV selalu menjunjung prinsip 5C (Consent, Confidentiality, Counseling, Correct test results, Connection to care). Kamu berhak belajar dan memeriksa kesehatan dengan tenang, sukarela, dan tanpa dihakimi.',
  },
];

// Tipe & Definisi Konstruk Kuesioner Penelitian Resmi (Azzam, 2026)
type ConstructCode = 'PT' | 'SE' | 'INT' | 'HS';

interface QuestionnaireItemMeta {
  code: string;
  dimension: string;
  text: string;
  constructCode: ConstructCode;
  constructName: string;
  scaleType: string;
  scaleLabels: Record<string, string>;
  shortLabels: Record<string, string>;
}

// Flat list seluruh butir instrumen (30 butir)
const allOfficialQuestions: QuestionnaireItemMeta[] = questionnaireSeed.constructs.flatMap(
  (c) =>
    c.items.map((it) => ({
      ...it,
      constructCode: c.code as ConstructCode,
      constructName: c.name,
      scaleType: c.scaleType,
      scaleLabels: c.scaleLabels as Record<string, string>,
      shortLabels: c.shortLabels as Record<string, string>,
    }))
);

const generateRandomUsername = () => {
  const prefixes = [
    'Sahabat',
    'Anonim',
    'Remaja',
    'Kawan',
    'Bintang',
    'Senyap',
    'Lentera',
    'Cahaya',
    'Mentari',
    'Pelindung',
  ];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${randomNum}`;
};

export default function SenyapWebApp() {
  // Autentikasi User
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authTab, setAuthTab] = useState<'LOGIN' | 'SIGNUP'>('SIGNUP');
  const [randomUsername, setRandomUsername] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [loginUsername, setLoginUsername] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [signupPassword, setSignupPassword] = useState<string>('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [selectedCluster, setSelectedCluster] = useState<'INTERVENTION' | 'CONTROL'>('INTERVENTION');
  const [currentUser, setCurrentUser] = useState<{
    name: string;
    token: string;
    groupAllocation: 'INTERVENTION' | 'CONTROL';
    clusterCode: string;
  }>({
    name: 'Pengguna',
    token: 'ID-REMAJA-001',
    groupAllocation: 'INTERVENTION',
    clusterCode: 'CLUSTER-INT-01',
  });

  // Buat username acak awal saat halaman dimuat
  useEffect(() => {
    if (!randomUsername) {
      const generated = generateRandomUsername();
      setRandomUsername(generated);
      setLoginUsername(generated);
    }
  }, [randomUsername]);

  // Handler Acak Ulang Username
  const handleRegenerateUsername = () => {
    const generated = generateRandomUsername();
    setRandomUsername(generated);
    setLoginUsername(generated);
    setIsCopied(false);
    showToast('Username acak baru telah dibuat.');
  };

  // Handler Salin Username
  const handleCopyUsername = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(randomUsername);
      setIsCopied(true);
      showToast('Username acak berhasil disalin!');
      setTimeout(() => setIsCopied(false), 3000);
    }
  };

  // Navigasi Tab Utama (Urutan: Kuesioner -> Video Edukasi -> Chatbot -> Modul)
  const [activeTab, setActiveTab] = useState<AppTab>('KUESIONER');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Tema Light & Dark
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Notifikasi Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Kuesioner State (Sesuai Instrumen Penelitian Resmi Azzam, 2026)
  const [demographics, setDemographics] = useState({
    measurementPhase: '',
    age: '',
    gender: '',
    grade: '',
    priorHivInfo: '',
    sharedDevice: '',
  });

  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    // Mulai dengan jawaban kosong (0 = belum diisi) untuk tampilan user baru
    const init: Record<string, number> = {};
    questionnaireSeed.constructs.forEach((c) => {
      c.items.forEach((item) => {
        init[item.code] = 0;
      });
    });
    return init;
  });

  const [questionnaireSubmitted, setQuestionnaireSubmitted] = useState<boolean>(false);
  const [activeConstructFilter, setActiveConstructFilter] = useState<'ALL' | ConstructCode>('ALL');

  // State Adaptasi Mockup Mobile (Sesuai Referensi Desain HP)
  const [simulatedDay, setSimulatedDay] = useState<'H0' | 'H1' | 'H4' | 'H8' | 'H10'>('H0');
  const [questionnaireSubTab, setQuestionnaireSubTab] = useState<'PRE_POST' | 'MICRO_CHECKIN' | 'TACT_PLAN'>('PRE_POST');
  const [isStealthMode, setIsStealthMode] = useState<boolean>(false);
  const [sessionSeconds, setSessionSeconds] = useState<number>(257); // 04:17

  // State Interaktif Micro-Check-In JITAI (PR, PC, ST, SE)
  const [microCheckinScores, setMicroCheckinScores] = useState({
    pr: 4,
    pc: 5,
    st: 2,
    se: 4,
  });
  const [lastJitaiDecision, setLastJitaiDecision] = useState<{
    ruleMatched: string;
    title: string;
    summary: string;
    interventionCategory: string;
  } | null>(null);
  const [checkinSubmitting, setCheckinSubmitting] = useState<boolean>(false);

  // Timer Sesi Berjalan
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionSeconds((prev) => (prev > 0 ? prev - 1 : 257));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(sessionSeconds / 60);
    const secs = sessionSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [sessionSeconds]);

  // Handler Isi Cepat Jawaban Simulasi (Auto Fill 30 Butir)
  const handleQuickFillAnswers = () => {
    const newAnswers: Record<string, number> = {};
    questionnaireSeed.constructs.forEach((c) => {
      c.items.forEach((item) => {
        newAnswers[item.code] = Math.random() > 0.35 ? 4 : 5;
      });
    });
    setAnswers(newAnswers);
    showToast('Jawaban simulasi 30 butir telah diisi.');
  };

  // Handler Pilih Simulasi Hari
  const handleSelectSimDay = (day: 'H0' | 'H1' | 'H4' | 'H8' | 'H10') => {
    setSimulatedDay(day);
    if (day === 'H0') {
      setDemographics((prev) => ({ ...prev, measurementPhase: 'Pretest (T0 - Pengukuran Awal)' }));
      setQuestionnaireSubTab('PRE_POST');
    } else if (day === 'H10') {
      setDemographics((prev) => ({ ...prev, measurementPhase: 'Posttest (T1 - Hari ke-14)' }));
      setQuestionnaireSubTab('PRE_POST');
    } else {
      setQuestionnaireSubTab('MICRO_CHECKIN');
    }
    showToast(`Simulasi hari berpindah ke: ${day}`);
  };

  // Perhitungan Skor Subskala & Total (Live Validation & Score Tracker)
  const questionnaireScores = useMemo(() => {
    const calcSub = (code: string) => {
      const construct = questionnaireSeed.constructs.find((c) => c.code === code);
      if (!construct) return 0;
      return construct.items.reduce((acc, it) => acc + (answers[it.code] || 0), 0);
    };

    const pt = calcSub('PT'); // Privacy Trust (8-40)
    const se = calcSub('SE'); // Self-Efficacy (8-40)
    const int = calcSub('INT'); // Intention (6-30)
    const hs = calcSub('HS'); // Help-Seeking Readiness (8-40)
    const total = pt + se + int + hs; // Total Komposit (30-150)
    const totalQuestions = allOfficialQuestions.length; // 30
    const answeredCount = Object.keys(answers).filter((k) => (answers[k] || 0) > 0).length;

    return {
      pt,
      se,
      int,
      hs,
      total,
      totalQuestions,
      answeredCount,
    };
  }, [answers]);

  // Chatbot State
  const [messages, setMessages] = useState<
    Array<{
      id: string;
      sender: 'user' | 'assistant';
      text: string;
      time: string;
      isStreaming?: boolean;
    }>
  >([
    {
      id: 'init-1',
      sender: 'assistant',
      text: 'Halo! Saya asisten pintar TepatTes. Anda dapat bertanya apa pun seputar materi kesehatan, cara penggunaan alat skrining mandiri, atau perlindungan privasi Anda. Semua percakapan di sini 100% aman dan rahasia.',
      time: 'Baru saja',
    },
  ]);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Video Edukasi State (28 Episode dari /public/Video)
  const [selectedVideoIndex, setSelectedVideoIndex] = useState<number>(0);
  const [videoFilterGroup, setVideoFilterGroup] = useState<VideoChapterGroup>('ALL');
  const [completedVideosMap, setCompletedVideosMap] = useState<Record<string, boolean>>({});
  const [autoPlayNextVideo, setAutoPlayNextVideo] = useState<boolean>(true);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);

  const activeVideo = educationalVideos[selectedVideoIndex] || educationalVideos[0];
  const watchedVideosCount = useMemo(
    () => educationalVideos.filter((v) => completedVideosMap[v.id]).length,
    [completedVideosMap]
  );

  // State 1-Page-1-Task Wizards (Progressive Disclosure)
  const [surveyStep, setSurveyStep] = useState<number>(0); // 0 = Demografi, 1..30 = Soal 1..30, 31 = Review & Simpan
  const [checkinStep, setCheckinStep] = useState<number>(0); // 0 = Hari & PR, 1 = PC, 2 = SE & Submit, 3 = Hasil & TACT
  const [videoPickerOpen, setVideoPickerOpen] = useState<boolean>(false);
  const [activeModuleSlide, setActiveModuleSlide] = useState<number>(0);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);

  // Modul, Kuis Formatif & Privasi Modal State
  const [selectedModule, setSelectedModule] = useState<ModuleItem | null>(null);
  const [completedModules, setCompletedModules] = useState<Record<string, boolean>>({});
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizSelections, setQuizSelections] = useState<Record<string, 'A' | 'B' | 'C'>>({});
  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);
  const [showAuthPassword, setShowAuthPassword] = useState<boolean>(false);
  const [companionScriptCopied, setCompanionScriptCopied] = useState<boolean>(false);

  // Sinkronisasi Judul Tab Browser saat Mode Samaran Aktif
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = isStealthMode
      ? 'Catatan Pembelajaran Siswa — Bab 7 Sistem Imun'
      : 'TepatTes · Adaptif, Aman & Mandiri';
  }, [isStealthMode]);

  const quizScoreCount = useMemo(() => {
    return formativeQuizQuestions.reduce((acc, q) => {
      const picked = quizSelections[q.id];
      const correctOpt = q.options.find((o) => o.isCorrect);
      return picked && correctOpt && picked === correctOpt.letter ? acc + 1 : acc;
    }, 0);
  }, [quizSelections]);

  const handleCopyCompanionMessage = () => {
    const scriptText =
      'Hai, aku mau ke Puskesmas/klinik ramah remaja (PKPR) untuk cek kesehatan rutin dan pengen ada teman yang bisa aku percaya buat nemenin. Kamu luang nggak dalam waktu dekat? Makasih banyak ya sebelumnya.';
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(scriptText);
      setCompanionScriptCopied(true);
      showToast('Pesan minta ditemani berhasil disalin!');
      setTimeout(() => setCompanionScriptCopied(false), 3200);
    }
  };

  // Inisialisasi Tema & Sesi dari LocalStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme =
        (localStorage.getItem('tepattes_theme') as 'light' | 'dark' | null) ||
        (localStorage.getItem('senyap_theme') as 'light' | 'dark' | null);
      if (savedTheme) {
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initialTheme = prefersDark ? 'dark' : 'light';
        setTheme(initialTheme);
        document.documentElement.setAttribute('data-theme', initialTheme);
      }

      const savedUser = localStorage.getItem('senyap_user');
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser);
          setCurrentUser({
            name: parsed.name || 'Pengguna',
            token: parsed.token || 'ID-REMAJA-001',
            groupAllocation: parsed.groupAllocation === 'CONTROL' ? 'CONTROL' : 'INTERVENTION',
            clusterCode: parsed.clusterCode || (parsed.groupAllocation === 'CONTROL' ? 'CLUSTER-CTL-01' : 'CLUSTER-INT-01'),
          });
          setIsAuthenticated(true);
        } catch {
          // ignore
        }
      }

      const savedWatched = localStorage.getItem('tepattes_completed_videos');
      if (savedWatched) {
        try {
          setCompletedVideosMap(JSON.parse(savedWatched));
        } catch {
          // ignore
        }
      }

      // Tidak memuat data kuesioner dari localStorage — aplikasi selalu mulai bersih (user baru)
    }
  }, []);

  // Sinkronisasi progres pengguna dari database Supabase ketika pengguna aktif / login kembali
  useEffect(() => {
    if (!isAuthenticated || !currentUser.token) return;
    let cancelled = false;

    void fetch(`/api/state?token=${encodeURIComponent(currentUser.token)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.participant) return;

        // Pulihkan video yang sudah selesai ditonton dari Supabase
        if (
          Array.isArray(data.participant.completedVideos) &&
          data.participant.completedVideos.length > 0
        ) {
          setCompletedVideosMap((prev) => {
            const merged = { ...prev };
            for (const vid of data.participant.completedVideos) {
              merged[vid] = true;
            }
            return merged;
          });
        }

        // Pulihkan modul bacaan yang sudah selesai dari Supabase
        if (
          Array.isArray(data.participant.completedModules) &&
          data.participant.completedModules.length > 0
        ) {
          setCompletedModules((prev) => {
            const merged = { ...prev };
            for (const modId of data.participant.completedModules) {
              merged[modId] = true;
            }
            return merged;
          });
        }

        // Pulihkan jawaban kuesioner terakhir jika peserta sudah pernah mengisi di Supabase
        if (
          Array.isArray(data.participantQuestionnaires) &&
          data.participantQuestionnaires.length > 0
        ) {
          const latestQ =
            data.participantQuestionnaires[
              data.participantQuestionnaires.length - 1
            ];
          if (latestQ?.itemAnswers && Object.keys(latestQ.itemAnswers).length > 0) {
            setAnswers((prev) => ({ ...prev, ...latestQ.itemAnswers }));
            setQuestionnaireSubmitted(true);
          }
          if (data.participant.covariates) {
            setDemographics((prev) => ({
              ...prev,
              measurementPhase:
                latestQ?.phase === 'POSTTEST'
                  ? 'Posttest (T1 - Hari ke-14)'
                  : 'Pretest (T0 - Pengukuran Awal)',
              age: data.participant.covariates.age || prev.age,
              gender: data.participant.covariates.gender || prev.gender,
              grade: data.participant.covariates.grade || prev.grade,
              priorHivInfo:
                data.participant.covariates.priorHivInfo || prev.priorHivInfo,
              sharedDevice:
                data.participant.covariates.sharedDevice || prev.sharedDevice,
            }));
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, currentUser.token]);

  // Handler Ganti Tema
  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('tepattes_theme', newTheme);
    localStorage.setItem('senyap_theme', newTheme);
    showToast(`Beralih ke Mode ${newTheme === 'dark' ? 'Gelap' : 'Terang'}`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // Handler Pendaftaran dengan Username Acak Otomatis
  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedPass = signupPassword.trim();
    const trimmedConfirm = signupConfirmPassword.trim();

    if (trimmedPass.length < 4) {
      setAuthError('Kata sandi minimal 4 karakter.');
      return;
    }

    if (trimmedConfirm && trimmedPass !== trimmedConfirm) {
      setAuthError('Konfirmasi kata sandi tidak sesuai.');
      return;
    }

    const clusterCode = selectedCluster === 'INTERVENTION' ? 'CLUSTER-INT-01' : 'CLUSTER-CTL-01';
    const userData = {
      name: randomUsername,
      token: randomUsername,
      groupAllocation: selectedCluster,
      clusterCode,
    };

    // Simpan ke daftar akun terdaftar di localStorage
    try {
      const existingRaw = localStorage.getItem('senyap_registered_accounts');
      const accounts = existingRaw ? JSON.parse(existingRaw) : [];
      accounts.push({
        username: randomUsername.toLowerCase(),
        displayName: randomUsername,
        password: trimmedPass,
        token: randomUsername,
        groupAllocation: selectedCluster,
        clusterCode,
      });
      localStorage.setItem('senyap_registered_accounts', JSON.stringify(accounts));
    } catch {
      // ignore
    }

    setCurrentUser(userData);
    setIsAuthenticated(true);
    localStorage.setItem('senyap_user', JSON.stringify(userData));

    // Bersihkan data kuesioner/jawaban lama agar user baru selalu mulai dari kondisi bersih
    localStorage.removeItem('senyap_questionnaire_submission');
    localStorage.removeItem('senyap_answers');

    // Reset state kuesioner ke kondisi bersih
    const cleanAnswers: Record<string, number> = {};
    questionnaireSeed.constructs.forEach((c) => {
      c.items.forEach((item) => {
        cleanAnswers[item.code] = 0;
      });
    });
    setAnswers(cleanAnswers);
    setDemographics({ measurementPhase: '', age: '', gender: '', grade: '', priorHivInfo: '', sharedDevice: '' });
    setQuestionnaireSubmitted(false);

    // Siapkan loginUsername jika nanti pengguna logout
    setLoginUsername(randomUsername);
    setActiveTab('KUESIONER');

    // Sinkronkan pendaftaran akun baru ke API backend & Supabase
    void fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SIGN_UP',
        customToken: randomUsername,
        password: trimmedPass,
        groupAllocation: selectedCluster,
      }),
    }).catch(() => {});

    showToast(
      `Akun ${randomUsername} berhasil dibuat sebagai ${
        selectedCluster === 'INTERVENTION' ? 'Kelompok Intervensi (X=1)' : 'Kelompok Kontrol (X=0)'
      }!`
    );
  };

  // Handler Masuk dengan Username Acak & Password (Lokal + Verifikasi Supabase)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedUser = loginUsername.trim();
    const trimmedPass = loginPassword.trim();

    if (!trimmedUser) {
      setAuthError('Silakan masukkan nama pengguna acak Anda.');
      return;
    }
    if (!trimmedPass) {
      setAuthError('Silakan masukkan kata sandi Anda.');
      return;
    }

    // Periksa kecocokan akun di LocalStorage terlebih dahulu
    let matched = false;
    let displayName = trimmedUser;
    let matchedAllocation: 'INTERVENTION' | 'CONTROL' = 'INTERVENTION';
    let matchedCluster = 'CLUSTER-INT-01';

    try {
      const existingRaw = localStorage.getItem('senyap_registered_accounts');
      if (existingRaw) {
        const accounts: Array<{
          username: string;
          displayName: string;
          password: string;
          token: string;
          groupAllocation?: 'INTERVENTION' | 'CONTROL';
          clusterCode?: string;
        }> = JSON.parse(existingRaw);
        const acc = accounts.find(
          (a) =>
            a.username.toLowerCase() === trimmedUser.toLowerCase() ||
            a.displayName.toLowerCase() === trimmedUser.toLowerCase()
        );
        if (acc) {
          if (acc.password === trimmedPass) {
            matched = true;
            displayName = acc.displayName;
            matchedAllocation = acc.groupAllocation === 'CONTROL' ? 'CONTROL' : 'INTERVENTION';
            matchedCluster =
              acc.clusterCode ||
              (matchedAllocation === 'CONTROL' ? 'CLUSTER-CTL-01' : 'CLUSTER-INT-01');
          } else {
            setAuthError('Kata sandi yang Anda masukkan salah.');
            return;
          }
        }
      }
    } catch {
      // ignore
    }

    // Jika belum ada di perangkat lokal, cek ke API Backend / Supabase
    if (!matched) {
      try {
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'LOG_IN',
            username: trimmedUser,
            password: trimmedPass,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.participant) {
            matched = true;
            displayName = data.participant.token || trimmedUser;
            matchedAllocation =
              data.participant.groupAllocation === 'CONTROL'
                ? 'CONTROL'
                : 'INTERVENTION';
            matchedCluster =
              data.participant.clusterCode ||
              (matchedAllocation === 'CONTROL'
                ? 'CLUSTER-CTL-01'
                : 'CLUSTER-INT-01');
          }
        } else if (res.status === 401) {
          setAuthError('Kata sandi yang Anda masukkan salah.');
          return;
        }
      } catch {
        // Fallback offline jika server tidak terjangkau
      }
    }

    if (!matched && trimmedPass.length < 4) {
      setAuthError('Kata sandi minimal 4 karakter.');
      return;
    }

    const userData = {
      name: displayName,
      token: displayName,
      groupAllocation: matchedAllocation,
      clusterCode: matchedCluster,
    };

    setCurrentUser(userData);
    setIsAuthenticated(true);
    localStorage.setItem('senyap_user', JSON.stringify(userData));
    setActiveTab('KUESIONER');
    showToast(`Selamat datang kembali, ${displayName}!`);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('senyap_user');
    setLoginPassword('');
    setSignupPassword('');
    setSignupConfirmPassword('');
    setActiveTab('KUESIONER');
    showToast('Anda telah keluar dari aplikasi.');
  };

  // Submit Kuesioner Penelitian (Sinkronisasi LocalStorage + Backend Store /api/state)
  const handleQuestionnaireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuestionnaireSubmitted(true);

    const isPosttest = demographics.measurementPhase.toLowerCase().includes('posttest');
    const phase = isPosttest ? 'POSTTEST' : 'PRETEST';

    const submissionPayload = {
      token: currentUser.token,
      username: currentUser.name,
      groupAllocation: currentUser.groupAllocation,
      groupAllocationX: currentUser.groupAllocation === 'INTERVENTION' ? 1 : 0,
      clusterCode: currentUser.clusterCode,
      submittedAt: new Date().toISOString(),
      demographics,
      answers,
      scores: {
        privacyTrust: questionnaireScores.pt,
        selfEfficacy: questionnaireScores.se,
        intention: questionnaireScores.int,
        helpSeeking: questionnaireScores.hs,
        totalComposite: questionnaireScores.total,
      },
      instrument: {
        version: questionnaireSeed.version,
        title: questionnaireSeed.title,
        peneliti: questionnaireSeed.peneliti,
      },
      readyForSupabaseSync: true,
    };

    try {
      localStorage.setItem('senyap_questionnaire_submission', JSON.stringify(submissionPayload));
    } catch {
      // ignore
    }

    // Sinkronkan ke API backend agar tercatat di store & ekspor SPSS
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SUBMIT_QUESTIONNAIRE',
          token: currentUser.token,
          groupAllocation: currentUser.groupAllocation,
          phase,
          isDraft: false,
          itemAnswers: answers,
          covariates: {
            age: demographics.age,
            gender: demographics.gender,
            grade: demographics.grade,
            priorHivInfo: demographics.priorHivInfo,
            sharedDevice: demographics.sharedDevice,
          },
        }),
      });
    } catch {
      // Tetap lanjut bila sedang offline (data sudah aman di localStorage)
    }

    const nextTabForGroup =
      currentUser.groupAllocation === 'CONTROL' ? 'CHATBOT' : 'VIDEO';
    showToast(
      currentUser.groupAllocation === 'CONTROL'
        ? 'Kuesioner penelitian berhasil disimpan! Melanjutkan ke Chatbot AI...'
        : 'Kuesioner penelitian berhasil disimpan! Melanjutkan ke Video Edukasi...'
    );
    setTimeout(() => {
      setActiveTab(nextTabForGroup);
    }, 700);
  };

  // Submit Micro-Check-In & Evaluasi Mesin Aturan JITAI (DP1, DP2, DP3)
  const handleSubmitMicroCheckin = async () => {
    if (checkinSubmitting) return;
    setCheckinSubmitting(true);

    const dp =
      simulatedDay === 'H4'
        ? 'DP2'
        : simulatedDay === 'H8'
        ? 'DP3'
        : 'DP1';

    try {
      const res = await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SUBMIT_CHECKIN',
          token: currentUser.token,
          groupAllocation: currentUser.groupAllocation,
          decisionPoint: dp,
          prScore: microCheckinScores.pr,
          pcScore: microCheckinScores.pc,
          stScore: microCheckinScores.st,
          seScore: microCheckinScores.se,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.decision) {
          setLastJitaiDecision({
            ruleMatched: data.decision.ruleMatched,
            title: data.decision.title,
            summary: data.decision.summary,
            interventionCategory: data.decision.interventionCategory,
          });
          setMessages((prev) => [
            ...prev,
            {
              id: `jitai-${Date.now()}`,
              sender: 'assistant',
              text: `[Intervensi Adaptif JITAI • Kategori ${data.decision.ruleMatched}: ${data.decision.interventionCategory}]\n\n${data.decision.staticTemplateMessage}`,
              time: 'Baru saja',
            },
          ]);
          setCheckinStep(3);
          showToast(
            `Evaluasi JITAI ${dp} selesai: Kategori ${data.decision.ruleMatched} aktif!`
          );
          return;
        }
      }
      setCheckinStep(3);
      showToast('Respons Micro-Check-In berhasil dicatat.');
    } catch {
      setCheckinStep(3);
      showToast('Respons Micro-Check-In tersimpan secara lokal.');
    } finally {
      setCheckinSubmitting(false);
    }
  };

  // Tandai Video Edukasi Selesai Ditonton (Sinkron LocalStorage + Backend API)
  const handleMarkVideoCompleted = async (videoId: string, silent = false) => {
    setCompletedVideosMap((prev) => {
      const next = { ...prev, [videoId]: true };
      try {
        localStorage.setItem('tepattes_completed_videos', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (!silent) {
      showToast('Video ditandai selesai ditonton!');
    }

    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'COMPLETE_VIDEO',
          token: currentUser.token,
          groupAllocation: currentUser.groupAllocation,
          videoId,
        }),
      });
    } catch {
      // ignore offline
    }
  };

  const handleVideoEnded = () => {
    handleMarkVideoCompleted(activeVideo.id, true);
    if (autoPlayNextVideo && selectedVideoIndex < educationalVideos.length - 1) {
      const nextIdx = selectedVideoIndex + 1;
      setSelectedVideoIndex(nextIdx);
      showToast(`Melanjutkan otomatis ke Episode ${nextIdx + 1}...`);
    } else {
      showToast(`Episode ${activeVideo.episode} selesai ditonton!`);
    }
  };

  // Hapus Cepat Riwayat Layar Chat (Sinkron ke UI & Backend)
  const handleClearChatHistory = async () => {
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'assistant',
        text: 'Riwayat percakapan telah dibersihkan. Silakan tanyakan hal baru seputar kesehatan atau panduan aplikasi.',
        time: 'Baru saja',
      },
    ]);
    showToast('Riwayat layar percakapan telah dibersihkan.');

    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CLEAR_SCREEN_HISTORY',
          token: currentUser.token,
          groupAllocation: currentUser.groupAllocation,
        }),
      });
    } catch {
      // ignore offline
    }
  };

  // Kirim Pesan Chatbot (Real-Time Streaming SSE)
  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText || chatInput).trim();
    if (!textToSend || chatLoading) return;

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user' as const,
      text: textToSend,
      time: 'Baru saja',
    };

    const aiMsgId = `ai-${Date.now()}`;
    const initialAiMsg = {
      id: aiMsgId,
      sender: 'assistant' as const,
      text: '',
      time: 'Baru saja',
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, initialAiMsg]);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          token: currentUser.token,
          message: textToSend,
          stream: true,
        }),
      });

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedReply = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const dataStr = trimmed.slice(5).trim();
            if (!dataStr) continue;

            try {
              const data = JSON.parse(dataStr);
              if (data.type === 'chunk' && data.text) {
                accumulatedReply += data.text;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === aiMsgId
                      ? { ...msg, text: accumulatedReply, isStreaming: true }
                      : msg
                  )
                );
              } else if (data.type === 'done') {
                if (data.metadata?.reply) {
                  accumulatedReply = data.metadata.reply;
                }
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === aiMsgId
                      ? { ...msg, text: accumulatedReply, isStreaming: false }
                      : msg
                  )
                );
              } else if (data.type === 'error') {
                throw new Error(data.message || 'Stream error');
              }
            } catch {
              // Abaikan parsing kesalahan bila chunk parsial
            }
          }
        }

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === aiMsgId ? { ...msg, isStreaming: false } : msg
          )
        );
      } else {
        // Fallback cerdas jika server offline
        const fallbackAnswers: Record<string, string> = {
          default:
            'Terima kasih atas pertanyaannya. Skrining mandiri HIV (OraQuick®) mendeteksi antibodi melalui usapan gusi atas dan bawah. Hasil dibaca antara menit ke-20 hingga ke-40. Seluruh informasi Anda dijamin rahasia.',
          penularan:
            'HIV hanya menular lewat kontak cairan tubuh tertentu seperti darah atau hubungan seksual tanpa pengaman. HIV tidak menular melalui alat makan, toilet, berpelukan, atau gigitan nyamuk.',
          privasi:
            'Aplikasi ini dirancang dengan perlindungan privasi tinggi. Identitas Anda menggunakan kode samaran anonim sehingga tidak ada pihak luar yang mengetahui data Anda.',
        };

        const lower = textToSend.toLowerCase();
        let fallback = fallbackAnswers.default;
        if (lower.includes('tular') || lower.includes('nyamuk') || lower.includes('makan')) {
          fallback = fallbackAnswers.penularan;
        } else if (lower.includes('privasi') || lower.includes('aman') || lower.includes('rahasia')) {
          fallback = fallbackAnswers.privasi;
        }

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === aiMsgId
              ? { ...msg, text: fallback, isStreaming: false }
              : msg
          )
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMsgId
            ? {
                ...msg,
                text:
                  msg.text ||
                  'Halo! Mohon maaf ada kendala jaringan sesaat. Namun Anda tetap dapat membaca ringkasan materi di menu Modul untuk panduan lengkap.',
                isStreaming: false,
              }
            : msg
        )
      );
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // =========================================================================
  // 1. TAMPILAN JIKA PENGGUNA BELUM LOGIN (Full-Screen Centered Sanctuary Auth)
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="auth-sanctuary">
        {/* Topbar Ringan di Layar Penuh */}
        <header className="auth-topbar">
          <div className="auth-topbar-kicker">
            <span className="auth-topbar-dot" />
            <span>TepatTes · Ruang Edukasi & Skrining Mandiri Remaja</span>
          </div>

          <div className="auth-topbar-actions">
            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="privacy-quick-btn"
            >
              <Shield size={14} />
              <span>Privasi Singkat</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStealthMode(true)}
              className="disguise-pill-btn"
              title="Sembunyikan layar ke catatan pelajaran Biologi"
            >
              <IconStealth size={14} />
              <span>Sembunyikan</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="theme-toggle-btn"
              title="Ganti Tema Terang/Gelap"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              <span className="hide-on-mobile">{theme === 'dark' ? 'Terang' : 'Gelap'}</span>
            </button>
          </div>
        </header>

        {/* Panggung Tengah: Logo Terpusat + Kartu Autentikasi Bersih */}
        <div className="auth-stage">
          <div className="auth-hero-center">
            <div className="auth-logo-crest">
              <TepatTesLogo size={68} />
            </div>

            <div className="auth-eyebrow-pill">
              <span>Adaptif · Aman · Mandiri</span>
            </div>

            <h1 className="auth-hero-title">
              Belajar tes HIV mandiri.{' '}
              <span className="auth-hero-highlight">Tanpa dihakimi.</span>
            </h1>

            <p className="auth-hero-subtitle">
              Ruang privat berbahasa Indonesia dengan ID samaran otomatis, pendamping AI adaptif, dan panduan langkah demi langkah.
            </p>

            <div className="auth-trust-row">
              <span className="auth-trust-pill" style={{ background: 'var(--mint-pop)', color: '#073b2a' }}>
                <IconShieldLock size={14} />
                <span>Tanpa Nama Asli</span>
              </span>
              <span className="auth-trust-pill" style={{ background: 'var(--lemon-pop)', color: '#2b1d02' }}>
                <Lock size={13} />
                <span>Enkripsi AES-256</span>
              </span>
              <span className="auth-trust-pill" style={{ background: 'var(--lilac-pop)', color: '#291563' }}>
                <BookOpen size={13} />
                <span>Rujukan WHO & Kemenkes</span>
              </span>
            </div>
          </div>

          {/* Kartu Autentikasi Utama */}
          <div className="auth-card">
            {/* Segmented Switch: Buat ID Baru vs Sudah Punya ID */}
            <div
              className="segmented"
              style={{ width: '100%', marginBottom: 20, display: 'flex' }}
            >
              <button
                type="button"
                style={{ flex: 1 }}
                aria-pressed={authTab === 'SIGNUP'}
                onClick={() => {
                  setAuthTab('SIGNUP');
                  setAuthError(null);
                }}
              >
                Buat ID Anonim
              </button>
              <button
                type="button"
                style={{ flex: 1 }}
                aria-pressed={authTab === 'LOGIN'}
                onClick={() => {
                  setAuthTab('LOGIN');
                  setAuthError(null);
                }}
              >
                Sudah Punya ID
              </button>
            </div>

            {authError && (
              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-control)',
                  background: 'var(--pill-negative-bg)',
                  color: 'var(--pill-negative-ink)',
                  fontSize: 13,
                  fontWeight: 700,
                  marginBottom: 16,
                  border: '1.5px solid var(--pill-negative-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={15} />
                <span>{authError}</span>
              </div>
            )}

            {authTab === 'SIGNUP' ? (
              <form onSubmit={handleSignUpSubmit} style={{ display: 'grid', gap: 16 }}>
                {/* Tiket ID Samaran Otomatis */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                      gap: 8,
                    }}
                  >
                    <label
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: 'var(--text)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Lock size={14} color="var(--accent)" />
                      <span>ID Samaran Otomatis Kamu</span>
                    </label>
                    <span className="pill pos" style={{ height: 22, fontSize: 11 }}>
                      100% Anonim
                    </span>
                  </div>

                  <div className="auth-id-ticket">
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>
                        Simpan kode ini untuk masuk kembali:
                      </span>
                      <span
                        style={{
                          fontSize: 21,
                          fontWeight: 800,
                          color: 'var(--text)',
                          fontFamily: 'var(--font-code)',
                          letterSpacing: '0.02em',
                        }}
                      >
                        {randomUsername || 'Membuat ID...'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        onClick={handleCopyUsername}
                        className="btn"
                        style={{ height: 34, padding: '0 12px', fontSize: 12 }}
                        title="Salin ID samaran"
                      >
                        {isCopied ? (
                          <Check size={14} color="var(--positive)" />
                        ) : (
                          <Copy size={14} />
                        )}
                        <span>{isCopied ? 'Tersalin' : 'Salin ID'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRegenerateUsername}
                        className="btn"
                        style={{ height: 34, padding: '0 11px', fontSize: 12 }}
                        title="Buat kombinasi ID samaran baru"
                      >
                        <RotateCcw size={14} />
                        <span>Acak</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Pilihan Alokasi Klaster Penelitian */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text)' }}>
                      Kelompok Program Penelitian
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontFamily: 'var(--font-code)',
                        color: 'var(--muted)',
                        fontWeight: 700,
                      }}
                    >
                      Kohort N = 130
                    </span>
                  </div>

                  <div className="auth-cluster-grid">
                    <button
                      type="button"
                      onClick={() => setSelectedCluster('INTERVENTION')}
                      className={`auth-cluster-card ${
                        selectedCluster === 'INTERVENTION' ? 'active' : ''
                      }`}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          gap: 6,
                        }}
                      >
                        <span style={{ fontWeight: 800, fontSize: 13 }}>
                          Intervensi Adaptif
                        </span>
                        <span className="pill teal" style={{ height: 20, fontSize: 10.5, padding: '0 8px' }}>
                          X = 1
                        </span>
                      </div>
                      <span style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.45 }}>
                        Video 28 Episode, JITAI (DP1–DP3), Kuis, Chatbot AI & Bantuan
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedCluster('CONTROL')}
                      className={`auth-cluster-card ${
                        selectedCluster === 'CONTROL' ? 'active' : ''
                      }`}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          gap: 6,
                        }}
                      >
                        <span style={{ fontWeight: 800, fontSize: 13 }}>
                          Kelompok Kontrol
                        </span>
                        <span className="pill slate" style={{ height: 20, fontSize: 10.5, padding: '0 8px' }}>
                          X = 0
                        </span>
                      </div>
                      <span style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.45 }}>
                        Kuesioner, Modul & Kuis, Chatbot AI & Bantuan (Tanpa Video)
                      </span>
                    </button>
                  </div>
                </div>

                {/* Baris Kata Sandi dengan Toggle Lihat */}
                <div className="auth-password-row">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 6,
                      }}
                    >
                      <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)' }}>
                        Buat Kata Sandi
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAuthPassword((p) => !p)}
                        style={{
                          background: 'none',
                          border: 0,
                          padding: 0,
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: 'var(--accent-text)',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        {showAuthPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                        <span>{showAuthPassword ? 'Tutup' : 'Lihat'}</span>
                      </button>
                    </div>
                    <input
                      type={showAuthPassword ? 'text' : 'password'}
                      className="input-field"
                      placeholder="Minimal 4 karakter"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: 'var(--muted)',
                        marginBottom: 6,
                      }}
                    >
                      Ulangi Kata Sandi
                    </label>
                    <input
                      type={showAuthPassword ? 'text' : 'password'}
                      className="input-field"
                      placeholder="Ketik ulang sandi"
                      value={signupConfirmPassword}
                      onChange={(e) => setSignupConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn primary"
                  style={{ height: 46, fontSize: 15, marginTop: 4, width: '100%' }}
                >
                  <IconShieldLock size={17} />
                  <span>Mulai dengan ID Anonim Ini</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} style={{ display: 'grid', gap: 16 }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 13,
                      fontWeight: 700,
                      color: 'var(--muted)',
                      marginBottom: 6,
                    }}
                  >
                    ID Akun Anonim Kamu
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Contoh: Sahabat-4829 atau ID-REMAJA-001"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                  <p style={{ margin: '5px 0 0', fontSize: 11.5, color: 'var(--faint)' }}>
                    Masukkan kode samaran yang kamu simpan saat mendaftar pertama kali.
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 6,
                    }}
                  >
                    <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>
                      Kata Sandi
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((p) => !p)}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: 0,
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--accent-text)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {showAuthPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{showAuthPassword ? 'Sembunyikan' : 'Lihat'}</span>
                    </button>
                  </div>
                  <input
                    type={showAuthPassword ? 'text' : 'password'}
                    className="input-field"
                    placeholder="Masukkan kata sandi akunmu"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn primary"
                  style={{ height: 46, fontSize: 15, marginTop: 4, width: '100%' }}
                >
                  <span>Masuk ke Ruang Belajar</span>
                  <ChevronRight size={16} />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Catatan Etika & Privasi Bawah */}
        <footer className="auth-footer-note">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Lock size={12} />
            <span>Perlindungan Privasi UU PDP No. 27/2022 · Boleh berhenti kapan saja</span>
          </span>
        </footer>

        {/* Modal Privasi Singkat (Juga Dapat Dibuka dari Halaman Login) */}
        {isPrivacyModalOpen && (
          <div
            className="module-modal-overlay"
            onClick={() => setIsPrivacyModalOpen(false)}
          >
            <div
              className="module-modal-content"
              style={{ maxWidth: 560 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  padding: '18px 24px',
                  borderBottom: '1.5px solid var(--line-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--raised)',
                }}
              >
                <div>
                  <span className="eyebrow-label" style={{ marginBottom: 4 }}>
                    Privasi Tanpa Jargon
                  </span>
                  <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>
                    Bagaimana privasimu dijaga di TepatTes?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPrivacyModalOpen(false)}
                  className="circle-icon-btn"
                  aria-label="Tutup"
                >
                  <X size={16} />
                </button>
              </div>
              <div style={{ padding: '22px 24px', display: 'grid', gap: 14, overflowY: 'auto' }}>
                <div className="panel tint-teal" style={{ padding: '14px 16px', boxShadow: 'none' }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                    1. Tanpa Nama Asli, Nomor HP, atau NISN
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
                    Kamu hanya memakai kode samaran acak (seperti <code>Sahabat-4829</code>). Sistem juga menyaring otomatis bila kamu tidak sengaja mengetik identitas pribadi di ruang konsultasi.
                  </p>
                </div>
                <div className="panel tint-amber" style={{ padding: '14px 16px', boxShadow: 'none' }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                    2. Tombol Darurat &ldquo;Sembunyikan&rdquo; 1-Klik
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
                    Jika ada orang lain mendekat saat kamu memakai HP/laptop bersama, klik <strong>Sembunyikan</strong> di kanan atas untuk mengubah layar & judul tab menjadi catatan pelajaran Biologi SMA. Catatan: fitur ini menyamarkan layar aktif, namun tidak menghapus riwayat browser perangkatmu.
                  </p>
                </div>
                <div className="panel tint-cobalt" style={{ padding: '14px 16px', boxShadow: 'none' }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                    3. Sukarela & Bukan Pengganti Diagnosis Dokter
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
                    Seluruh materi mengacu pada pedoman resmi WHO & Kemenkes RI untuk edukasi skrining mandiri HIVST. Hasil skrining reaktif selalu membutuhkan tes konfirmasi di Puskesmas/PKPR atau rumah sakit.
                  </p>
                </div>
              </div>
              <div
                style={{
                  padding: '14px 24px',
                  borderTop: '1.5px solid var(--line-soft)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  background: 'var(--raised)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsPrivacyModalOpen(false)}
                  className="btn primary"
                >
                  Mengerti, Tutup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mode Samaran dari Halaman Login */}
        {isStealthMode && (
          <div className="stealth-overlay" role="dialog" aria-modal="true" aria-label="Catatan Pembelajaran Siswa">
            <div className="stealth-inner">
              <div className="stealth-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <BookOpen size={20} color="var(--accent)" />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>Catatan Pembelajaran Siswa</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>Biologi Kelas XI · Bab 7: Sistem Imun Manusia</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setIsStealthMode(false)}
                  style={{ height: 36, padding: '0 14px', fontSize: 12.5 }}
                >
                  <span>Kembali</span>
                </button>
              </div>
              <div className="panel" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px' }}>
                  Imunitas Bawaan & Imunitas Adaptif
                </h3>
                <p style={{ fontSize: 14, lineHeight: 1.65, margin: 0, color: 'var(--muted)' }}>
                  Pertahanan tubuh manusia terbagi atas pertahanan nonspesifik (kulit, membran mukosa, fagosit) dan pertahanan spesifik yang diperantarai oleh limfosit T serta limfosit B penghasil antibodi spesifik terhadap antigen patogen.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toastMessage && (
          <div
            role="status"
            style={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 80,
              background: 'var(--surface)',
              color: 'var(--text)',
              padding: '11px 18px',
              borderRadius: 999,
              border: '2px solid var(--border)',
              fontSize: 13,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <Check size={16} color="var(--positive)" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. TAMPILAN UTAMA PENGGUNA SETELAH LOGIN (Tanpa Sidebar + Floating Capsule)
  // =========================================================================
  return (
    <div className="sanctuary-app">
      {/* HEADER ATAS BERSIH & TENANG */}
      <header className="sanctuary-header">
        <div className="sanctuary-header-inner">
          <button
            type="button"
            className="brand-home-trigger"
            onClick={() => setActiveTab('KUESIONER')}
            title="Kembali ke halaman awal program"
          >
            <TepatTesLogo size={36} />
            <div className="brand-title-wrap">
              <div className="brand-name-row">
                <span className="brand-name-text">TepatTes</span>
                <span
                  className={`${currentUser.groupAllocation === 'CONTROL' ? 'pill slate' : 'pill teal'} hide-on-mobile`}
                  style={{ height: 21, fontSize: 10.5, padding: '0 8px' }}
                >
                  {currentUser.groupAllocation === 'CONTROL' ? 'Kontrol X=0' : 'Intervensi X=1'}
                </span>
              </div>
              <span className="brand-tagline-text">aman · jelas · mandiri</span>
            </div>
          </button>

          <div className="header-session-strip">
            <span className="session-user-chip hide-on-mobile" title="ID Samaran Aktif">
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: 'var(--positive)',
                }}
              />
              <span style={{ fontFamily: 'var(--font-code)' }}>{currentUser.token}</span>
            </span>

            <span className="session-timer-chip" title="Waktu Sesi Aktif">
              <Clock size={12} className="hide-on-mobile" />
              <span>{formattedTimer}</span>
            </span>

            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="privacy-quick-btn hide-on-mobile"
            >
              <Shield size={13} />
              <span>Privasi singkat</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStealthMode(true)}
              className="disguise-pill-btn"
              title="Sembunyikan layar ke catatan pelajaran Biologi"
            >
              <IconStealth size={13} />
              <span>Sembunyikan</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="circle-icon-btn"
              title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              aria-label="Ganti Tema"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="circle-icon-btn"
              title="Keluar dari sesi akun"
              aria-label="Keluar Akun"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* STRIP STATUS SESI RINGKAS */}
      <aside className="context-banner" aria-label="Informasi sesi">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="pill pos" style={{ height: 22, fontSize: 10.5, padding: '0 9px' }}>
            RUANG PRIVAT
          </span>
          <span>
            Masuk sebagai <strong style={{ color: 'var(--text)', fontFamily: 'var(--font-code)' }}>{currentUser.token}</strong> · Seluruh data dianonimkan & mengikuti pedoman WHO / Kemenkes RI.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsPrivacyModalOpen(true)}
          style={{
            background: 'none',
            border: 0,
            padding: 0,
            color: 'var(--accent-text)',
            fontWeight: 800,
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          Baca info privasi →
        </button>
      </aside>

      {/* AREA KONTEN UTAMA TERPUSAT */}
      <main className="sanctuary-main">
          {/* ===============================================================
              1. MENU 1: KUESIONER PENELITIAN (1 PAGE = 1 TASK WIZARD)
                 Step 0: Demografi | Step 1..30: 1 Soal per Layar | Step 31: Simpan
             =============================================================== */}
          {activeTab === 'KUESIONER' && (
            <div className="task-stage-shell">
              {/* Top Bar Wizard Kuesioner */}
              <div className="task-stage-topbar">
                <div className="task-step-indicator">
                  <IconSurvey size={15} active />
                  <span>
                    {surveyStep === 0
                      ? 'Langkah 1 · Data Dasar Responden'
                      : surveyStep <= allOfficialQuestions.length
                      ? `Soal ${surveyStep} dari ${allOfficialQuestions.length}`
                      : 'Langkah Akhir · Simpan Kuesioner'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="pill sky">
                    Terjawab: {questionnaireScores.answeredCount}/{questionnaireScores.totalQuestions}
                  </span>
                  <button
                    type="button"
                    className="btn amber"
                    onClick={() => {
                      handleQuickFillAnswers();
                      setDemographics((prev) => ({
                        measurementPhase:
                          prev.measurementPhase || 'Pretest (T0 - Pengukuran Awal)',
                        age: prev.age || '16',
                        gender: prev.gender || 'Perempuan',
                        grade: prev.grade || 'Kelas XI',
                        priorHivInfo:
                          prev.priorHivInfo ||
                          'Pernah mendapatkan penyuluhan/informasi resmi sebelumnya',
                        sharedDevice:
                          prev.sharedDevice ||
                          'Perangkat milik pribadi sepenuhnya (tidak dipakai bersama)',
                      }));
                      setSurveyStep(31);
                    }}
                    style={{ height: 34, padding: '0 12px', fontSize: 12 }}
                  >
                    <IconSliders size={12} />
                    <span>Isi Cepat Simulasi</span>
                  </button>
                </div>
              </div>

              {/* Progress Bar Halus */}
              <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                <div
                  className="slim-progress-fill"
                  style={{
                    width: `${
                      surveyStep === 0
                        ? 4
                        : surveyStep <= 30
                        ? Math.round((surveyStep / 30) * 100)
                        : 100
                    }%`,
                  }}
                />
              </div>

              {/* STEP 0: FASE PENGUKURAN & DATA DEMOGRAFIS SINGKAT */}
              {surveyStep === 0 && (
                <div className="task-stage-card">
                  <div>
                    <span className="eyebrow-label" style={{ marginBottom: 8 }}>
                      Kuesioner Penelitian · Tanpa Nama Asli
                    </span>
                    <h1 style={{ fontSize: 'clamp(20px, 2.4vw, 25px)', fontWeight: 800, margin: '0 0 6px' }}>
                      Lengkapi Data Dasar Sebelum Mulai
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
                      Satu layar satu langkah: pilih fase pengukuran dan data umum tanpa identitas pribadi, lalu lanjut menjawab soal satu per satu.
                    </p>
                  </div>

                  {/* Segmented Pretest vs Posttest */}
                  <div className="phase-segmented-container" style={{ marginBottom: 0 }}>
                    <button
                      type="button"
                      className={`phase-segmented-btn ${
                        !demographics.measurementPhase.startsWith('Posttest') ? 'active' : ''
                      }`}
                      onClick={() =>
                        setDemographics((prev) => ({
                          ...prev,
                          measurementPhase: 'Pretest (T0 - Pengukuran Awal)',
                        }))
                      }
                    >
                      Pretest (Hari ke-0)
                    </button>
                    <button
                      type="button"
                      className={`phase-segmented-btn ${
                        demographics.measurementPhase.startsWith('Posttest') ? 'active' : ''
                      }`}
                      onClick={() =>
                        setDemographics((prev) => ({
                          ...prev,
                          measurementPhase: 'Posttest (T1 - Hari ke-14)',
                        }))
                      }
                    >
                      Posttest (Hari ke-10)
                    </button>
                  </div>

                  <div className="sheet-grid">
                    <div className="col-4">
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 5 }}>
                        Usia (15–19 Tahun)
                      </label>
                      <select
                        className="input-field"
                        value={demographics.age}
                        onChange={(e) => setDemographics({ ...demographics, age: e.target.value })}
                      >
                        <option value="">-- Pilih Usia --</option>
                        <option value="15">15 Tahun</option>
                        <option value="16">16 Tahun</option>
                        <option value="17">17 Tahun</option>
                        <option value="18">18 Tahun</option>
                        <option value="19">19 Tahun</option>
                      </select>
                    </div>

                    <div className="col-4">
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 5 }}>
                        Jenis Kelamin
                      </label>
                      <select
                        className="input-field"
                        value={demographics.gender}
                        onChange={(e) => setDemographics({ ...demographics, gender: e.target.value })}
                      >
                        <option value="">-- Pilih --</option>
                        <option value="Perempuan">Perempuan</option>
                        <option value="Laki-laki">Laki-laki</option>
                      </select>
                    </div>

                    <div className="col-4">
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 5 }}>
                        Tingkat Kelas
                      </label>
                      <select
                        className="input-field"
                        value={demographics.grade}
                        onChange={(e) => setDemographics({ ...demographics, grade: e.target.value })}
                      >
                        <option value="">-- Pilih Kelas --</option>
                        <option value="Kelas X">Kelas X</option>
                        <option value="Kelas XI">Kelas XI</option>
                        <option value="Kelas XII">Kelas XII</option>
                      </select>
                    </div>

                    <div className="col-6">
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 5 }}>
                        Riwayat Informasi HIV Sebelumnya
                      </label>
                      <select
                        className="input-field"
                        value={demographics.priorHivInfo}
                        onChange={(e) => setDemographics({ ...demographics, priorHivInfo: e.target.value })}
                      >
                        <option value="">-- Pilih Riwayat --</option>
                        <option value="Pernah mendapatkan penyuluhan/informasi resmi sebelumnya">
                          Pernah mendapat informasi resmi
                        </option>
                        <option value="Belum pernah mendapatkan penyuluhan/informasi resmi sebelumnya">
                          Belum pernah mendapat informasi resmi
                        </option>
                      </select>
                    </div>

                    <div className="col-6">
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 5 }}>
                        Kepemilikan Perangkat Gawai
                      </label>
                      <select
                        className="input-field"
                        value={demographics.sharedDevice}
                        onChange={(e) => setDemographics({ ...demographics, sharedDevice: e.target.value })}
                      >
                        <option value="">-- Pilih Kepemilikan --</option>
                        <option value="Perangkat milik pribadi sepenuhnya (tidak dipakai bersama)">
                          Milik pribadi sepenuhnya
                        </option>
                        <option value="Perangkat digunakan bersama orang tua/saudara/teman (shared device)">
                          Dipakai bersama keluarga/teman
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="task-nav-footer">
                    <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                      Klaster aktif:{' '}
                      <strong>
                        {currentUser.groupAllocation === 'CONTROL'
                          ? 'Kontrol (X = 0)'
                          : 'Intervensi (X = 1)'}
                      </strong>
                    </span>

                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => {
                        if (!demographics.measurementPhase) {
                          setDemographics((prev) => ({
                            ...prev,
                            measurementPhase: 'Pretest (T0 - Pengukuran Awal)',
                          }));
                        }
                        setSurveyStep(1);
                      }}
                      style={{ height: 44, padding: '0 22px' }}
                    >
                      <span>Mulai Soal 1</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 1..30: 1 LAYAR = 1 BUTIR PERNYATAAN FOKUS */}
              {surveyStep >= 1 && surveyStep <= allOfficialQuestions.length && (
                (() => {
                  const qItem = allOfficialQuestions[surveyStep - 1];
                  const selectedVal = answers[qItem.code] || 0;
                  const constructTint =
                    qItem.constructCode === 'PT'
                      ? 'tint-sky'
                      : qItem.constructCode === 'SE'
                      ? 'tint-mint'
                      : qItem.constructCode === 'INT'
                      ? 'tint-lilac'
                      : 'tint-peach';
                  const pillTone =
                    qItem.constructCode === 'PT'
                      ? 'sky'
                      : qItem.constructCode === 'SE'
                      ? 'mint'
                      : qItem.constructCode === 'INT'
                      ? 'lilac'
                      : 'peach';
                  const leftAnchor =
                    qItem.constructCode === 'SE'
                      ? '1 · Sangat Tidak Yakin'
                      : qItem.constructCode === 'HS'
                      ? '1 · Sangat Tidak Mungkin'
                      : '1 · Sangat Tidak Setuju';
                  const rightAnchor =
                    qItem.constructCode === 'SE'
                      ? '5 · Sangat Yakin'
                      : qItem.constructCode === 'HS'
                      ? '5 · Sangat Mungkin'
                      : '5 · Sangat Setuju';

                  return (
                    <div className={`task-stage-card panel ${constructTint}`}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="mockup-item-code">{qItem.code}</span>
                          <span className={`pill ${pillTone}`}>{qItem.constructName}</span>
                        </div>
                        <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--muted)', textTransform: 'uppercase' }}>
                          {qItem.dimension}
                        </span>
                      </div>

                      <h2
                        style={{
                          fontSize: 'clamp(18px, 2.2vw, 23px)',
                          fontWeight: 800,
                          lineHeight: 1.45,
                          color: 'var(--text)',
                          margin: '6px 0',
                        }}
                      >
                        {qItem.text}
                      </h2>

                      <div
                        style={{
                          background: 'var(--surface)',
                          padding: '18px',
                          borderRadius: 'var(--radius-inner)',
                          border: '1.5px solid var(--border)',
                        }}
                      >
                        <div className="likert-circles-container">
                          <div className="likert-circles-row">
                            {[1, 2, 3, 4, 5].map((val) => {
                              const isSelected = selectedVal === val;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  className={`likert-circle-btn ${isSelected ? 'active' : ''}`}
                                  style={{ height: 52, fontSize: 17 }}
                                  onClick={() => {
                                    setAnswers((prev) => ({
                                      ...prev,
                                      [qItem.code]: val,
                                    }));
                                    setTimeout(() => {
                                      setSurveyStep((s) => Math.min(31, s + 1));
                                    }, 190);
                                  }}
                                  title={`${val} - ${qItem.scaleLabels[String(val)]}`}
                                >
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                          <div className="likert-anchors-row" style={{ marginTop: 4 }}>
                            <span>{leftAnchor}</span>
                            <span>{rightAnchor}</span>
                          </div>
                        </div>
                      </div>

                      {/* Strip Loncat Nomor Ringkas */}
                      <div className="question-dot-strip" aria-label="Loncat ke nomor soal">
                        {allOfficialQuestions.map((it, idx) => {
                          const stepNum = idx + 1;
                          const isAns = (answers[it.code] || 0) > 0;
                          const isCur = surveyStep === stepNum;
                          return (
                            <button
                              key={it.code}
                              type="button"
                              onClick={() => setSurveyStep(stepNum)}
                              className={`question-jump-dot ${isCur ? 'current' : isAns ? 'answered' : ''}`}
                              title={`Soal ${stepNum} (${it.code})`}
                            >
                              {stepNum}
                            </button>
                          );
                        })}
                      </div>

                      <div className="task-nav-footer">
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setSurveyStep((s) => Math.max(0, s - 1))}
                        >
                          <ChevronLeft size={15} />
                          <span>{surveyStep === 1 ? 'Data Dasar' : 'Soal Sebelumnya'}</span>
                        </button>

                        <button
                          type="button"
                          className="btn primary"
                          onClick={() => setSurveyStep((s) => Math.min(31, s + 1))}
                        >
                          <span>{surveyStep === 30 ? 'Tinjau & Simpan' : 'Soal Berikutnya'}</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* STEP 31: KONFIRMASI & SIMPAN KUESIONER (1 LAYAR FOKUS) */}
              {surveyStep === 31 && (
                <form onSubmit={handleQuestionnaireSubmit} className="task-stage-card">
                  <div style={{ textAlign: 'center' }}>
                    <span className="pill mint" style={{ marginBottom: 10 }}>
                      <Check size={13} />
                      <span>{questionnaireScores.answeredCount} / 30 Butir Terisi</span>
                    </span>
                    <h2 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px' }}>
                      {questionnaireSubmitted
                        ? 'Kuesioner Kamu Sudah Tersimpan!'
                        : 'Siap Menyimpan Jawaban Kuesioner?'}
                    </h2>
                    <p style={{ margin: '0 auto', maxWidth: 520, fontSize: 14, color: 'var(--muted)' }}>
                      Seluruh respons disimpan secara anonim menggunakan kode <code>{currentUser.token}</code>.
                    </p>
                  </div>

                  {/* Ringkasan 4 Konstruk Berwarna */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                      gap: 10,
                    }}
                  >
                    <div className="panel tint-sky" style={{ padding: '14px', boxShadow: 'none' }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Privasi (PT)</div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{questionnaireScores.pt} <small style={{ fontSize: 12 }}>/ 40</small></div>
                    </div>
                    <div className="panel tint-mint" style={{ padding: '14px', boxShadow: 'none' }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Efikasi Diri (SE)</div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{questionnaireScores.se} <small style={{ fontSize: 12 }}>/ 40</small></div>
                    </div>
                    <div className="panel tint-lilac" style={{ padding: '14px', boxShadow: 'none' }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Intensi (INT)</div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{questionnaireScores.int} <small style={{ fontSize: 12 }}>/ 30</small></div>
                    </div>
                    <div className="panel tint-peach" style={{ padding: '14px', boxShadow: 'none' }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Bantuan (HS)</div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{questionnaireScores.hs} <small style={{ fontSize: 12 }}>/ 40</small></div>
                    </div>
                  </div>

                  <div className="task-nav-footer">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setSurveyStep(30)}
                    >
                      <ChevronLeft size={15} />
                      <span>Kembali ke Soal</span>
                    </button>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setSurveyStep(0)}
                      >
                        <span>Ubah Data Dasar</span>
                      </button>

                      <button
                        type="submit"
                        className="btn primary"
                        style={{ height: 46, padding: '0 24px', fontSize: 14.5 }}
                      >
                        <Check size={17} />
                        <span>
                          {currentUser.groupAllocation === 'CONTROL'
                            ? 'Simpan & Lanjut ke Konsultasi AI'
                            : 'Simpan & Lanjut ke Video Edukasi'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ===============================================================
              2. MENU 2: CHECK-IN ADAPTIF JITAI & TACT (1 PAGE = 1 TASK)
                 Khusus Kelompok Intervensi X=1 (Terkunci untuk Kontrol X=0)
             =============================================================== */}
          {activeTab === 'CHECKIN' && (
            <div className="task-stage-shell">
              {currentUser.groupAllocation === 'CONTROL' ? (
                <div className="task-stage-card" style={{ textAlign: 'center', padding: '36px 24px' }}>
                  <div
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: 18,
                      background: 'var(--lemon-card)',
                      border: '2px solid var(--border)',
                      boxShadow: 'var(--shadow-sm)',
                      display: 'grid',
                      placeItems: 'center',
                      margin: '0 auto 6px',
                    }}
                  >
                    <Lock size={28} />
                  </div>
                  <div>
                    <span className="pill slate" style={{ marginBottom: 10 }}>
                      Khusus Kelompok Intervensi (X = 1)
                    </span>
                    <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px' }}>
                      Check-In Adaptif JITAI Terkunci untuk Kelompok Kontrol
                    </h1>
                    <p style={{ fontSize: 14, color: 'var(--muted)', maxWidth: 520, margin: '0 auto', lineHeight: 1.6 }}>
                      Sesuai protokol penelitian kuasi-eksperimen, evaluasi Micro-Check-In harian (DP1, DP2, DP3) dan Rencana TACT hanya diberikan kepada Kelompok Intervensi. Kamu tetap dapat menggunakan Kuesioner, Materi, Kuis, dan Konsultasi AI.
                    </p>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <button type="button" className="btn primary" onClick={() => setActiveTab('CHATBOT')}>
                      <IconConsult size={16} active />
                      <span>Buka Konsultasi AI</span>
                    </button>
                    <button type="button" className="btn" onClick={() => setActiveTab('MODUL')}>
                      <span>Baca Materi Edukasi</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="task-stage-topbar">
                    <div className="task-step-indicator">
                      <IconCheckInPulse size={15} active />
                      <span>
                        {checkinStep < 3
                          ? `Check-In JITAI · Pertanyaan ${checkinStep + 1} dari 3`
                          : 'Hasil Intervensi Adaptif & Rencana TACT'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      {(['H1', 'H4', 'H8'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSimulatedDay(d)}
                          className={`sim-day-pill ${simulatedDay === d ? 'active' : ''}`}
                        >
                          {d === 'H1' ? 'Hari 1 (DP1)' : d === 'H4' ? 'Hari 4 (DP2)' : 'Hari 8 (DP3)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                    <div
                      className="slim-progress-fill"
                      style={{ width: `${Math.round(((checkinStep + 1) / 4) * 100)}%` }}
                    />
                  </div>

                  {checkinStep === 0 && (
                    <div className="task-stage-card panel tint-sky">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mockup-item-code">Variabel 1 · PR</span>
                        <span className="pill sky">Perceived Risk</span>
                      </div>
                      <h2 style={{ fontSize: 21, fontWeight: 800, margin: 0, lineHeight: 1.45 }}>
                        Seberapa penting bagi kamu untuk mengetahui status kesehatan reproduksimu saat ini?
                      </h2>
                      <div style={{ background: 'var(--surface)', padding: 18, borderRadius: 'var(--radius-inner)', border: '1.5px solid var(--border)' }}>
                        <div className="likert-circles-row">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`likert-circle-btn ${v === microCheckinScores.pr ? 'active' : ''}`}
                              style={{ height: 50, fontSize: 17 }}
                              onClick={() => {
                                setMicroCheckinScores((prev) => ({ ...prev, pr: v }));
                                setTimeout(() => setCheckinStep(1), 180);
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                        <div className="likert-anchors-row" style={{ marginTop: 8 }}>
                          <span>1 · Sangat Rendah</span>
                          <span>5 · Sangat Tinggi</span>
                        </div>
                      </div>
                      <div className="task-nav-footer">
                        <span style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Waktu pengisian &lt; 60 detik</span>
                        <button type="button" className="btn primary" onClick={() => setCheckinStep(1)}>
                          <span>Lanjut Pertanyaan 2</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  )}

                  {checkinStep === 1 && (
                    <div className="task-stage-card panel tint-lilac">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mockup-item-code">Variabel 2 · PC</span>
                        <span className="pill lilac">Privacy Concern</span>
                      </div>
                      <h2 style={{ fontSize: 21, fontWeight: 800, margin: 0, lineHeight: 1.45 }}>
                        Seberapa besar kekhawatiranmu terhadap kerahasiaan data atau privasi perangkat saat mencari informasi kesehatan?
                      </h2>
                      <div style={{ background: 'var(--surface)', padding: 18, borderRadius: 'var(--radius-inner)', border: '1.5px solid var(--border)' }}>
                        <div className="likert-circles-row">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`likert-circle-btn ${v === microCheckinScores.pc ? 'active' : ''}`}
                              style={{ height: 50, fontSize: 17 }}
                              onClick={() => {
                                setMicroCheckinScores((prev) => ({ ...prev, pc: v }));
                                setTimeout(() => setCheckinStep(2), 180);
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                        <div className="likert-anchors-row" style={{ marginTop: 8 }}>
                          <span>1 · Sangat Tenang</span>
                          <span>5 · Sangat Khawatir</span>
                        </div>
                      </div>
                      <div className="task-nav-footer">
                        <button type="button" className="btn" onClick={() => setCheckinStep(0)}>
                          <ChevronLeft size={15} />
                          <span>Sebelumnya</span>
                        </button>
                        <button type="button" className="btn primary" onClick={() => setCheckinStep(2)}>
                          <span>Lanjut Pertanyaan 3</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  )}

                  {checkinStep === 2 && (
                    <div className="task-stage-card panel tint-mint">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mockup-item-code">Variabel 3 · SE</span>
                        <span className="pill mint">Testing Self-Efficacy</span>
                      </div>
                      <h2 style={{ fontSize: 21, fontWeight: 800, margin: 0, lineHeight: 1.45 }}>
                        Seberapa yakin kamu mampu melakukan skrining mandiri OraQuick® secara benar sesuai petunjuk?
                      </h2>
                      <div style={{ background: 'var(--surface)', padding: 18, borderRadius: 'var(--radius-inner)', border: '1.5px solid var(--border)' }}>
                        <div className="likert-circles-row">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`likert-circle-btn ${v === microCheckinScores.se ? 'active' : ''}`}
                              style={{ height: 50, fontSize: 17 }}
                              onClick={() => setMicroCheckinScores((prev) => ({ ...prev, se: v }))}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                        <div className="likert-anchors-row" style={{ marginTop: 8 }}>
                          <span>1 · Sangat Ragu</span>
                          <span>5 · Sangat Yakin</span>
                        </div>
                      </div>
                      <div className="task-nav-footer">
                        <button type="button" className="btn" onClick={() => setCheckinStep(1)}>
                          <ChevronLeft size={15} />
                          <span>Sebelumnya</span>
                        </button>
                        <button
                          type="button"
                          className="btn primary"
                          disabled={checkinSubmitting}
                          onClick={handleSubmitMicroCheckin}
                        >
                          <Check size={16} />
                          <span>{checkinSubmitting ? 'Mengevaluasi JITAI...' : 'Evaluasi Keputusan JITAI'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {checkinStep === 3 && (
                    <div className="task-stage-card">
                      {lastJitaiDecision && (
                        <div className="panel tint-mint" style={{ padding: '18px 20px', boxShadow: 'none' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                            <span className="pill mint">Keputusan JITAI · Kategori {lastJitaiDecision.ruleMatched}</span>
                            <span className="pill sky">{lastJitaiDecision.interventionCategory}</span>
                          </div>
                          <h2 style={{ fontSize: 19, fontWeight: 800, margin: '4px 0' }}>{lastJitaiDecision.title}</h2>
                          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text)' }}>{lastJitaiDecision.summary}</p>
                        </div>
                      )}

                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15.5, marginBottom: 10 }}>
                          Komitmen Rencana Mandiri TACT (Target · Action · Context · Time)
                        </div>
                        <div className="sheet-grid">
                          <div className="col-6">
                            <div className="panel tint-lemon" style={{ padding: '13px 15px', boxShadow: 'none', height: '100%' }}>
                              <strong style={{ fontSize: 13 }}>1. Target:</strong>
                              <span style={{ fontSize: 12.5 }}> Skrining mandiri OraQuick® Rapid HIV-1/2 secara tenang.</span>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="panel tint-mint" style={{ padding: '13px 15px', boxShadow: 'none', height: '100%' }}>
                              <strong style={{ fontSize: 13 }}>2. Action:</strong>
                              <span style={{ fontSize: 12.5 }}> Usap gusi atas &amp; bawah 1x, baca menit ke-20 s/d 40.</span>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="panel tint-sky" style={{ padding: '13px 15px', boxShadow: 'none', height: '100%' }}>
                              <strong style={{ fontSize: 13 }}>3. Context:</strong>
                              <span style={{ fontSize: 12.5 }}> Ruang pribadi aman + tombol Sembunyikan siap dipakai.</span>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="panel tint-peach" style={{ padding: '13px 15px', boxShadow: 'none', height: '100%' }}>
                              <strong style={{ fontSize: 13 }}>4. Time:</strong>
                              <span style={{ fontSize: 12.5 }}> Puasa makan/minum 15–30 menit &amp; cek masa jendela 12 minggu.</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="task-nav-footer">
                        <button type="button" className="btn" onClick={() => setCheckinStep(0)}>
                          <RotateCcw size={14} />
                          <span>Ulangi Check-In</span>
                        </button>
                        <button type="button" className="btn primary" onClick={() => setActiveTab('VIDEO')}>
                          <span>Lanjut ke Video Edukasi</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ===============================================================
              3. MENU 3: VIDEO EDUKASI (1 PAGE = 1 EPISODE STAGE)
                 HANYA UNTUK KELOMPOK INTERVENSI X=1 — DI-LOCK UNTUK KONTROL X=0
             =============================================================== */}
          {activeTab === 'VIDEO' && (
            <div className="task-stage-shell wide">
              {currentUser.groupAllocation === 'CONTROL' ? (
                <div className="task-stage-card" style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto', padding: '40px 24px' }}>
                  <div
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 20,
                      background: 'var(--lemon-pop)',
                      border: '2px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                      display: 'grid',
                      placeItems: 'center',
                      margin: '0 auto 10px',
                    }}
                  >
                    <Lock size={32} />
                  </div>

                  <div>
                    <span className="pill slate" style={{ marginBottom: 10 }}>
                      Terkunci · Khusus Kelompok Intervensi (X = 1)
                    </span>
                    <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 10px' }}>
                      Video Edukasi Dikunci untuk Kelompok Kontrol (X = 0)
                    </h1>
                    <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.6, maxWidth: 530, margin: '0 auto' }}>
                      Sesuai protokol penelitian, rangkaian 28 episode Video Edukasi hanya terbuka bagi peserta Kelompok Intervensi. Kamu tetap dapat mengakses <strong>Materi Bacaan</strong>, <strong>Kuis Pemahaman</strong>, dan <strong>Konsultasi AI</strong> secara penuh.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button type="button" className="btn primary" onClick={() => setActiveTab('MODUL')}>
                      <IconLibrary size={16} active />
                      <span>Buka Materi Bacaan</span>
                    </button>
                    <button type="button" className="btn" onClick={() => setActiveTab('CHATBOT')}>
                      <IconConsult size={16} />
                      <span>Tanya Konsultasi AI</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="task-stage-topbar">
                    <div className="task-step-indicator">
                      <IconVideoPlay size={15} active />
                      <span>
                        Episode {activeVideo.episode} dari {educationalVideos.length} · Ditonton {watchedVideosCount}/28
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="btn amber"
                        onClick={() => setVideoPickerOpen(true)}
                        style={{ height: 36, fontSize: 12.5 }}
                      >
                        <ListVideo size={15} />
                        <span>Pilih Episode (28)</span>
                      </button>
                    </div>
                  </div>

                  <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                    <div
                      className="slim-progress-fill"
                      style={{ width: `${Math.round((watchedVideosCount / educationalVideos.length) * 100)}%` }}
                    />
                  </div>

                  {/* Single-Focus Cinema Card (Tanpa Playlist Panjang yang Memaksa Scroll) */}
                  <div className="task-stage-card" style={{ padding: '22px' }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: 22,
                        alignItems: 'center',
                      }}
                    >
                      <div className="video-player-stage" style={{ maxHeight: 450, maxWidth: 270 }}>
                        <video
                          key={activeVideo.src}
                          ref={videoPlayerRef}
                          className="video-player-element"
                          src={`${activeVideo.src}#t=0.05`}
                          controls
                          playsInline
                          preload="auto"
                          autoPlay
                          onEnded={handleVideoEnded}
                        >
                          Peramban Anda tidak mendukung pemutar video HTML5.
                        </video>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="pill sky">{activeVideo.category}</span>
                          <span className="pill lemon">Durasi {activeVideo.duration}</span>
                          {completedVideosMap[activeVideo.id] && (
                            <span className="pill mint">
                              <Check size={12} />
                              <span>Selesai Ditonton</span>
                            </span>
                          )}
                        </div>

                        <h1 style={{ fontSize: 'clamp(20px, 2.3vw, 25px)', fontWeight: 800, margin: 0, lineHeight: 1.3 }}>
                          {activeVideo.title}
                        </h1>

                        <p style={{ margin: 0, fontSize: 14.5, color: 'var(--muted)', lineHeight: 1.62 }}>
                          {activeVideo.description}
                        </p>

                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 13,
                            fontWeight: 700,
                            color: 'var(--text)',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={autoPlayNextVideo}
                            onChange={(e) => setAutoPlayNextVideo(e.target.checked)}
                            style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
                          />
                          <span>Putar otomatis ke episode berikutnya</span>
                        </label>

                        <div className="task-nav-footer" style={{ marginTop: 6 }}>
                          <button
                            type="button"
                            className="btn"
                            disabled={selectedVideoIndex === 0}
                            onClick={() => setSelectedVideoIndex((i) => Math.max(0, i - 1))}
                          >
                            <ChevronLeft size={15} />
                            <span>Sebelumnya</span>
                          </button>

                          <button
                            type="button"
                            className={`btn ${completedVideosMap[activeVideo.id] ? 'pos' : ''}`}
                            onClick={() => handleMarkVideoCompleted(activeVideo.id)}
                          >
                            <Check size={15} />
                            <span>{completedVideosMap[activeVideo.id] ? 'Sudah Selesai' : 'Tandai Selesai'}</span>
                          </button>

                          {selectedVideoIndex < educationalVideos.length - 1 ? (
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() =>
                                setSelectedVideoIndex((i) => Math.min(educationalVideos.length - 1, i + 1))
                              }
                            >
                              <span>Episode Berikutnya</span>
                              <ChevronRight size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() => setActiveTab('MODUL')}
                            >
                              <span>Lanjut ke Materi</span>
                              <ChevronRight size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Modal Drawer Pemilih 28 Episode */}
                  {videoPickerOpen && (
                    <div className="module-modal-overlay" onClick={() => setVideoPickerOpen(false)}>
                      <div className="module-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div
                          style={{
                            padding: '16px 22px',
                            borderBottom: '1.5px solid var(--line-soft)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: 'var(--raised)',
                          }}
                        >
                          <div>
                            <span className="eyebrow-label" style={{ marginBottom: 4 }}>28 Episode Lengkap</span>
                            <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>Pilih Episode Video</h2>
                          </div>
                          <button type="button" className="circle-icon-btn" onClick={() => setVideoPickerOpen(false)}>
                            <X size={16} />
                          </button>
                        </div>

                        <div style={{ padding: '14px 18px', overflowY: 'auto', display: 'grid', gap: 8 }}>
                          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6 }}>
                            {(
                              [
                                { code: 'ALL', label: 'Semua (28)' },
                                { code: 'BAGIAN_1', label: 'Bagian 1 (1–7)' },
                                { code: 'BAGIAN_2', label: 'Bagian 2 (8–14)' },
                                { code: 'BAGIAN_3', label: 'Bagian 3 (15–21)' },
                                { code: 'BAGIAN_4', label: 'Bagian 4 (22–28)' },
                              ] as const
                            ).map((tab) => (
                              <button
                                key={tab.code}
                                type="button"
                                onClick={() => setVideoFilterGroup(tab.code)}
                                className={`sim-day-pill ${videoFilterGroup === tab.code ? 'active' : ''}`}
                              >
                                {tab.label}
                              </button>
                            ))}
                          </div>

                          {educationalVideos
                            .filter((v) => videoFilterGroup === 'ALL' || v.chapterGroup === videoFilterGroup)
                            .map((video) => {
                              const realIdx = video.episode - 1;
                              const isPlaying = realIdx === selectedVideoIndex;
                              const isWatched = Boolean(completedVideosMap[video.id]);
                              return (
                                <button
                                  key={video.id}
                                  type="button"
                                  className={`video-episode-item ${isPlaying ? 'active' : ''}`}
                                  onClick={() => {
                                    setSelectedVideoIndex(realIdx);
                                    setVideoPickerOpen(false);
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                    <span className={`pill ${isPlaying ? 'lemon' : isWatched ? 'mint' : 'slate'}`}>
                                      {isWatched ? '✓' : video.episode}
                                    </span>
                                    <span style={{ fontWeight: 700, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {video.title}
                                    </span>
                                  </div>
                                  <span style={{ fontFamily: 'var(--font-code)', fontSize: 11.5, color: 'var(--muted)' }}>
                                    {video.duration}
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ===============================================================
              6. MENU 6: KONSULTASI AI & BANTUAN DARURAT PASCA-TES (1 PAGE = 1 TASK)
             =============================================================== */}
          {activeTab === 'CHATBOT' && (
            <div className="task-stage-shell wide">
              <div className="task-stage-topbar">
                <div className="task-step-indicator">
                  <IconConsult size={15} active />
                  <span>Konsultasi Rahasia Pendamping AI</span>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setSupportModalOpen(true)}
                    className="btn danger"
                    style={{ height: 36, fontSize: 12.5 }}
                  >
                    <IconSupportHeart size={15} active />
                    <span>Darurat PEP &le;72j &amp; Rujukan PKPR</span>
                  </button>
                </div>
              </div>

              {/* Chat Container Full-Ratio */}
              <div className="panel chat-panel-shell" style={{ height: 'calc(100dvh - 235px)', minHeight: 430 }}>
                <div
                  style={{
                    padding: '12px 18px',
                    borderBottom: '2px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--surface)',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 11,
                        background: 'var(--mint-pop)',
                        color: '#073b2a',
                        border: '1.5px solid var(--border)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <IconCounselorAvatar size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>Pendamping TepatTes</div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--positive)' }} />
                        <span>Terenkripsi AES-256 · Tanpa Nama Asli</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleClearChatHistory}
                    className="btn"
                    style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                  >
                    <RotateCcw size={13} />
                    <span>Hapus Layar</span>
                  </button>
                </div>

                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    background: 'rgba(255, 255, 255, 0.45)',
                  }}
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                        gap: 4,
                      }}
                    >
                      <div className={msg.sender === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                        {msg.text ? (
                          <>
                            {msg.sender === 'assistant' ? renderFormattedChatText(msg.text) : msg.text}
                            {msg.isStreaming && <span className="streaming-cursor" />}
                          </>
                        ) : msg.isStreaming ? (
                          <span style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic' }}>
                            Sedang menyiapkan jawaban...
                          </span>
                        ) : (
                          msg.text
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--faint)', padding: '0 4px' }}>{msg.time}</span>
                    </div>
                  ))}

                  {messages.length <= 1 && !chatLoading && (
                    <div style={{ marginTop: 4 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>
                        Klik pertanyaan cepat:
                      </div>
                      <div className="chat-starter-strip">
                        {[
                          { q: 'Apa perbedaan HIV dan AIDS?', bg: 'var(--sky-card)' },
                          { q: 'Kenapa OraQuick mengusap gusi?', bg: 'var(--peach-card)' },
                          { q: 'Apa arti masa jendela 12 minggu?', bg: 'var(--lilac-card)' },
                          { q: 'Apa yang dilakukan jika muncul 2 garis?', bg: 'var(--mint-card)' },
                        ].map((item) => (
                          <button
                            key={item.q}
                            type="button"
                            className="chat-starter-chip"
                            style={{ background: item.bg }}
                            onClick={() => handleSendMessage(item.q)}
                          >
                            <span>{item.q}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--surface)', borderTop: '1.5px solid var(--border)' }}>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="chat-input-box"
                  >
                    <input
                      type="text"
                      className="input-field"
                      style={{ border: 0, padding: 0, height: 36, background: 'transparent' }}
                      placeholder="Tulis pertanyaanmu secara anonim di sini..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || chatLoading}
                      className="btn primary"
                      style={{ height: 36, padding: '0 16px', borderRadius: 999 }}
                    >
                      <Send size={14} />
                      <span>Kirim</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              4. MENU 4: MATERI BACAAN (1 PAGE = 1 MICRO-LESSON SLIDE)
             =============================================================== */}
          {activeTab === 'MODUL' && (
            <div className="task-stage-shell wide">
              {!selectedModule ? (
                <>
                  <div className="task-stage-topbar">
                    <div className="task-step-indicator">
                      <IconLibrary size={15} active />
                      <span>Pilih 1 Modul Bacaan ({Object.values(completedModules).filter(Boolean).length}/4 Selesai)</span>
                    </div>

                    <button type="button" className="btn primary" onClick={() => setActiveTab('KUIS')} style={{ height: 36, fontSize: 12.5 }}>
                      <IconQuizCheck size={15} active />
                      <span>Lanjut ke Kuis 5 Soal</span>
                    </button>
                  </div>

                  <div className="sheet-grid">
                    {modulesData.map((module) => {
                      const isDone = completedModules[module.id];
                      const modColorClass =
                        module.id === 'MOD-01'
                          ? 'mod-sky'
                          : module.id === 'MOD-02'
                          ? 'mod-peach'
                          : module.id === 'MOD-03'
                          ? 'mod-lilac'
                          : 'mod-mint';
                      const modPillClass =
                        module.id === 'MOD-01'
                          ? 'sky'
                          : module.id === 'MOD-02'
                          ? 'peach'
                          : module.id === 'MOD-03'
                          ? 'lilac'
                          : 'mint';

                      return (
                        <div key={module.id} className="col-6">
                          <div className={`module-card ${modColorClass}`}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                                <span className={`pill ${modPillClass}`}>{module.code}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>
                                    {module.readTime}
                                  </span>
                                  {isDone && (
                                    <span className="pill mint" style={{ height: 22, fontSize: 11 }}>
                                      <Check size={11} />
                                      <span>Selesai</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <h2 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 8px' }}>
                                {module.title}
                              </h2>
                              <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: 0, lineHeight: 1.55 }}>
                                {module.summary}
                              </p>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1.5px solid var(--rule)' }}>
                              <span className="pill slate">{module.sections.length} Bagian Singkat</span>
                              <button
                                type="button"
                                className="btn primary"
                                onClick={() => {
                                  setSelectedModule(module);
                                  setActiveModuleSlide(0);
                                }}
                                style={{ height: 36, fontSize: 13 }}
                              >
                                <BookOpen size={14} />
                                <span>Mulai Baca</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                /* PEMBACA 1 LAYAR = 1 SUB-BAB (STEP-BY-STEP TANPA DINDING TEKS PANJANG) */
                (() => {
                  const totalSlides = selectedModule.sections.length + 1; // sections + 1 slide ringkasan
                  const isSummarySlide = activeModuleSlide >= selectedModule.sections.length;
                  const currentSection = selectedModule.sections[activeModuleSlide];
                  const slidePct = Math.round(((activeModuleSlide + 1) / totalSlides) * 100);

                  return (
                    <div className="task-stage-shell">
                      <div className="task-stage-topbar">
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setSelectedModule(null)}
                          style={{ height: 35, fontSize: 12.5 }}
                        >
                          <ChevronLeft size={15} />
                          <span>Daftar Modul</span>
                        </button>

                        <span className="task-step-indicator">
                          <span>
                            {selectedModule.code} · Bagian {activeModuleSlide + 1} dari {totalSlides}
                          </span>
                        </span>
                      </div>

                      <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                        <div className="slim-progress-fill" style={{ width: `${slidePct}%` }} />
                      </div>

                      <div className="task-stage-card">
                        {!isSummarySlide && currentSection ? (
                          <>
                            <div>
                              <span className="eyebrow-label" style={{ marginBottom: 8 }}>
                                {selectedModule.title}
                              </span>
                              <h2 style={{ fontSize: 'clamp(19px, 2.3vw, 24px)', fontWeight: 800, margin: '0 0 12px' }}>
                                {currentSection.heading}
                              </h2>
                              <p
                                style={{
                                  fontSize: 15,
                                  lineHeight: 1.72,
                                  color: 'var(--text)',
                                  margin: 0,
                                  whiteSpace: 'pre-line',
                                }}
                              >
                                {currentSection.body}
                              </p>
                            </div>
                          </>
                        ) : (
                          <div className="panel tint-lemon" style={{ padding: '20px 22px', boxShadow: 'none' }}>
                            <span className="pill lemon" style={{ marginBottom: 10 }}>
                              Ringkasan Inti · {selectedModule.code}
                            </span>
                            <h2 style={{ fontSize: 21, fontWeight: 800, margin: '0 0 10px' }}>
                              Poin Kunci yang Perlu Kamu Ingat
                            </h2>
                            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 14.5, fontWeight: 600, lineHeight: 1.6 }}>
                              {selectedModule.keyTakeaways.map((pt, i) => (
                                <li key={i}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="task-nav-footer">
                          <button
                            type="button"
                            className="btn"
                            disabled={activeModuleSlide === 0}
                            onClick={() => setActiveModuleSlide((s) => Math.max(0, s - 1))}
                          >
                            <ChevronLeft size={15} />
                            <span>Bagian Sebelumnya</span>
                          </button>

                          {!isSummarySlide ? (
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() => setActiveModuleSlide((s) => s + 1)}
                            >
                              <span>Lanjut Bagian Berikutnya</span>
                              <ChevronRight size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() => {
                                setCompletedModules((prev) => ({
                                  ...prev,
                                  [selectedModule.id]: true,
                                }));
                                void fetch('/api/state', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'COMPLETE_MODULE',
                                    token: currentUser.token,
                                    groupAllocation: currentUser.groupAllocation,
                                    moduleId: selectedModule.id,
                                    completed: true,
                                  }),
                                }).catch(() => {});
                                showToast(`${selectedModule.code} selesai dibaca!`);
                                setSelectedModule(null);
                              }}
                            >
                              <Check size={16} />
                              <span>Tandai Selesai &amp; Kembali</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* ===============================================================
              5. MENU 5: KUIS PEMAHAMAN FORMATIF (1 PAGE = 1 QUESTION)
             =============================================================== */}
          {activeTab === 'KUIS' && (
            <div className="task-stage-shell">
              {!quizCompleted ? (
                (() => {
                  const activeQ = formativeQuizQuestions[quizIndex] || formativeQuizQuestions[0];
                  const chosenLetter = quizSelections[activeQ.id];
                  const chosenOption = activeQ.options.find((o) => o.letter === chosenLetter);
                  const isAnswered = Boolean(chosenLetter);
                  const isCorrectChoice = Boolean(chosenOption?.isCorrect);
                  const progressPct = Math.round(((quizIndex + 1) / formativeQuizQuestions.length) * 100);

                  return (
                    <>
                      <div className="task-stage-topbar">
                        <div className="task-step-indicator">
                          <IconQuizCheck size={15} active />
                          <span>
                            Kuis Pemahaman · Soal {quizIndex + 1} dari {formativeQuizQuestions.length}
                          </span>
                        </div>
                        <span className="pill lilac">{progressPct}% Selesai</span>
                      </div>

                      <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                        <div className="slim-progress-fill" style={{ width: `${progressPct}%` }} />
                      </div>

                      <div className="task-stage-card">
                        <h1 style={{ fontSize: 'clamp(18px, 2.2vw, 22px)', fontWeight: 800, lineHeight: 1.42, margin: 0 }}>
                          {activeQ.question}
                        </h1>

                        <div style={{ display: 'grid', gap: 10 }}>
                          {activeQ.options.map((opt) => {
                            const isPicked = chosenLetter === opt.letter;
                            let stateClass = '';
                            if (isAnswered) {
                              if (opt.isCorrect) stateClass = 'correct';
                              else if (isPicked && !opt.isCorrect) stateClass = 'incorrect';
                            }

                            return (
                              <button
                                key={opt.letter}
                                type="button"
                                className={`quiz-option-btn ${stateClass}`}
                                onClick={() =>
                                  setQuizSelections((prev) => ({
                                    ...prev,
                                    [activeQ.id]: opt.letter,
                                  }))
                                }
                              >
                                <span className="quiz-option-letter">{opt.letter}</span>
                                <span style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.5 }}>
                                  {opt.text}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {isAnswered && (
                          <div className={`quiz-feedback-box ${isCorrectChoice ? 'is-correct' : 'is-gentle'}`} style={{ marginTop: 4 }}>
                            <div style={{ marginBottom: 6 }}>
                              <span className={`pill ${isCorrectChoice ? 'mint' : 'lemon'}`}>
                                {isCorrectChoice ? (
                                  <>
                                    <Check size={12} />
                                    <span>Sip, kamu menangkap intinya!</span>
                                  </>
                                ) : (
                                  <>
                                    <Info size={12} />
                                    <span>Nggak apa-apa—ini bagian penting</span>
                                  </>
                                )}
                              </span>
                            </div>
                            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.58 }}>{activeQ.explanation}</p>
                          </div>
                        )}

                        <div className="task-nav-footer">
                          <button
                            type="button"
                            className="btn"
                            disabled={quizIndex === 0}
                            onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                          >
                            <ChevronLeft size={15} />
                            <span>Sebelumnya</span>
                          </button>

                          {quizIndex < formativeQuizQuestions.length - 1 ? (
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() => setQuizIndex((i) => i + 1)}
                            >
                              <span>Soal Berikutnya</span>
                              <ChevronRight size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() => setQuizCompleted(true)}
                            >
                              <span>Lihat Hasil Kuis</span>
                              <ChevronRight size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="task-stage-card">
                  <div style={{ textAlign: 'center' }}>
                    <span className="pill mint" style={{ marginBottom: 8 }}>Cek Pemahaman Selesai</span>
                    <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 6px' }}>
                      Skor Kamu: {quizScoreCount} dari {formativeQuizQuestions.length}
                    </h1>
                    <p style={{ margin: '0 auto', maxWidth: 500, fontSize: 14, color: 'var(--muted)' }}>
                      {quizScoreCount >= 4
                        ? 'Luar biasa! Kamu sudah memahami cara pakai OraQuick®, cara baca garis C/T, dan masa jendela 12 minggu.'
                        : 'Terima kasih sudah berlatih! Kamu boleh mengulang kuis atau bertanya langsung ke Konsultasi AI kapan saja.'}
                    </p>
                  </div>

                  <div className="panel tint-lemon" style={{ padding: '16px 18px', boxShadow: 'none' }}>
                    <strong style={{ fontSize: 14, marginBottom: 6, display: 'block' }}>3 Pengingat Penting:</strong>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, display: 'grid', gap: 5 }}>
                      <li><strong>2 Garis (C &amp; T) = Reaktif:</strong> Belum vonis akhir, lanjutkan tes konfirmasi di Puskesmas/PKPR.</li>
                      <li><strong>Tanpa Garis C = Invalid:</strong> Tes tidak sah, ulangi dengan kit baru (baca di menit 20–40).</li>
                      <li><strong>Masa Jendela 12 Minggu:</strong> Tes cairan gusi butuh hingga 12 minggu untuk mendeteksi paparan baru.</li>
                    </ul>
                  </div>

                  <div className="task-nav-footer">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setQuizSelections({});
                        setQuizIndex(0);
                        setQuizCompleted(false);
                      }}
                    >
                      <RotateCcw size={14} />
                      <span>Ulangi Kuis</span>
                    </button>

                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => setActiveTab('CHATBOT')}
                    >
                      <IconConsult size={16} active />
                      <span>Lanjut ke Konsultasi AI</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
      </main>

      {/* FULL-RATIO 6-MENU FLOATING CAPSULE NAVIGATOR (100% RESPONSIVE LAPTOP & HP) */}
      <div className="floating-capsule-wrap">
        <nav className="floating-capsule-nav" aria-label="Navigasi utama 6 tugas">
          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'KUESIONER' ? 'active' : ''}`}
            onClick={() => setActiveTab('KUESIONER')}
          >
            <IconSurvey size={17} active={activeTab === 'KUESIONER'} />
            <span>Kuesioner</span>
            {questionnaireSubmitted && <span className="capsule-nav-badge" title="Kuesioner tersimpan" />}
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'CHECKIN' ? 'active' : ''}`}
            onClick={() => setActiveTab('CHECKIN')}
          >
            <IconCheckInPulse size={17} active={activeTab === 'CHECKIN'} />
            <span>Check-In</span>
            {currentUser.groupAllocation === 'CONTROL' && (
              <span className="capsule-nav-lock hide-on-mobile" title="Khusus Intervensi">
                <Lock size={11} />
              </span>
            )}
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'VIDEO' ? 'active' : ''}`}
            onClick={() => setActiveTab('VIDEO')}
          >
            <IconVideoPlay size={17} active={activeTab === 'VIDEO'} />
            <span>Video</span>
            {currentUser.groupAllocation === 'CONTROL' && (
              <span className="capsule-nav-lock hide-on-mobile" title="Dikunci untuk Kelompok Kontrol">
                <Lock size={11} />
              </span>
            )}
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'MODUL' ? 'active' : ''}`}
            onClick={() => setActiveTab('MODUL')}
          >
            <IconLibrary size={17} active={activeTab === 'MODUL'} />
            <span>Materi</span>
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'KUIS' ? 'active' : ''}`}
            onClick={() => setActiveTab('KUIS')}
          >
            <IconQuizCheck size={17} active={activeTab === 'KUIS'} />
            <span>Kuis</span>
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'CHATBOT' ? 'active' : ''}`}
            onClick={() => setActiveTab('CHATBOT')}
          >
            <IconConsult size={17} active={activeTab === 'CHATBOT'} />
            <span>Konsultasi</span>
          </button>
        </nav>
      </div>

      {/* SHEET MODAL DARURAT PEP <=72 JAM, TRIASE HASIL & RUJUKAN PKPR */}
      {supportModalOpen && (
        <div className="module-modal-overlay" onClick={() => setSupportModalOpen(false)}>
          <div className="module-modal-content" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: '16px 22px',
                borderBottom: '1.5px solid var(--line-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--raised)',
              }}
            >
              <div>
                <span className="pill rose" style={{ marginBottom: 4 }}>Panduan Pasca-Tes &amp; Darurat</span>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>
                  Langkah Tenang Setelah Tes &amp; Info PEP &le; 72 Jam
                </h2>
              </div>
              <button type="button" className="circle-icon-btn" onClick={() => setSupportModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '20px 22px', overflowY: 'auto', display: 'grid', gap: 14 }}>
              <div className="panel tint-lemon" style={{ padding: '16px 18px', boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="pill lemon">Darurat Peka Waktu</span>
                  <strong style={{ fontFamily: 'var(--font-code)', fontSize: 12 }}>&le; 72 JAM</strong>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4 }}>
                  Baru mengalami paparan berisiko dalam 72 jam terakhir?
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                  Segera kunjungi IGD RS atau Puskesmas rujukan untuk menanyakan <strong>PEP (Post-Exposure Prophylaxis)</strong> — efektif bila dimulai sesegera mungkin (&lt; 24–72 jam), jangan menunggu masa jendela 12 minggu.
                </p>
              </div>

              <div className="panel tint-coral" style={{ padding: '16px 18px', boxShadow: 'none', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="pill rose">Jika Muncul 2 Garis (C &amp; T)</span>
                  <strong style={{ fontFamily: 'var(--font-code)', fontSize: 12 }}>REAKTIF</strong>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  Tarik napas. Hasil ini belum merupakan vonis diagnosis akhir.
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                  Lanjutkan tes konfirmasi resmi di layanan ramah remaja <strong>PKPR Puskesmas</strong> atau klinik VCT. Kamu bisa menyalin draf pesan di bawah untuk meminta teman/kakak tepercaya menemani.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" onClick={handleCopyCompanionMessage} className="btn primary" style={{ height: 36, fontSize: 12.5 }}>
                    {companionScriptCopied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{companionScriptCopied ? 'Pesan Tersalin!' : 'Salin Pesan Minta Ditemani'}</span>
                  </button>
                  <a href="https://kemkes.go.id" target="_blank" rel="noopener noreferrer" className="btn" style={{ height: 36, fontSize: 12.5, textDecoration: 'none' }}>
                    <span>Info Kemenkes</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <div className="panel tint-mint" style={{ padding: '13px', boxShadow: 'none' }}>
                  <strong style={{ fontSize: 13 }}>1 Garis C (Nonreaktif)</strong>
                  <span style={{ fontSize: 12.5, marginTop: 4 }}>Negatif saat ini; perhatikan masa jendela 12 minggu.</span>
                </div>
                <div className="panel tint-sky" style={{ padding: '13px', boxShadow: 'none' }}>
                  <strong style={{ fontSize: 13 }}>Garis C Kosong (Invalid)</strong>
                  <span style={{ fontSize: 12.5, marginTop: 4 }}>Tidak sah; wajib ulangi memakai kit baru.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PRIVASI SINGKAT (DARI HEADER UTAMA) */}
      {isPrivacyModalOpen && (
        <div
          className="module-modal-overlay"
          onClick={() => setIsPrivacyModalOpen(false)}
        >
          <div
            className="module-modal-content"
            style={{ maxWidth: 560 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1.5px solid var(--line-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--raised)',
              }}
            >
              <div>
                <span className="eyebrow-label" style={{ marginBottom: 4 }}>
                  Privasi Tanpa Jargon
                </span>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>
                  Perlindungan Privasi Sesi Kamu
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="circle-icon-btn"
                aria-label="Tutup"
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '22px 24px', display: 'grid', gap: 14, overflowY: 'auto' }}>
              <div className="panel tint-teal" style={{ padding: '14px 16px', boxShadow: 'none' }}>
                <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                  ID Samaran Aktif: <code>{currentUser.token}</code>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
                  Akun ini tidak terhubung ke nama asli, nomor telepon, atau alamat rumahmu. Pesan konsultasi disaring dengan <em>PII Scrubber</em> dan dienkripsi AES-256-GCM.
                </p>
              </div>
              <div className="panel tint-amber" style={{ padding: '14px 16px', boxShadow: 'none' }}>
                <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                  Cara Kerja Tombol &ldquo;Sembunyikan&rdquo;
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
                  Menekan <strong>Sembunyikan</strong> langsung menutup seluruh tampilan TepatTes dan menggantinya dengan materi pelajaran Biologi SMA (beserta judul tab browser). Ingat bahwa riwayat peramban tetap mengikuti pengaturan browser di perangkatmu.
                </p>
              </div>
            </div>
            <div
              style={{
                padding: '14px 24px',
                borderTop: '1.5px solid var(--line-soft)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--raised)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setIsPrivacyModalOpen(false);
                  handleLogout();
                }}
                className="btn"
                style={{ color: 'var(--pill-negative-ink)' }}
              >
                <LogOut size={14} />
                <span>Keluar Akun</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="btn primary"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY MODE SAMARAN (STEALTH PANIC SCREEN) */}
      {isStealthMode && (
        <div className="stealth-overlay" role="dialog" aria-modal="true" aria-label="Catatan Pembelajaran Siswa">
          <div className="stealth-inner">
            <div className="stealth-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <BookOpen size={20} color="var(--accent)" />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>Catatan Pembelajaran Siswa</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Biologi Kelas XI · Bab 7: Sistem Pertahanan &amp; Imunologi Manusia</div>
                </div>
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setIsStealthMode(false);
                  showToast('Mode samaran ditutup. Melanjutkan sesi.');
                }}
                style={{ fontSize: 12.5, height: 36, padding: '0 14px' }}
              >
                <X size={14} />
                <span>Kembali</span>
              </button>
            </div>

            <div className="panel" style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 10px', color: 'var(--text)' }}>
                1. Konsep Dasar Imunitas Bawaan &amp; Adaptif
              </h3>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: 'var(--text)', marginBottom: 12 }}>
                Imunitas spesifik merupakan mekanisme pertahanan tubuh yang mengenali antigen patogen secara spesifik dan membentuk memori imunologis melalui kerja sel-sel limfosit.
              </p>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: 'var(--muted)', margin: 0 }}>
                Limfosit T berkembang di timus dan berperan dalam respons imun seluler. Sel T CD4+ (T helper) mengoordinasikan respons imun melalui pelepasan sitokin, sedangkan sel T CD8+ menghancurkan sel inang yang terinfeksi patogen intraseluler.
              </p>
            </div>

            <div className="panel">
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 10px', color: 'var(--text)' }}>
                2. Pembentukan Antibodi oleh Sel Limfosit B
              </h3>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: 'var(--text)', margin: 0 }}>
                Limfosit B berdiferensiasi menjadi sel plasma yang mensekresikan imunoglobulin (IgG, IgM, IgA, IgE, dan IgD). Ikatan antigen-antibodi menetralkan toksin, memicu aglutinasi, atau mengaktifkan komplemen.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFIKASI */}
      {toastMessage && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 84,
            right: 20,
            zIndex: 80,
            background: 'var(--surface)',
            color: 'var(--text)',
            padding: '10px 16px',
            borderRadius: 999,
            border: '2px solid var(--border)',
            fontSize: 13,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <Check size={16} color="var(--positive)" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
