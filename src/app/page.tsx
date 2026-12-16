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
  IconConsult,
  IconCounselorAvatar,
  IconLibrary,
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

type AppTab = 'KUESIONER' | 'VIDEO' | 'MODUL' | 'CHATBOT' | 'BANTUAN';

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

  // Modul, Kuis Formatif & Privasi Modal State
  const [selectedModule, setSelectedModule] = useState<ModuleItem | null>(null);
  const [completedModules, setCompletedModules] = useState<Record<string, boolean>>({});
  const [learningMode, setLearningMode] = useState<'BACAAN' | 'KUIS'>('BACAAN');
  const [moduleCategoryFilter, setModuleCategoryFilter] = useState<string>('ALL');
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
          showToast(
            `Evaluasi JITAI ${dp} selesai: Kategori ${data.decision.ruleMatched} aktif!`
          );
          return;
        }
      }
      showToast('Respons Micro-Check-In berhasil dicatat.');
    } catch {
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
              1. HALAMAN KUESIONER (Disajikan Langsung Setelah Login)
             =============================================================== */}
          {activeTab === 'KUESIONER' && (
            <div>
              {/* BAR SIMULASI HARI */}
              <div className="sim-day-bar">
                <div className="sim-day-label">
                  <IconSliders size={13} />
                  <span>
                    Tahap Hari {currentUser.groupAllocation === 'CONTROL' ? '(Pre/Post)' : '(DP1–DP3)'}:
                  </span>
                </div>
                {(currentUser.groupAllocation === 'CONTROL'
                  ? (['H0', 'H10'] as const)
                  : (['H0', 'H1', 'H4', 'H8', 'H10'] as const)
                ).map((day) => {
                  const dayLabels: Record<string, string> = {
                    H0: 'H0 (Pre)',
                    H1: 'H1 (DP1)',
                    H4: 'H4 (DP2)',
                    H8: 'H8 (DP3)',
                    H10: 'H10 (Post)',
                  };
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`sim-day-pill ${simulatedDay === day ? 'active' : ''}`}
                      onClick={() => handleSelectSimDay(day)}
                    >
                      {dayLabels[day]}
                    </button>
                  );
                })}
              </div>

              {/* SUBTAB NAVIGASI KUESIONER */}
              <div className="questionnaire-subtabs">
                <button
                  type="button"
                  className={`subtab-btn ${questionnaireSubTab === 'PRE_POST' ? 'active' : ''}`}
                  onClick={() => setQuestionnaireSubTab('PRE_POST')}
                >
                  1. Pre/Posttest
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${questionnaireSubTab === 'MICRO_CHECKIN' ? 'active' : ''}`}
                  onClick={() => setQuestionnaireSubTab('MICRO_CHECKIN')}
                >
                  2. Micro-Check-In {currentUser.groupAllocation === 'CONTROL' ? '(Intervensi)' : ''}
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${questionnaireSubTab === 'TACT_PLAN' ? 'active' : ''}`}
                  onClick={() => setQuestionnaireSubTab('TACT_PLAN')}
                >
                  3. Rencana TACT {currentUser.groupAllocation === 'CONTROL' ? '(Intervensi)' : ''}
                </button>
              </div>

              {/* TAMPILAN KHUSUS SUBTAB 2: MICRO-CHECK-IN */}
              {questionnaireSubTab === 'MICRO_CHECKIN' && (
                currentUser.groupAllocation === 'CONTROL' ? (
                  <div className="panel" style={{ padding: '32px 24px', marginBottom: 20, textAlign: 'center' }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        background: 'rgba(13, 148, 136, 0.12)',
                        display: 'grid',
                        placeItems: 'center',
                        margin: '0 auto 14px',
                        color: '#0d9488',
                      }}
                    >
                      <Lock size={24} />
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px', color: 'var(--text)' }}>
                      Micro-Check-In JITAI Khusus Kelompok Intervensi (X = 1)
                    </h3>
                    <p style={{ fontSize: 13.5, color: 'var(--muted)', maxWidth: 540, margin: '0 auto 18px', lineHeight: 1.55 }}>
                      Sesuai protokol penelitian skripsi, evaluasi adaptif harian berbasis titik keputusan (DP1 pada Hari ke-1, DP2 pada Hari ke-4, dan DP3 pada Hari ke-8) yang memutakhirkan variabel penyesuaian (tailoring variables) secara real-time merupakan perlakuan adaptif untuk Kelompok Intervensi.
                    </p>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn primary"
                        onClick={() => setQuestionnaireSubTab('PRE_POST')}
                      >
                        Buka Kuesioner Pre/Posttest
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setActiveTab('CHATBOT')}
                      >
                        Buka Konsultasi Chatbot AI
                      </button>
                    </div>
                  </div>
                ) : (
                <div className="panel" style={{ padding: '20px', marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: 'var(--accent)' }}>
                        Micro-Check-In Cepat (&lt; 60 Detik)
                      </h2>
                      <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '4px 0 0' }}>
                        Evaluasi harian untuk memicu intervensi adaptif JITAI ({simulatedDay === 'H0' ? 'H0 - Pengukuran Awal' : simulatedDay === 'H1' ? 'Titik Keputusan DP1 (Hari 1)' : simulatedDay === 'H4' ? 'Titik Keputusan DP2 (Hari 4)' : simulatedDay === 'H8' ? 'Titik Keputusan DP3 (Hari 8)' : 'Pasca-Intervensi (Hari 10)'}).
                      </p>
                    </div>
                    <span className="pill teal">Rule-Based JITAI</span>
                  </div>

                  <div style={{ display: 'grid', gap: 14 }}>
                    <div className="mockup-question-card">
                      <div className="mockup-question-header">
                        <span className="mockup-item-code">PR</span>
                        <p className="mockup-item-text">Perceived Risk: Seberapa penting bagi Anda untuk mengetahui status kesehatan seksual Anda saat ini?</p>
                      </div>
                      <div className="likert-circles-container">
                        <div className="likert-circles-row">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`likert-circle-btn ${v === microCheckinScores.pr ? 'active' : ''}`}
                              onClick={() => {
                                setMicroCheckinScores((prev) => ({ ...prev, pr: v }));
                                showToast(`Tanggapan risiko (PR = ${v}) dipilih`);
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                        <div className="likert-anchors-row">
                          <span>Sangat Rendah</span>
                          <span>Sangat Tinggi</span>
                        </div>
                      </div>
                    </div>

                    <div className="mockup-question-card">
                      <div className="mockup-question-header">
                        <span className="mockup-item-code">PC</span>
                        <p className="mockup-item-text">Privacy Concern: Seberapa besar kekhawatiran Anda terhadap kerahasiaan data atau privasi perangkat saat mencari informasi kesehatan?</p>
                      </div>
                      <div className="likert-circles-container">
                        <div className="likert-circles-row">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`likert-circle-btn ${v === microCheckinScores.pc ? 'active' : ''}`}
                              onClick={() => {
                                setMicroCheckinScores((prev) => ({ ...prev, pc: v }));
                                showToast(`Tanggapan kekhawatiran privasi (PC = ${v}) dipilih`);
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                        <div className="likert-anchors-row">
                          <span>Sangat Tenang (1)</span>
                          <span>Sangat Khawatir (5)</span>
                        </div>
                      </div>
                    </div>

                    <div className="mockup-question-card">
                      <div className="mockup-question-header">
                        <span className="mockup-item-code">SE</span>
                        <p className="mockup-item-text">Testing Self-Efficacy: Seberapa yakin Anda mampu melakukan tes mandiri OraQuick® secara benar tanpa bantuan orang lain?</p>
                      </div>
                      <div className="likert-circles-container">
                        <div className="likert-circles-row">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`likert-circle-btn ${v === microCheckinScores.se ? 'active' : ''}`}
                              onClick={() => {
                                setMicroCheckinScores((prev) => ({ ...prev, se: v }));
                                showToast(`Tanggapan efikasi diri (SE = ${v}) dipilih`);
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                        <div className="likert-anchors-row">
                          <span>Sangat Ragu</span>
                          <span>Sangat Yakin</span>
                        </div>
                      </div>
                    </div>

                    {lastJitaiDecision && (
                      <div
                        className="panel tint-teal"
                        style={{
                          padding: '14px 16px',
                          borderRadius: 'var(--radius-inner)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--accent)' }}>
                            Hasil Keputusan JITAI: Kategori {lastJitaiDecision.ruleMatched}
                          </span>
                          <span className="pill teal" style={{ height: 22, fontSize: 11 }}>
                            {lastJitaiDecision.interventionCategory}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text)', marginBottom: 4 }}>
                          {lastJitaiDecision.title}
                        </div>
                        <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                          {lastJitaiDecision.summary}
                        </p>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                      <button
                        type="button"
                        className="btn primary"
                        disabled={checkinSubmitting}
                        onClick={handleSubmitMicroCheckin}
                        style={{ height: 40, padding: '0 18px' }}
                      >
                        <Check size={15} />
                        <span>
                          {checkinSubmitting
                            ? 'Mengevaluasi Aturan JITAI...'
                            : 'Simpan & Evaluasi JITAI'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
                )
              )}

              {/* TAMPILAN KHUSUS SUBTAB 3: RENCANA TACT */}
              {questionnaireSubTab === 'TACT_PLAN' && (
                currentUser.groupAllocation === 'CONTROL' ? (
                  <div className="panel" style={{ padding: '32px 24px', marginBottom: 20, textAlign: 'center' }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        background: 'rgba(13, 148, 136, 0.12)',
                        display: 'grid',
                        placeItems: 'center',
                        margin: '0 auto 14px',
                        color: '#0d9488',
                      }}
                    >
                      <Lock size={24} />
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px', color: 'var(--text)' }}>
                      Rencana Tindakan TACT Khusus Kelompok Intervensi (X = 1)
                    </h3>
                    <p style={{ fontSize: 13.5, color: 'var(--muted)', maxWidth: 540, margin: '0 auto 18px', lineHeight: 1.55 }}>
                      Penyusunan rencana Target, Action, Context, dan Time untuk skrining mandiri OraQuick® dengan dukungan rujukan aktif merupakan bagian dari perlakuan adaptif Kelompok Intervensi.
                    </p>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="btn primary"
                        onClick={() => setQuestionnaireSubTab('PRE_POST')}
                      >
                        Buka Kuesioner Pre/Posttest
                      </button>
                    </div>
                  </div>
                ) : (
                <div className="panel" style={{ padding: '20px', marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: 'var(--accent)' }}>
                        Rencana Tindakan Mandiri (TACT Action Plan)
                      </h2>
                      <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '4px 0 0' }}>
                        Kerangka Target, Action, Context, dan Time untuk skrining mandiri OraQuick®.
                      </p>
                    </div>
                    <span className="pill cobalt">Komitmen TACT</span>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ padding: '14px 16px', borderRadius: 12, background: '#fef9c3', border: '2px solid var(--border)', boxShadow: '2px 2px 0px var(--shadow-color)' }}>
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0f172a', marginBottom: 4 }}>1. Target (Sasaran)</div>
                      <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>Melaksanakan skrining mandiri HIVST menggunakan alat OraQuick® Rapid HIV-1/2 Antibody Test secara mandiri.</div>
                    </div>
                    <div style={{ padding: '14px 16px', borderRadius: 12, background: '#ccfbf1', border: '2px solid var(--border)', boxShadow: '2px 2px 0px var(--shadow-color)' }}>
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0f172a', marginBottom: 4 }}>2. Action (Tindakan Teknis)</div>
                      <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>Mengusap gusi atas 1 kali dan gusi bawah 1 kali, memasukkan pad ke tabung reagen, dan membaca garis hasil pada menit ke-20 hingga 40.</div>
                    </div>
                    <div style={{ padding: '14px 16px', borderRadius: 12, background: '#e0f2fe', border: '2px solid var(--border)', boxShadow: '2px 2px 0px var(--shadow-color)' }}>
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0f172a', marginBottom: 4 }}>3. Context (Konteks Ruang & Privasi)</div>
                      <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>Di ruang pribadi yang tenang dan nyaman, memastikan keamanan gawai serta tersedianya tombol samaran bila diperlukan.</div>
                    </div>
                    <div style={{ padding: '14px 16px', borderRadius: 12, background: '#dcfce7', border: '2px solid var(--border)', boxShadow: '2px 2px 0px var(--shadow-color)' }}>
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0f172a', marginBottom: 4 }}>4. Time (Waktu Pelaksanaan)</div>
                      <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>Dilakukan saat kondisi santai, tidak makan atau minum 15–30 menit sebelum pemeriksaan, memperhatikan window period 12 minggu.</div>
                    </div>
                  </div>
                </div>
                )
              )}

              {/* TAMPILAN SUBTAB 1: PRE/POSTTEST */}
              {questionnaireSubTab === 'PRE_POST' && (
                <>
                  {/* SEGMENTED SWITCH PRETEST VS POSTTEST */}
                  <div className="phase-segmented-container">
                    <button
                      type="button"
                      className={`phase-segmented-btn ${demographics.measurementPhase.startsWith('Pretest') ? 'active' : ''}`}
                      onClick={() => {
                        setDemographics((prev) => ({ ...prev, measurementPhase: 'Pretest (T0 - Pengukuran Awal)' }));
                        showToast('Instrumen aktif: Pretest (Hari ke-0)');
                      }}
                    >
                      Pretest (Hari ke-0)
                    </button>
                    <button
                      type="button"
                      className={`phase-segmented-btn ${demographics.measurementPhase.startsWith('Posttest') ? 'active' : ''}`}
                      onClick={() => {
                        setDemographics((prev) => ({ ...prev, measurementPhase: 'Posttest (T1 - Hari ke-14)' }));
                        showToast('Instrumen aktif: Posttest (Hari ke-10)');
                      }}
                    >
                      Posttest (Hari ke-10)
                    </button>
                  </div>

                  {/* STICKY PROGRESS HEADER & AUTO-FILL CONTROL */}
                  <div className="sticky-survey-progress">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        marginBottom: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)' }}>
                        Progres Instrumen:{' '}
                        <span style={{ fontFamily: 'var(--font-code)', color: 'var(--accent)' }}>
                          {questionnaireScores.answeredCount}/{questionnaireScores.totalQuestions}
                        </span>{' '}
                        butir ({Math.round((questionnaireScores.answeredCount / questionnaireScores.totalQuestions) * 100)}%)
                      </span>
                      <button
                        type="button"
                        className="btn"
                        onClick={handleQuickFillAnswers}
                        style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                      >
                        <IconSliders size={12} />
                        <span>Isi Simulasi</span>
                      </button>
                    </div>
                    <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                      <div
                        className="slim-progress-fill"
                        style={{
                          width: `${Math.round(
                            (questionnaireScores.answeredCount / questionnaireScores.totalQuestions) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

              {/* Status Selesai / Ringkasan Skor Kuesioner */}
              {questionnaireSubmitted && (
                <div
                  className="panel tint-teal"
                  style={{
                    padding: '16px 20px',
                    marginBottom: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          background: 'var(--accent)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          flex: 'none',
                        }}
                      >
                        <Check size={20} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                          Kuesioner Penelitian Telah Terisi Lengkap ({questionnaireScores.answeredCount}/30 Butir)
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                          Data tersimpan di penyimpanan lokal (siap untuk sinkronisasi database Supabase). Anda dapat meninjau atau memperbarui jawaban kapan saja.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(
                          currentUser.groupAllocation === 'CONTROL' ? 'CHATBOT' : 'VIDEO'
                        )
                      }
                      className="btn primary"
                    >
                      <span>
                        {currentUser.groupAllocation === 'CONTROL'
                          ? 'Buka Konsultasi Chatbot AI'
                          : 'Buka Video Edukasi'}
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  </div>

                  {/* Ringkasan Skor Subskala */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: 8,
                      paddingTop: 10,
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>Privasi (PT)</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent)' }}>{questionnaireScores.pt} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>/ 40</span></div>
                    </div>
                    <div style={{ padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>Efikasi Diri (SE)</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent)' }}>{questionnaireScores.se} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>/ 40</span></div>
                    </div>
                    <div style={{ padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>Intensi (INT)</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent)' }}>{questionnaireScores.int} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>/ 30</span></div>
                    </div>
                    <div style={{ padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>Bantuan (HS)</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent)' }}>{questionnaireScores.hs} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>/ 40</span></div>
                    </div>
                    <div style={{ padding: '8px 10px', background: 'var(--accent-soft)', borderRadius: 8, border: '1px solid var(--accent)' }}>
                      <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700 }}>Total Komposit</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent)' }}>{questionnaireScores.total} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>/ 150</span></div>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleQuestionnaireSubmit}>
                {/* Bagian A: Karakteristik Responden (Kovariat Penelitian) */}
                <div className="panel" style={{ marginBottom: 20 }}>
                  <div className="panel-header">
                    <div>
                      <div className="eyebrow-label" style={{ marginBottom: 3 }}>
                        Bagian 01 · Data Demografis
                      </div>
                      <h2>Karakteristik Responden</h2>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--muted)' }}>
                        Kovariat dasar untuk analisis statistik penelitian tanpa identitas pribadi.
                      </p>
                    </div>
                  </div>
                  <div className="sheet-grid">
                    {/* Alokasi Klaster Penelitian */}
                    <div className="col-12" style={{ marginBottom: 4 }}>
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-inner)',
                          background:
                            currentUser.groupAllocation === 'CONTROL'
                              ? 'rgba(13, 148, 136, 0.08)'
                              : 'var(--accent-soft)',
                          border: `1.5px solid ${
                            currentUser.groupAllocation === 'CONTROL' ? '#0d9488' : 'var(--accent)'
                          }`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>
                            Klaster Penelitian (Peneliti: Abdullah Azzam, NIM. 223001)
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>
                            {currentUser.groupAllocation === 'CONTROL'
                              ? 'Kelompok Kontrol (X = 0)'
                              : 'Kelompok Intervensi (X = 1)'}
                          </div>
                        </div>
                        <span
                          className={currentUser.groupAllocation === 'CONTROL' ? 'pill slate' : 'pill teal'}
                          style={{ fontWeight: 800, fontSize: 11 }}
                        >
                          {currentUser.groupAllocation === 'CONTROL'
                            ? 'X = 0 • Chatbot AI (Tanpa Video Edukasi)'
                            : 'X = 1 • Akses Penuh Video + JITAI + Chatbot AI'}
                        </span>
                      </div>
                    </div>

                    {/* Waktu Pengukuran */}
                    <div className="col-6">
                      <label
                        style={{
                          display: 'block',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          marginBottom: 6,
                        }}
                      >
                        Waktu Pengukuran Kuesioner
                      </label>
                      <select
                        className="input-field"
                        value={demographics.measurementPhase}
                        onChange={(e) =>
                          setDemographics({ ...demographics, measurementPhase: e.target.value })
                        }
                      >
                        <option value="">-- Pilih Fase Pengukuran --</option>
                        <option value="Pretest (T0 - Pengukuran Awal)">Pretest (T0 - Pengukuran Awal)</option>
                        <option value="Posttest (T1 - Hari ke-14)">Posttest (T1 - Hari ke-14)</option>
                      </select>
                    </div>

                    {/* Usia */}
                    <div className="col-6">
                      <label
                        style={{
                          display: 'block',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          marginBottom: 6,
                        }}
                      >
                        Usia Saat Ini (Rentang Inklusi: 15–19 Tahun)
                      </label>
                      <select
                        className="input-field"
                        value={demographics.age}
                        onChange={(e) =>
                          setDemographics({ ...demographics, age: e.target.value })
                        }
                      >
                        <option value="">-- Pilih Usia --</option>
                        <option value="15">15 Tahun</option>
                        <option value="16">16 Tahun</option>
                        <option value="17">17 Tahun</option>
                        <option value="18">18 Tahun</option>
                        <option value="19">19 Tahun</option>
                      </select>
                    </div>

                    {/* Jenis Kelamin */}
                    <div className="col-6">
                      <label
                        style={{
                          display: 'block',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          marginBottom: 6,
                        }}
                      >
                        Jenis Kelamin
                      </label>
                      <select
                        className="input-field"
                        value={demographics.gender}
                        onChange={(e) =>
                          setDemographics({
                            ...demographics,
                            gender: e.target.value,
                          })
                        }
                      >
                        <option value="">-- Pilih Jenis Kelamin --</option>
                        <option value="Perempuan">Perempuan</option>
                        <option value="Laki-laki">Laki-laki</option>
                      </select>
                    </div>

                    {/* Tingkat Kelas */}
                    <div className="col-6">
                      <label
                        style={{
                          display: 'block',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          marginBottom: 6,
                        }}
                      >
                        Tingkat Kelas
                      </label>
                      <select
                        className="input-field"
                        value={demographics.grade}
                        onChange={(e) =>
                          setDemographics({
                            ...demographics,
                            grade: e.target.value,
                          })
                        }
                      >
                        <option value="">-- Pilih Kelas --</option>
                        <option value="Kelas X">Kelas X</option>
                        <option value="Kelas XI">Kelas XI</option>
                        <option value="Kelas XII">Kelas XII</option>
                      </select>
                    </div>

                    {/* Riwayat Informasi HIV */}
                    <div className="col-6">
                      <label
                        style={{
                          display: 'block',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          marginBottom: 6,
                        }}
                      >
                        Riwayat Paparan Informasi HIV / Kesehatan Seksual
                      </label>
                      <select
                        className="input-field"
                        value={demographics.priorHivInfo}
                        onChange={(e) =>
                          setDemographics({
                            ...demographics,
                            priorHivInfo: e.target.value,
                          })
                        }
                      >
                        <option value="">-- Pilih Riwayat Informasi --</option>
                        <option value="Pernah mendapatkan penyuluhan/informasi resmi sebelumnya">
                          Pernah mendapatkan penyuluhan/informasi resmi sebelumnya
                        </option>
                        <option value="Belum pernah mendapatkan penyuluhan/informasi resmi sebelumnya">
                          Belum pernah mendapatkan penyuluhan/informasi resmi sebelumnya
                        </option>
                      </select>
                    </div>

                    {/* Status Kepemilikan Perangkat (Shared Device) */}
                    <div className="col-6">
                      <label
                        style={{
                          display: 'block',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          marginBottom: 6,
                        }}
                      >
                        Status Kepemilikan Perangkat Gawai
                      </label>
                      <select
                        className="input-field"
                        value={demographics.sharedDevice}
                        onChange={(e) =>
                          setDemographics({
                            ...demographics,
                            sharedDevice: e.target.value,
                          })
                        }
                      >
                        <option value="">-- Pilih Status Kepemilikan --</option>
                        <option value="Perangkat milik pribadi sepenuhnya (tidak dipakai bersama)">
                          Perangkat milik pribadi sepenuhnya (tidak dipakai bersama)
                        </option>
                        <option value="Perangkat digunakan bersama orang tua/saudara/teman (shared device)">
                          Perangkat digunakan bersama orang tua/saudara/teman (shared device)
                        </option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Bagian B: Butir Pertanyaan Penelitian (4 Konstruk, Total 30 Butir) */}
                <div className="panel" style={{ marginBottom: 24 }}>
                  <div className="panel-header" style={{ flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div className="eyebrow-label" style={{ marginBottom: 3 }}>
                        Bagian 02 · Instrumen Utama (30 Butir)
                      </div>
                      <h2>Pernyataan Penelitian</h2>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--muted)' }}>
                        Pilihlah skala 1 hingga 5 yang paling mewakili keyakinan Anda secara jujur.
                      </p>
                    </div>
                  </div>

                  {/* Filter / Navigasi Konstruk (Sangat praktis di HP dan Tablet) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      overflowX: 'auto',
                      paddingBottom: 12,
                      marginBottom: 16,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
                      Filter Konstruk:
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveConstructFilter('ALL')}
                      className={`btn ${activeConstructFilter === 'ALL' ? 'primary' : ''}`}
                      style={{ height: 32, padding: '0 12px', fontSize: 12, borderRadius: 20 }}
                    >
                      Semua Butir (30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveConstructFilter('PT')}
                      className={`btn ${activeConstructFilter === 'PT' ? 'primary' : ''}`}
                      style={{ height: 32, padding: '0 12px', fontSize: 12, borderRadius: 20 }}
                    >
                      1. Privasi (8)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveConstructFilter('SE')}
                      className={`btn ${activeConstructFilter === 'SE' ? 'primary' : ''}`}
                      style={{ height: 32, padding: '0 12px', fontSize: 12, borderRadius: 20 }}
                    >
                      2. Efikasi Diri (8)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveConstructFilter('INT')}
                      className={`btn ${activeConstructFilter === 'INT' ? 'primary' : ''}`}
                      style={{ height: 32, padding: '0 12px', fontSize: 12, borderRadius: 20 }}
                    >
                      3. Intensi (6)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveConstructFilter('HS')}
                      className={`btn ${activeConstructFilter === 'HS' ? 'primary' : ''}`}
                      style={{ height: 32, padding: '0 12px', fontSize: 12, borderRadius: 20 }}
                    >
                      4. Bantuan (8)
                    </button>
                  </div>

                  {/* Daftar Butir Pertanyaan Dikelompokkan per Konstruk */}
                  <div style={{ display: 'grid', gap: 24 }}>
                    {questionnaireSeed.constructs
                      .filter((c) => activeConstructFilter === 'ALL' || c.code === activeConstructFilter)
                      .map((construct) => {
                        const constructCode = construct.code as ConstructCode;
                        const subscaleScore =
                          constructCode === 'PT'
                            ? questionnaireScores.pt
                            : constructCode === 'SE'
                            ? questionnaireScores.se
                            : constructCode === 'INT'
                            ? questionnaireScores.int
                            : questionnaireScores.hs;

                        return (
                          <div key={construct.code} style={{ display: 'grid', gap: 12 }}>
                            {/* Section Header Card Sesuai Instrumen Resmi 30 Butir */}
                            <div className={`mockup-section-card construct-${construct.code}`}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                                <div className="mockup-section-title">
                                  Bagian {construct.code === 'PT' ? 'A' : construct.code === 'SE' ? 'B' : construct.code === 'INT' ? 'C' : 'D'}. {construct.name} ({construct.code}1–{construct.code}{construct.items.length})
                                </div>
                                <span
                                  className={`pill ${
                                    construct.code === 'PT'
                                      ? 'sky'
                                      : construct.code === 'SE'
                                      ? 'mint'
                                      : construct.code === 'INT'
                                      ? 'lilac'
                                      : 'peach'
                                  }`}
                                  style={{ height: 24, fontSize: 11 }}
                                >
                                  Skor: {subscaleScore} / {construct.range[1]}
                                </span>
                              </div>
                              <p className="mockup-section-desc">
                                <strong>Petunjuk responden:</strong>{' '}
                                {(construct as { promptLead?: string }).promptLead ||
                                  'Pilih satu angka dari 1 sampai 5 yang paling menggambarkan kondisi kamu.'}
                              </p>
                            </div>

                            {/* Daftar Butir Pertanyaan (Card Per Butir dengan 5 Skala Taktil) */}
                            {construct.items.map((item) => {
                              const selectedVal = answers[item.code] || 0;
                              const leftAnchor =
                                construct.code === 'SE'
                                  ? '1 · Sangat Tidak Yakin'
                                  : construct.code === 'HS'
                                  ? '1 · Sangat Tidak Mungkin'
                                  : '1 · Sangat Tidak Setuju';
                              const rightAnchor =
                                construct.code === 'SE'
                                  ? '5 · Sangat Yakin'
                                  : construct.code === 'HS'
                                  ? '5 · Sangat Mungkin'
                                  : '5 · Sangat Setuju';

                              return (
                                <div key={item.code} className="mockup-question-card">
                                  <div className="mockup-question-header">
                                    <span className="mockup-item-code">{item.code}</span>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                      <div
                                        style={{
                                          fontSize: 11,
                                          fontWeight: 700,
                                          color: 'var(--muted)',
                                          marginBottom: 3,
                                          textTransform: 'uppercase',
                                          letterSpacing: '0.03em',
                                        }}
                                      >
                                        {item.dimension}
                                      </div>
                                      <p className="mockup-item-text">{item.text}</p>
                                    </div>
                                  </div>

                                  <div className="likert-circles-container">
                                    <div className="likert-circles-row">
                                      {[1, 2, 3, 4, 5].map((val) => {
                                        const isSelected = selectedVal === val;

                                        return (
                                          <button
                                            key={val}
                                            type="button"
                                            className={`likert-circle-btn ${isSelected ? 'active' : ''}`}
                                            onClick={() =>
                                              setAnswers((prev) => ({
                                                ...prev,
                                                [item.code]: val,
                                              }))
                                            }
                                            title={`${val} - ${(construct.scaleLabels as Record<string, string>)[String(val)]}`}
                                            aria-label={`${item.code} skala ${val}`}
                                          >
                                            {val}
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <div className="likert-anchors-row">
                                      <span>{leftAnchor}</span>
                                      <span>{rightAnchor}</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                  </div>

                  {/* Summary & Tombol Simpan Kuesioner */}
                  <div
                    style={{
                      marginTop: 24,
                      paddingTop: 18,
                      borderTop: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 14,
                    }}
                  >
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                      <div>
                        Status Pengisian: <strong style={{ color: 'var(--text)' }}>{questionnaireScores.answeredCount} dari 30 Butir Terjawab</strong>
                      </div>
                      <div style={{ fontSize: 11.5, marginTop: 2 }}>
                        *Jawaban disimpan di penyimpanan lokal peramban Anda (siap dihubungkan ke Supabase).
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn primary"
                      style={{ height: 46, padding: '0 24px', fontSize: 15 }}
                    >
                      <Check size={18} />
                      <span>
                        {currentUser.groupAllocation === 'CONTROL'
                          ? 'Simpan Kuesioner & Lanjut ke Chatbot AI'
                          : 'Simpan Kuesioner & Lanjut ke Video Edukasi'}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
            </div>
          )}

          {/* ===============================================================
              2. HALAMAN VIDEO EDUKASI (28 Episode Lengkap — Terkunci untuk Kelompok Kontrol)
             =============================================================== */}
          {activeTab === 'VIDEO' && (
            currentUser.groupAllocation === 'CONTROL' ? (
              <div>
                <div className="title-row">
                  <div>
                    <h1>Video Edukasi</h1>
                    <p className="sub">
                      Materi rangkaian 28 video edukasi kesehatan reproduksi & skrining mandiri OraQuick®.
                    </p>
                  </div>
                </div>

                <div
                  className="panel"
                  style={{
                    padding: '40px 24px',
                    textAlign: 'center',
                    maxWidth: 680,
                    margin: '20px auto',
                  }}
                >
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 16,
                      background: '#fef08a',
                      border: '2px solid #0f172a',
                      boxShadow: '3px 3px 0px #0f172a',
                      display: 'grid',
                      placeItems: 'center',
                      margin: '0 auto 16px',
                      color: '#0f172a',
                    }}
                  >
                    <Lock size={30} />
                  </div>

                  <span
                    className="pill slate"
                    style={{
                      display: 'inline-flex',
                      margin: '0 auto 12px',
                      padding: '4px 12px',
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    Fitur Khusus Kelompok Intervensi (X = 1)
                  </span>

                  <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', margin: '0 0 10px' }}>
                    Video Edukasi Tidak Tersedia untuk Kelompok Kontrol
                  </h2>

                  <p
                    style={{
                      fontSize: 14,
                      color: 'var(--muted)',
                      lineHeight: 1.6,
                      margin: '0 auto 24px',
                      maxWidth: 540,
                    }}
                  >
                    Sesuai pembagian kelompok pada penelitian ini, peserta Kelompok Kontrol (X = 0) tidak mendapatkan materi Video Edukasi, namun dapat berkonsultasi dan bertanya langsung melalui fitur <strong>Konsultasi Chatbot AI</strong>.
                  </p>

                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => setActiveTab('CHATBOT')}
                    >
                      <IconConsult size={16} active />
                      <span>Buka Konsultasi Chatbot AI</span>
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setActiveTab('KUESIONER')}
                    >
                      <IconSurvey size={15} />
                      <span>Kembali ke Kuesioner</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
            <div>
              <div className="title-row">
                <div>
                  <h1>Video Edukasi</h1>
                  <p className="sub">
                    Rangkaian 28 video pendek edukasi kesehatan reproduksi, prosedur
                    skrining mandiri OraQuick®, interpretasi hasil, serta layanan
                    rujukan ramah remaja PKPR.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="pill teal" style={{ height: 34, padding: '0 12px', fontWeight: 700 }}>
                    {watchedVideosCount} / {educationalVideos.length} Ditonton
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('CHATBOT')}
                    className="btn primary"
                  >
                    <span>Lanjut ke Chatbot</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              {/* Progress Bar Menonton Video */}
              <div className="panel" style={{ padding: '14px 18px', marginBottom: 18 }}>
                <div className="progress-meta-row" style={{ marginBottom: 6 }}>
                  <span>
                    Kemajuan Menonton Materi: <strong>{watchedVideosCount}</strong> dari{' '}
                    <strong>{educationalVideos.length} Episode</strong>
                  </span>
                  <span className="pct">
                    {Math.round((watchedVideosCount / educationalVideos.length) * 100)}%
                  </span>
                </div>
                <div className="slim-progress-track" style={{ marginBottom: 0 }}>
                  <div
                    className="slim-progress-fill"
                    style={{
                      width: `${Math.round((watchedVideosCount / educationalVideos.length) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Filter Bagian / Bab Video */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  overflowX: 'auto',
                  paddingBottom: 10,
                  marginBottom: 12,
                }}
              >
                {(
                  [
                    { code: 'ALL', label: 'Semua Episode (28)' },
                    { code: 'BAGIAN_1', label: 'Bagian 1 · Dasar & Privasi (1–7)' },
                    { code: 'BAGIAN_2', label: 'Bagian 2 · Pencegahan & Kit (8–14)' },
                    { code: 'BAGIAN_3', label: 'Bagian 3 · Tutorial Praktis (15–21)' },
                    { code: 'BAGIAN_4', label: 'Bagian 4 · Hasil & PKPR (22–28)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.code}
                    type="button"
                    onClick={() => setVideoFilterGroup(tab.code)}
                    className={`btn ${videoFilterGroup === tab.code ? 'primary' : ''}`}
                    style={{
                      height: 34,
                      padding: '0 14px',
                      fontSize: 12.5,
                      borderRadius: 999,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Layout Utama: Player Video (Kiri/Atas) + Daftar Playlist Episode (Kanan/Bawah) */}
              <div className="video-learning-layout">
                {/* Kolom Pemutar Video */}
                <div className="panel" style={{ padding: 16 }}>
                  <div className="video-player-stage">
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

                  {/* Informasi & Navigasi Episode Aktif */}
                  <div style={{ marginTop: 14 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginBottom: 8,
                      }}
                    >
                      <span className="pill teal">{activeVideo.category}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: 'var(--muted)',
                            fontFamily: 'var(--font-code)',
                          }}
                        >
                          Durasi {activeVideo.duration}
                        </span>
                        {completedVideosMap[activeVideo.id] && (
                          <span className="pill pos" style={{ height: 22, fontSize: 11 }}>
                            <Check size={12} />
                            <span>Selesai</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <h2
                      style={{
                        fontSize: 16.5,
                        fontWeight: 800,
                        margin: '0 0 6px',
                        color: 'var(--text)',
                        lineHeight: 1.35,
                      }}
                    >
                      {activeVideo.title}
                    </h2>
                    <p
                      style={{
                        fontSize: 13.5,
                        color: 'var(--muted)',
                        margin: '0 0 14px',
                        lineHeight: 1.55,
                      }}
                    >
                      {activeVideo.description}
                    </p>

                    {/* Kontrol Sebelumnya / Tandai Selesai / Berikutnya */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                        paddingTop: 12,
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <button
                        type="button"
                        className="btn"
                        disabled={selectedVideoIndex === 0}
                        onClick={() => setSelectedVideoIndex((i) => Math.max(0, i - 1))}
                        style={{ height: 36, padding: '0 12px', fontSize: 12.5 }}
                      >
                        <ChevronLeft size={15} />
                        <span>Sebelumnya</span>
                      </button>

                      <button
                        type="button"
                        className={`btn ${completedVideosMap[activeVideo.id] ? 'pos' : ''}`}
                        onClick={() => handleMarkVideoCompleted(activeVideo.id)}
                        style={{ height: 36, padding: '0 12px', fontSize: 12.5 }}
                      >
                        <Check size={14} />
                        <span>
                          {completedVideosMap[activeVideo.id] ? 'Sudah Ditonton' : 'Tandai Selesai'}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="btn primary"
                        disabled={selectedVideoIndex >= educationalVideos.length - 1}
                        onClick={() =>
                          setSelectedVideoIndex((i) =>
                            Math.min(educationalVideos.length - 1, i + 1)
                          )
                        }
                        style={{ height: 36, padding: '0 12px', fontSize: 12.5 }}
                      >
                        <span>Berikutnya</span>
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Kolom Daftar Putar (Playlist 28 Episode) */}
                <div className="panel" style={{ padding: 18 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: 14,
                      paddingBottom: 12,
                      borderBottom: '1px solid var(--border)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: 15.5, fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                        Daftar Materi Video
                      </h3>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                        Klik episode di bawah untuk memutar video secara langsung
                      </div>
                    </div>

                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--muted)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={autoPlayNextVideo}
                        onChange={(e) => setAutoPlayNextVideo(e.target.checked)}
                        style={{ accentColor: 'var(--accent)' }}
                      />
                      <span>Putar Otomatis Lanjut</span>
                    </label>
                  </div>

                  <div className="video-playlist-scroll">
                    {educationalVideos
                      .filter(
                        (v) =>
                          videoFilterGroup === 'ALL' || v.chapterGroup === videoFilterGroup
                      )
                      .map((video) => {
                        const realIdx = video.episode - 1;
                        const isPlaying = realIdx === selectedVideoIndex;
                        const isWatched = Boolean(completedVideosMap[video.id]);

                        return (
                          <button
                            key={video.id}
                            type="button"
                            onClick={() => setSelectedVideoIndex(realIdx)}
                            className={`video-episode-item ${isPlaying ? 'active' : ''}`}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: 10,
                                  background: isPlaying
                                    ? '#f59e0b'
                                    : isWatched
                                    ? '#86efac'
                                    : 'var(--raised)',
                                  color: isPlaying || isWatched
                                    ? '#0f172a'
                                    : 'var(--text)',
                                  border: '1.5px solid #0f172a',
                                  boxShadow: '1.5px 1.5px 0px #0f172a',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontWeight: 800,
                                  fontSize: 12.5,
                                  flexShrink: 0,
                                }}
                              >
                                {isPlaying ? (
                                  <Play size={14} style={{ marginLeft: 1 }} />
                                ) : isWatched ? (
                                  <Check size={15} />
                                ) : (
                                  video.episode
                                )}
                              </div>

                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div
                                  style={{
                                    fontSize: 13.5,
                                    fontWeight: isPlaying ? 800 : 700,
                                    color: isPlaying ? 'var(--accent)' : 'var(--text)',
                                    marginBottom: 2,
                                    lineHeight: 1.35,
                                  }}
                                >
                                  {video.title}
                                </div>
                                <div
                                  style={{
                                    fontSize: 12,
                                    color: 'var(--muted)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {video.description}
                                </div>
                              </div>
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'flex-end',
                                gap: 4,
                                flexShrink: 0,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  color: isPlaying ? 'var(--accent)' : 'var(--muted)',
                                  fontFamily: 'var(--font-code)',
                                }}
                              >
                                {video.duration}
                              </span>
                              {isPlaying ? (
                                <span
                                  className="pill teal"
                                  style={{ height: 18, fontSize: 10, padding: '0 6px' }}
                                >
                                  Diputar
                                </span>
                              ) : isWatched ? (
                                <span
                                  className="pill pos"
                                  style={{ height: 18, fontSize: 10, padding: '0 6px' }}
                                >
                                  Selesai
                                </span>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>

              {/* Navigasi Lanjut ke Chatbot */}
              <div
                style={{
                  marginTop: 24,
                  padding: '20px 24px',
                  borderRadius: 'var(--radius-card)',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                    Sudah selesai menonton materi video?
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                    Jika Anda memiliki pertanyaan mengenai materi di atas, tanyakan
                    langsung pada Chatbot AI kami.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('CHATBOT')}
                  className="btn primary"
                  style={{ height: 42, padding: '0 20px' }}
                >
                  <IconConsult size={16} active />
                  <span>Buka Ruang Konsultasi</span>
                </button>
              </div>
            </div>
            )
          )}

          {/* ===============================================================
              3. HALAMAN CHATBOT (Terbuka untuk Kelompok Intervensi & Kelompok Kontrol)
             =============================================================== */}
          {activeTab === 'CHATBOT' && (
            <div>
              <div className="title-row">
                <div>
                  <h1>Chatbot Edukasi</h1>
                  <p className="sub">
                    Tanyakan apa pun seputar kesehatan, mitos vs fakta, tata cara
                    skrining mandiri, maupun hak privasi Anda. Asisten AI siap
                    membantu secara aman dan rahasia.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setActiveTab('MODUL')}
                    className="btn primary"
                  >
                    <span>Lanjut ke Modul</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              {/* Chat Container */}
              <div className="panel chat-panel-shell">
                {/* Header Chat */}
                <div
                  style={{
                    padding: '14px 20px',
                    borderBottom: '2px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--surface)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 11,
                        background: '#a7f3d0',
                        color: '#0f172a',
                        border: '2px solid #0f172a',
                        boxShadow: '2px 2px 0px #0f172a',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <IconCounselorAvatar size={19} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, fontFamily: 'var(--font-display)' }}>
                        Pendamping TepatTes
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: 'var(--muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: 'var(--positive)',
                          }}
                        />
                        Ruang Konsultasi Terenkripsi
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleClearChatHistory}
                    className="btn"
                    style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                    title="Bersihkan riwayat obrolan"
                  >
                    <RotateCcw size={13} />
                    <span>Hapus Layar</span>
                  </button>
                </div>

                {/* Body Messages */}
                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    background: 'var(--ground)',
                  }}
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems:
                          msg.sender === 'user' ? 'flex-end' : 'flex-start',
                        gap: 4,
                      }}
                    >
                      <div
                        className={
                          msg.sender === 'user'
                            ? 'chat-bubble-user'
                            : 'chat-bubble-ai'
                        }
                      >
                        {msg.text ? (
                          <>
                            {msg.sender === 'assistant'
                              ? renderFormattedChatText(msg.text)
                              : msg.text}
                            {msg.isStreaming && (
                              <span className="streaming-cursor" />
                            )}
                          </>
                        ) : msg.isStreaming ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              color: 'var(--muted)',
                              fontSize: 13,
                              fontStyle: 'italic',
                            }}
                          >
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                background: 'var(--accent)',
                                animation: 'pulse 1s infinite',
                              }}
                            />
                            Sedang menyiapkan jawaban...
                          </span>
                        ) : (
                          msg.text
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--faint)',
                          padding: '0 4px',
                        }}
                      >
                        {msg.time}
                      </span>
                    </div>
                  ))}

                  {/* Starter Prompt Chips (Muncul saat percakapan baru dimulai) */}
                  {messages.length <= 1 && !chatLoading && (
                    <div style={{ marginTop: 4 }}>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: 'var(--faint)',
                          marginBottom: 8,
                          paddingLeft: 2,
                        }}
                      >
                        Pertanyaan yang sering diajukan remaja:
                      </div>
                      <div className="chat-starter-strip">
                        {[
                          { q: 'Apa perbedaan HIV dan AIDS?', bg: 'var(--sky-card)' },
                          { q: 'Kenapa OraQuick mengusap gusi?', bg: 'var(--peach-card)' },
                          { q: 'Apa arti masa jendela 12 minggu?', bg: 'var(--lilac-card)' },
                          { q: 'Apakah obrolan saya di sini rahasia?', bg: 'var(--mint-card)' },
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

                  {chatLoading && !messages.some((m) => m.isStreaming) && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        color: 'var(--muted)',
                        fontSize: 13,
                        fontStyle: 'italic',
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: 'var(--accent)',
                          animation: 'pulse 1s infinite',
                        }}
                      />
                      Asisten sedang menyiapkan jawaban...
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>



                {/* Input Area */}
                <div
                  style={{
                    padding: '12px 16px',
                    background: 'var(--surface)',
                    borderTop: '1px solid var(--border)',
                  }}
                >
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
                      style={{ border: 0, padding: 0, height: 36 }}
                      placeholder="Ketik pertanyaan Anda di sini..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || chatLoading}
                      className="btn primary"
                      style={{ height: 36, padding: '0 14px' }}
                    >
                      <Send size={15} />
                      <span>Kirim</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              4. HALAMAN BELAJAR & KUIS (Modul Bacaan + Kuis Formatif 5 Soal)
             =============================================================== */}
          {activeTab === 'MODUL' && (
            <div>
              <div className="title-row">
                <div>
                  <div className="section-kicker">Edukasi HIVST Ramah Remaja</div>
                  <h1>Belajar & Cek Pemahaman</h1>
                  <p className="sub">
                    Pelajari materi ringkas berbasis pedoman WHO & Kemenkes RI, lalu uji pemahamanmu lewat kuis singkat tanpa penilaian yang menghakimi.
                  </p>
                </div>

                {/* Segmented Switch: Materi Bacaan vs Kuis Pemahaman */}
                <div className="segmented" style={{ alignSelf: 'flex-start' }}>
                  <button
                    type="button"
                    aria-pressed={learningMode === 'BACAAN'}
                    onClick={() => setLearningMode('BACAAN')}
                  >
                    Materi Bacaan (4)
                  </button>
                  <button
                    type="button"
                    aria-pressed={learningMode === 'KUIS'}
                    onClick={() => setLearningMode('KUIS')}
                  >
                    Kuis Singkat (5 Soal)
                  </button>
                </div>
              </div>

              {learningMode === 'BACAAN' ? (
                <>
                  {/* Filter Kategori Modul */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      overflowX: 'auto',
                      paddingBottom: 14,
                      marginBottom: 8,
                    }}
                  >
                    {[
                      { id: 'ALL', label: 'Semua Materi' },
                      { id: 'Kesehatan Dasar', label: 'Dasar & Pencegahan' },
                      { id: 'Panduan Praktis', label: 'Kit OraQuick®' },
                      { id: 'Interpretasi Hasil', label: 'Garis Hasil & Masa Jendela' },
                      { id: 'Privasi & Rujukan', label: 'Privasi & PKPR' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setModuleCategoryFilter(cat.id)}
                        className={`sim-day-pill ${
                          moduleCategoryFilter === cat.id ? 'active' : ''
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Grid Kartu Modul */}
                  <div className="sheet-grid">
                    {modulesData
                      .filter(
                        (m) =>
                          moduleCategoryFilter === 'ALL' ||
                          m.category === moduleCategoryFilter
                      )
                      .map((module) => {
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
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 8,
                                    marginBottom: 12,
                                  }}
                                >
                                  <span className={`pill ${modPillClass}`}>{module.code}</span>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: 12,
                                        color: 'var(--muted)',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {module.readTime}
                                    </span>
                                    {isDone && (
                                      <span
                                        className="pill pos"
                                        style={{
                                          height: 22,
                                          fontSize: 11,
                                          padding: '0 8px',
                                        }}
                                      >
                                        <Check size={11} />
                                        <span>Selesai</span>
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <h3
                                  style={{
                                    fontSize: 18,
                                    fontWeight: 800,
                                    color: 'var(--text)',
                                    margin: '0 0 8px',
                                    letterSpacing: '-0.02em',
                                  }}
                                >
                                  {module.title}
                                </h3>

                                <p
                                  style={{
                                    fontSize: 14,
                                    color: 'var(--muted)',
                                    margin: 0,
                                    lineHeight: 1.58,
                                  }}
                                >
                                  {module.summary}
                                </p>
                              </div>

                              <div
                                style={{
                                  paddingTop: 14,
                                  borderTop: '1.5px solid var(--rule)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <span className="pill teal">{module.category}</span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedModule(module)}
                                  className="btn primary"
                                  style={{ height: 36, fontSize: 13 }}
                                >
                                  <BookOpen size={14} />
                                  <span>Baca Materi</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Callout Ajak Coba Kuis Formatif */}
                  <div
                    className="panel tint-teal"
                    style={{
                      marginTop: 22,
                      padding: '20px 24px',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 14,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 3 }}>
                        Ingin cek pemahamanmu dengan santai?
                      </div>
                      <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                        Ada 5 pertanyaan singkat seputar cara baca garis C/T, masa jendela 12 minggu, dan hak privasi remaja.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => setLearningMode('KUIS')}
                    >
                      <span>Mulai Kuis Singkat</span>
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </>
              ) : (
                /* MODE KUIS FORMATIF 5 SOAL NON-MENGHAKIMI */
                <div className="quiz-shell">
                  {!quizCompleted ? (
                    (() => {
                      const activeQ =
                        formativeQuizQuestions[quizIndex] || formativeQuizQuestions[0];
                      const chosenLetter = quizSelections[activeQ.id];
                      const chosenOption = activeQ.options.find(
                        (o) => o.letter === chosenLetter
                      );
                      const isAnswered = Boolean(chosenLetter);
                      const isCorrectChoice = Boolean(chosenOption?.isCorrect);
                      const progressPct = Math.round(
                        ((quizIndex + 1) / formativeQuizQuestions.length) * 100
                      );

                      return (
                        <div className="panel">
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              marginBottom: 10,
                              flexWrap: 'wrap',
                            }}
                          >
                            <button
                              type="button"
                              className="btn"
                              disabled={quizIndex === 0}
                              onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                              style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
                            >
                              <ChevronLeft size={14} />
                              <span>Soal Sebelumnya</span>
                            </button>

                            <span style={{ fontSize: 13, fontWeight: 800 }}>
                              Pertanyaan {quizIndex + 1} dari {formativeQuizQuestions.length} ·{' '}
                              <span style={{ color: 'var(--accent-text)', fontFamily: 'var(--font-code)' }}>
                                {progressPct}%
                              </span>
                            </span>

                            <button
                              type="button"
                              className="btn"
                              onClick={() => setLearningMode('BACAAN')}
                              style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
                            >
                              <span>Ke Materi</span>
                            </button>
                          </div>

                          <div className="slim-progress-track" style={{ marginBottom: 20 }}>
                            <div
                              className="slim-progress-fill"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>

                          <h2
                            style={{
                              fontSize: 19,
                              fontWeight: 800,
                              lineHeight: 1.42,
                              margin: '0 0 18px',
                              letterSpacing: '-0.02em',
                            }}
                          >
                            {activeQ.question}
                          </h2>

                          <div style={{ display: 'grid', gap: 11 }}>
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
                                  <span
                                    style={{
                                      fontSize: 14.5,
                                      fontWeight: 700,
                                      lineHeight: 1.5,
                                      paddingTop: 2,
                                    }}
                                  >
                                    {opt.text}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {isAnswered && (
                            <div
                              className={`quiz-feedback-box ${
                                isCorrectChoice ? 'is-correct' : 'is-gentle'
                              }`}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  marginBottom: 6,
                                }}
                              >
                                <span
                                  className={`pill ${isCorrectChoice ? 'pos' : 'warn'}`}
                                >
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

                              <p
                                style={{
                                  margin: '0 0 14px',
                                  fontSize: 14,
                                  lineHeight: 1.6,
                                  color: 'var(--text)',
                                }}
                              >
                                {activeQ.explanation}
                              </p>

                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 10,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <button
                                  type="button"
                                  className="btn"
                                  onClick={() => {
                                    const related = modulesData.find(
                                      (m) => m.id === activeQ.relatedModuleId
                                    );
                                    if (related) setSelectedModule(related);
                                  }}
                                  style={{ height: 36, fontSize: 12.5 }}
                                >
                                  <BookOpen size={14} />
                                  <span>Baca Materinya</span>
                                </button>

                                {quizIndex < formativeQuizQuestions.length - 1 ? (
                                  <button
                                    type="button"
                                    className="btn primary"
                                    onClick={() => setQuizIndex((i) => i + 1)}
                                    style={{ height: 38 }}
                                  >
                                    <span>Lanjut Soal Berikutnya</span>
                                    <ChevronRight size={15} />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn primary"
                                    onClick={() => setQuizCompleted(true)}
                                    style={{ height: 38 }}
                                  >
                                    <span>Lihat Ringkasan Pemahaman</span>
                                    <ChevronRight size={15} />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="panel">
                      <div style={{ textAlign: 'center', padding: '10px 0 18px' }}>
                        <span className="eyebrow-label" style={{ marginBottom: 10 }}>
                          Ringkasan Cek Pemahaman
                        </span>
                        <h2 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 8px' }}>
                          Skor Pemahaman: {quizScoreCount} dari {formativeQuizQuestions.length}
                        </h2>
                        <p
                          style={{
                            fontSize: 14.5,
                            color: 'var(--muted)',
                            maxWidth: 520,
                            margin: '0 auto',
                          }}
                        >
                          {quizScoreCount >= 4
                            ? 'Mantap! Kamu sudah memahami prinsip dasar skrining mandiri OraQuick® dan langkah aman setelah membaca hasil.'
                            : 'Terima kasih sudah mencoba! Tidak masalah jika belum hafal semuanya—kamu bisa mengulang kuis atau membuka modul kapan saja dengan tenang.'}
                        </p>
                      </div>

                      <div
                        className="panel tint-amber"
                        style={{ padding: '18px 20px', marginBottom: 20, boxShadow: 'none' }}
                      >
                        <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>
                          Tiga Hal yang Wajib Selalu Diingat:
                        </div>
                        <ul
                          style={{
                            margin: 0,
                            paddingLeft: 18,
                            display: 'grid',
                            gap: 6,
                            fontSize: 13.5,
                            lineHeight: 1.55,
                          }}
                        >
                          <li>
                            <strong>2 Garis (C &amp; T, walau T samar) = Reaktif:</strong> Tarik napas, ini belum diagnosis akhir. Segera lanjutkan tes konfirmasi di Puskesmas/PKPR atau rumah sakit.
                          </li>
                          <li>
                            <strong>Tanpa Garis C = Invalid:</strong> Jangan disimpulkan negatif; skrining tidak sah dan harus diulang dengan kit baru (baca hasil hanya di menit ke-20 s/d 40).
                          </li>
                          <li>
                            <strong>Masa Jendela 12 Minggu:</strong> Hasil 1 garis C (Nonreaktif) belum menyingkirkan paparan yang baru terjadi dalam 12 minggu terakhir.
                          </li>
                        </ul>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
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
                          className="btn"
                          onClick={() => setLearningMode('BACAAN')}
                        >
                          <BookOpen size={14} />
                          <span>Kembali ke Materi</span>
                        </button>
                        <button
                          type="button"
                          className="btn primary"
                          onClick={() => setActiveTab('BANTUAN')}
                        >
                          <HeartHandshake size={15} />
                          <span>Lihat Panduan Pasca-Tes &amp; Bantuan</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODAL PEMBACA MODUL LENGKAP */}
              {selectedModule && (
                <div
                  className="module-modal-overlay"
                  onClick={() => setSelectedModule(null)}
                >
                  <div
                    className="module-modal-content"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      style={{
                        padding: '18px 24px',
                        borderBottom: '1.5px solid var(--line-soft)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        background: 'var(--raised)',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 5,
                          }}
                        >
                          <span className="pill cobalt">{selectedModule.code}</span>
                          <span className="pill teal">{selectedModule.readTime}</span>
                        </div>
                        <h2
                          style={{
                            fontSize: 18,
                            fontWeight: 800,
                            margin: 0,
                            color: 'var(--text)',
                          }}
                        >
                          {selectedModule.title}
                        </h2>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setIsStealthMode(true)}
                          className="disguise-pill-btn"
                        >
                          <IconStealth size={13} />
                          <span>Sembunyikan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedModule(null)}
                          className="circle-icon-btn"
                          aria-label="Tutup bacaan"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '24px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 20,
                      }}
                    >
                      {selectedModule.sections.map((sec, i) => (
                        <div key={i}>
                          <h4
                            style={{
                              fontSize: 15.5,
                              fontWeight: 800,
                              color: 'var(--accent-text)',
                              margin: '0 0 8px',
                            }}
                          >
                            {sec.heading}
                          </h4>
                          <p
                            style={{
                              fontSize: 14.5,
                              color: 'var(--text)',
                              margin: 0,
                              lineHeight: 1.68,
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {sec.body}
                          </p>
                        </div>
                      ))}

                      <div
                        className="panel tint-amber"
                        style={{ padding: '16px 18px', boxShadow: 'none' }}
                      >
                        <div
                          style={{
                            fontSize: 13.5,
                            fontWeight: 800,
                            marginBottom: 8,
                          }}
                        >
                          Poin Kunci yang Perlu Diingat:
                        </div>
                        <ul
                          style={{
                            margin: 0,
                            paddingLeft: 18,
                            fontSize: 13.5,
                            fontWeight: 600,
                            lineHeight: 1.6,
                          }}
                        >
                          {selectedModule.keyTakeaways.map((point, pIdx) => (
                            <li key={pIdx}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '14px 24px',
                        borderTop: '1.5px solid var(--line-soft)',
                        background: 'var(--raised)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextState = !completedModules[selectedModule.id];
                          setCompletedModules((prev) => ({
                            ...prev,
                            [selectedModule.id]: nextState,
                          }));
                          void fetch('/api/state', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'COMPLETE_MODULE',
                              token: currentUser.token,
                              groupAllocation: currentUser.groupAllocation,
                              moduleId: selectedModule.id,
                              completed: nextState,
                            }),
                          }).catch(() => {});
                          showToast(
                            !nextState
                              ? 'Status modul diubah menjadi belum selesai.'
                              : 'Selamat! Kamu telah menyelesaikan modul ini.'
                          );
                        }}
                        className={`btn ${
                          completedModules[selectedModule.id] ? 'pos' : 'cobalt'
                        }`}
                      >
                        <Check size={15} />
                        <span>
                          {completedModules[selectedModule.id]
                            ? 'Telah Selesai Dibaca'
                            : 'Tandai Selesai Dibaca'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedModule(null)}
                        className="btn primary"
                      >
                        Selesai &amp; Tutup
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===============================================================
              5. HALAMAN BANTUAN & RUJUKAN PASCA-TES (PEP <=72 Jam & Triase Hasil)
             =============================================================== */}
          {activeTab === 'BANTUAN' && (
            <div>
              <div className="title-row">
                <div>
                  <div className="section-kicker">Setelah Membaca Hasil &amp; Situasi Mendesak</div>
                  <h1>Bantuan &amp; Langkah Lanjut yang Tenang</h1>
                  <p className="sub">
                    Panduan jelas tanpa menghakimi setelah membaca garis alat tes mandiri, informasi darurat pasca-paparan, serta rujukan ramah remaja PKPR.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => setActiveTab('CHATBOT')}
                >
                  <IconConsult size={16} active />
                  <span>Tanya Pendamping AI</span>
                </button>
              </div>

              <div className="support-hero-grid">
                <div className="panel tint-amber" style={{ justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 12,
                      }}
                    >
                      <span className="pill warn">Penting &amp; Peka Waktu</span>
                      <span
                        className="triage-badge-num"
                        style={{ background: '#ffe28a', color: '#182235' }}
                      >
                        &le; 72 JAM
                      </span>
                    </div>
                    <h2 style={{ fontSize: 19, fontWeight: 800, margin: '0 0 8px' }}>
                      Baru mengalami paparan berisiko dalam 72 jam terakhir?
                    </h2>
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text)' }}>
                      Jangan menunggu masa jendela 12 minggu atau hanya mengandalkan self-test. Segera datangi IGD Rumah Sakit atau Puskesmas rujukan HIV untuk menanyakan <strong>PEP (Post-Exposure Prophylaxis)</strong> — paling efektif diberikan sesegera mungkin (ideal &lt; 24 jam, maksimal 72 jam setelah paparan).
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href="https://kemkes.go.id"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn amber"
                      style={{ textDecoration: 'none' }}
                    >
                      <span>Info Layanan Kemenkes</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>

                <div className="panel tint-rose" style={{ justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 12,
                      }}
                    >
                      <span className="pill rose">Jika Muncul 2 Garis (C &amp; T)</span>
                      <span
                        className="triage-badge-num"
                        style={{ background: '#ffd4da', color: '#6e1825' }}
                      >
                        REAKTIF
                      </span>
                    </div>
                    <h2 style={{ fontSize: 19, fontWeight: 800, margin: '0 0 8px' }}>
                      Tarik napas dulu. Hasil ini belum merupakan diagnosis akhir.
                    </h2>
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text)' }}>
                      Skrining mandiri bersifat triase awal. Hasil Reaktif (termasuk jika garis T tipis/samar) harus dikonfirmasi lewat pemeriksaan laboratorium resmi di <strong>Puskesmas (layanan PKPR), klinik, atau rumah sakit</strong>. Bila terbukti positif, terapi ARV sedini mungkin menjaga tubuh tetap sehat.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleCopyCompanionMessage}
                      className="btn primary"
                    >
                      {companionScriptCopied ? <Check size={15} /> : <Copy size={15} />}
                      <span>
                        {companionScriptCopied
                          ? 'Pesan Tersalin!'
                          : 'Salin Pesan Minta Ditemani'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="result-triage-grid">
                <div className="panel tint-mint" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span className="pill mint">1 Garis di C</span>
                    <strong style={{ fontSize: 12, fontFamily: 'var(--font-code)', color: 'var(--muted)' }}>
                      T Kosong
                    </strong>
                  </div>
                  <h3 style={{ fontSize: 16.5, fontWeight: 800, margin: '0 0 6px' }}>
                    Nonreaktif (Negatif)
                  </h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text)', lineHeight: 1.55 }}>
                    Antibodi tidak terdeteksi saat ini. Bila ada risiko dalam <strong>12 minggu terakhir</strong> (masa jendela), jadwalkan tes ulang setelah genap 12 minggu dan pertahankan langkah pencegahan.
                  </p>
                </div>

                <div className="panel tint-coral" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span className="pill rose">2 Garis (C &amp; T)</span>
                    <strong style={{ fontSize: 12, fontFamily: 'var(--font-code)', color: 'var(--muted)' }}>
                      Walau T Samar
                    </strong>
                  </div>
                  <h3 style={{ fontSize: 16.5, fontWeight: 800, margin: '0 0 6px' }}>
                    Reaktif (Perlu Konfirmasi)
                  </h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text)', lineHeight: 1.55 }}>
                    Jangan mengulang self-test berkali-kali sendirian. Kunjungi layanan ramah remaja PKPR Puskesmas atau klinik untuk tes konfirmasi berstandar nasional secara rahasia.
                  </p>
                </div>

                <div className="panel tint-lemon" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span className="pill lemon">Garis C Kosong</span>
                    <strong style={{ fontSize: 12, fontFamily: 'var(--font-code)', color: 'var(--muted)' }}>
                      Tidak Sah
                    </strong>
                  </div>
                  <h3 style={{ fontSize: 16.5, fontWeight: 800, margin: '0 0 6px' }}>
                    Invalid (Ulangi Kit Baru)
                  </h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text)', lineHeight: 1.55 }}>
                    Jika tidak muncul garis di C (baik ada maupun tidak ada garis di T), alat tidak bekerja semestinya. Hasil tidak bisa dipakai—ulangi dengan kit baru atau cek langsung di Puskesmas.
                  </p>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <span className="eyebrow-label" style={{ marginBottom: 5 }}>
                      Jalur Dukungan Terpercaya
                    </span>
                    <h2>Ke Mana Kamu Bisa Mencari Pendampingan?</h2>
                  </div>
                </div>

                <div className="sheet-grid">
                  <div className="col-4">
                    <div
                      className="panel tint-teal"
                      style={{ padding: '18px', height: '100%', boxShadow: 'none' }}
                    >
                      <h3 style={{ fontSize: 15.5, fontWeight: 800, margin: '0 0 6px' }}>
                        1. Puskesmas / Layanan PKPR
                      </h3>
                      <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: 0, lineHeight: 1.55 }}>
                        <strong>Pelayanan Kesehatan Peduli Remaja (PKPR)</strong> tersedia di Puskesmas dengan konselor terlatih yang menjaga kerahasiaan, ramah remaja, dan terjangkau/gratis.
                      </p>
                    </div>
                  </div>

                  <div className="col-4">
                    <div
                      className="panel tint-cobalt"
                      style={{ padding: '18px', height: '100%', boxShadow: 'none' }}
                    >
                      <h3 style={{ fontSize: 15.5, fontWeight: 800, margin: '0 0 6px' }}>
                        2. Klinik VCT / Rumah Sakit
                      </h3>
                      <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: 0, lineHeight: 1.55 }}>
                        Menyediakan layanan konseling &amp; tes HIV sukarela (KTS/VCT), pemeriksaan konfirmasi resmi, layanan PEP darurat (&le; 72 jam), serta terapi ARV.
                      </p>
                    </div>
                  </div>

                  <div className="col-4">
                    <div
                      className="panel tint-emerald"
                      style={{
                        padding: '18px',
                        height: '100%',
                        boxShadow: 'none',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <h3 style={{ fontSize: 15.5, fontWeight: 800, margin: '0 0 6px' }}>
                          3. Orang Dewasa / Sahabat Tepercaya
                        </h3>
                        <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: 0, lineHeight: 1.55 }}>
                          Pergi ke fasilitas kesehatan sering terasa lebih ringan jika ditemani kakak, konselor sekolah, atau teman dekat yang kamu percaya tanpa perlu membuka detail yang belum siap kamu ceritakan.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCompanionMessage}
                        className="btn"
                        style={{ width: '100%', height: 36, fontSize: 12.5 }}
                      >
                        <Copy size={13} />
                        <span>Salin Draf Ajakan Ditemani</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 14,
                    borderTop: '1.5px solid var(--rule)',
                    fontSize: 12,
                    color: 'var(--faint)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span>
                    Sumber rujukan: Pedoman WHO HIV Testing Services · Permenkes RI Penanggulangan HIV/AIDS · Petunjuk Resmi OraQuick® HIV Self-Test.
                  </span>
                  <a
                    href="https://global.oraquick.com/taking-the-test"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--accent-text)', fontWeight: 700, textDecoration: 'none' }}
                  >
                    Leaflet Resmi OraQuick® ↗
                  </a>
                </div>
              </div>
            </div>
          )}
      </main>

      {/* FLOATING BOTTOM CAPSULE NAVIGATION (AKTIF DI DESKTOP & HP) */}
      <div className="floating-capsule-wrap">
        <nav className="floating-capsule-nav" aria-label="Navigasi utama aplikasi">
          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'KUESIONER' ? 'active' : ''}`}
            onClick={() => setActiveTab('KUESIONER')}
          >
            <IconSurvey size={18} active={activeTab === 'KUESIONER'} />
            <span>Kuesioner</span>
            {questionnaireSubmitted && <span className="capsule-nav-badge" title="Kuesioner tersimpan" />}
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'VIDEO' ? 'active' : ''}`}
            onClick={() => setActiveTab('VIDEO')}
          >
            <IconVideoPlay size={18} active={activeTab === 'VIDEO'} />
            <span>Video</span>
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'MODUL' ? 'active' : ''}`}
            onClick={() => setActiveTab('MODUL')}
          >
            <IconLibrary size={18} active={activeTab === 'MODUL'} />
            <span>Belajar</span>
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'CHATBOT' ? 'active' : ''}`}
            onClick={() => setActiveTab('CHATBOT')}
          >
            <IconConsult size={18} active={activeTab === 'CHATBOT'} />
            <span>Konsultasi</span>
          </button>

          <button
            type="button"
            className={`capsule-nav-btn ${activeTab === 'BANTUAN' ? 'active' : ''}`}
            onClick={() => setActiveTab('BANTUAN')}
          >
            <IconSupportHeart size={18} active={activeTab === 'BANTUAN'} />
            <span>Bantuan</span>
          </button>
        </nav>
      </div>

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
