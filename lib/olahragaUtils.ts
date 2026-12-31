export interface HasilSemakKP {
  sah: boolean;
  noKpBersih: string;
  tahunLahir: number | null;
  umur: number | null;
  jantina: 'L' | 'P' | null;
  kategori: string | null;
  mesej: string;
}

/**
 * Menyahkod 12 digit No. Kad Pengenalan Malaysia mengikut peraturan MSSM
 * (Umur dikira pada 1 Januari tahun kejohanan; digit terakhir ganjil = L, genap = P)
 */
export function semakNoKpMssm(noKp: string, tahunKejohanan = new Date().getFullYear()): HasilSemakKP {
  const bersih = noKp.replace(/\D/g, '');
  if (bersih.length !== 12) {
    return {
      sah: false,
      noKpBersih: bersih,
      tahunLahir: null,
      umur: null,
      jantina: null,
      kategori: null,
      mesej: 'No. KP mesti mengandungi tepat 12 digit (tanpa sengkang pun boleh).',
    };
  }

  const yy = parseInt(bersih.slice(0, 2), 10);
  const mm = parseInt(bersih.slice(2, 4), 10);
  const dd = parseInt(bersih.slice(4, 6), 10);

  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return {
      sah: false,
      noKpBersih: bersih,
      tahunLahir: null,
      umur: null,
      jantina: null,
      kategori: null,
      mesej: 'Tarikh lahir pada 6 digit pertama No. KP tidak sah.',
    };
  }

  const tahunSemasa2Digit = tahunKejohanan % 100;
  const tahunLahir = yy <= tahunSemasa2Digit + 2 ? 2000 + yy : 1900 + yy;
  const umur = tahunKejohanan - tahunLahir;

  const digitAkhir = parseInt(bersih.slice(11, 12), 10);
  const jantina: 'L' | 'P' = digitAkhir % 2 === 1 ? 'L' : 'P';

  let kumpulanUmur = 'TERBUKA';
  if (umur <= 12) kumpulanUmur = `${jantina}12`;
  else if (umur <= 15) kumpulanUmur = `${jantina}15`;
  else if (umur <= 18) kumpulanUmur = `${jantina}18`;

  return {
    sah: true,
    noKpBersih: bersih,
    tahunLahir,
    umur,
    jantina,
    kategori: kumpulanUmur,
    mesej: `Sah: ${jantina === 'L' ? 'Lelaki' : 'Perempuan'}, Umur ${umur} thn (${tahunLahir}) → Kategori ${kumpulanUmur}`,
  };
}

export interface DefinisiAcaraMssm {
  kod: string;
  nama_acara: string;
  kumpulan: 'Balapan' | 'Lari Berpagar' | 'Berganti-ganti' | 'Lompatan' | 'Balingan';
  enjin_acara: 'balapan_individu' | 'balapan_berpasukan' | 'padang_jarak' | 'padang_tinggi';
  unit: 'saat' | 'meter';
  kategori_layak: string[];
  kod_rujukan_wa: string;
  spesifikasi_mengikut_kategori: Record<string, string>;
  ringkasan_peraturan: string[];
  kod_dq_lazim: string[];
}

export const PUSTAKA_ACARA_MSSM: DefinisiAcaraMssm[] = [
  {
    kod: '100M',
    nama_acara: '100m',
    kumpulan: 'Balapan',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'],
    kod_rujukan_wa: 'WA TR 16, 17, 18',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Mula Dekam (Starting Block wajib) | Sifar Salah Mula',
    },
    ringkasan_peraturan: [
      'Wajib guna blok permulaan & mula dekam (crouch start).',
      'Sifar Salah Mula (TR 16.8): bergerak sebelum tembakan terus DQ.',
      'Penamat dikira apabila bahagian TORSO melintasi garisan penamat.',
      'Masa tangan dibundar ke atas 0.1s terdekat (cth: 11.21s → 11.3s).',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula (False Start)',
      'TR 17.3 — Keluar / Memijak Garisan Lorong',
      'TR 17.2 — Menghalang Pelari Lain',
    ],
  },
  {
    kod: '200M',
    nama_acara: '200m',
    kumpulan: 'Balapan',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'],
    kod_rujukan_wa: 'WA TR 16, 17',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Mula Berperingkat (Staggered) | Wajib kekal dalam lorong',
    },
    ringkasan_peraturan: [
      'Wajib guna blok permulaan & kekal dalam lorong masing-masing hingga penamat.',
      'Batal (DQ) jika memijak garisan sebelah dalam lorong di bahagian selekoh.',
      'Sifar Salah Mula diguna pakai sepenuhnya.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula (False Start)',
      'TR 17.3 — Memijak Garisan Dalam Selekoh',
    ],
  },
  {
    kod: '400M',
    nama_acara: '400m',
    kumpulan: 'Balapan',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 16, 17',
    spesifikasi_mengikut_kategori: {
      DEFAULT: '1 Pusingan Penuh dalam Lorong | Blok Permulaan Wajib',
    },
    ringkasan_peraturan: [
      'Larian sepenuhnya di dalam lorong masing-masing.',
      'Wajib mula dekam dan mematuhi peraturan Sifar Salah Mula.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula (False Start)',
      'TR 17.3 — Memijak Garisan Dalam Selekoh',
    ],
  },
  {
    kod: '800M',
    nama_acara: '800m',
    kumpulan: 'Balapan',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 16, 17',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Permulaan Berdiri | Masuk Lorong 1 selepas garisan breakline (100m)',
    },
    ringkasan_peraturan: [
      'Arahan permulaan: "Ke Garisan" → Tembakan (tiada arahan Sedia).',
      'Pelari hanya boleh memotong masuk ke lorong dalam selepas melepasi garisan breakline.',
    ],
    kod_dq_lazim: [
      'TR 17.3 — Memotong Masuk Sebelum Garisan Breakline',
      'TR 17.2 — Menolak / Menghalang Pelari Lain',
    ],
  },
  {
    kod: '1500M',
    nama_acara: '1500m',
    kumpulan: 'Balapan',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 16, 17',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Permulaan Berdiri Garisan Melengkung | 3.75 Pusingan',
    },
    ringkasan_peraturan: [
      'Permulaan berdiri dari garisan melengkung (tiada lorong tetap).',
      'Loceng dibunyikan apabila pendahulu memasuki pusingan terakhir (400m akhir).',
    ],
    kod_dq_lazim: [
      'TR 17.2 — Menghalang / Menolak Pelari Lain',
      'TR 17.3 — Memintas di Sebelah Dalam Kerb Trek',
    ],
  },
  {
    kod: '80MH',
    nama_acara: '80m Lari Berpagar',
    kumpulan: 'Lari Berpagar',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L12', 'P12'],
    kod_rujukan_wa: 'WA TR 22',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Tinggi: 0.762m | 8 Pagar | Mula→P1: 12.0m | Antara: 8.0m | Akhir: 12.0m',
    },
    ringkasan_peraturan: [
      'Menjatuhkan pagar secara TIDAK sengaja adalah SAH.',
      'Batal (DQ) jika menjatuhkan pagar dengan sengaja atau kaki meleret di luar sisi tepi pagar.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula',
      'TR 22.6.1 — Kaki Meleret di Luar Sisi Pagar',
      'TR 22.6.2 — Sengaja Menjatuhkan Pagar',
    ],
  },
  {
    kod: '100MH',
    nama_acara: '100m Lari Berpagar',
    kumpulan: 'Lari Berpagar',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['P18', 'P15'],
    kod_rujukan_wa: 'WA TR 22',
    spesifikasi_mengikut_kategori: {
      P18: 'Tinggi: 0.762m (MSSM) | 10 Pagar | Mula→P1: 13.0m | Antara: 8.5m | Akhir: 10.5m',
      P15: 'Tinggi: 0.762m (MSSM) | 10 Pagar | Mula→P1: 13.0m | Antara: 8.5m | Akhir: 10.5m',
    },
    ringkasan_peraturan: [
      'Menjatuhkan pagar secara TIDAK sengaja adalah SAH.',
      'Batal jika menjatuhkan pagar dengan sengaja atau melompat pagar lorong lain.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula',
      'TR 22.6.1 — Kaki Meleret di Luar Sisi Pagar',
      'TR 22.6.2 — Sengaja Menjatuhkan Pagar',
    ],
  },
  {
    kod: '110MH',
    nama_acara: '110m Lari Berpagar',
    kumpulan: 'Lari Berpagar',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'L15'],
    kod_rujukan_wa: 'WA TR 22',
    spesifikasi_mengikut_kategori: {
      L18: 'Tinggi: 0.914m | 10 Pagar | Mula→P1: 13.72m | Antara: 9.14m | Akhir: 14.02m',
      L15: 'Tinggi: 0.838m | 10 Pagar | Mula→P1: 13.72m | Antara: 9.14m | Akhir: 14.02m',
    },
    ringkasan_peraturan: [
      'Menjatuhkan pagar secara TIDAK sengaja adalah SAH.',
      'Batal jika menjatuhkan pagar dengan sengaja atau kaki meleret di luar sisi pagar.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula',
      'TR 22.6.1 — Kaki Meleret di Luar Sisi Pagar',
      'TR 22.6.2 — Sengaja Menjatuhkan Pagar',
    ],
  },
  {
    kod: '200MH',
    nama_acara: '200m Lari Berpagar',
    kumpulan: 'Lari Berpagar',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L15', 'P15'],
    kod_rujukan_wa: 'WA TR 22 / MSSM',
    spesifikasi_mengikut_kategori: {
      L15: 'Tinggi: 0.838m | 10 Pagar | Mula→P1: 16.0m | Antara: 19.0m | Akhir: 13.0m',
      P15: 'Tinggi: 0.762m | 10 Pagar | Mula→P1: 16.0m | Antara: 19.0m | Akhir: 13.0m',
    },
    ringkasan_peraturan: [
      'Acara khas kategori Bawah 15 Tahun MSSM.',
      'Menjatuhkan pagar secara tidak sengaja tidak dibatalkan.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula',
      'TR 22.6.1 — Kaki Meleret di Luar Sisi Pagar',
    ],
  },
  {
    kod: '400MH',
    nama_acara: '400m Lari Berpagar',
    kumpulan: 'Lari Berpagar',
    enjin_acara: 'balapan_individu',
    unit: 'saat',
    kategori_layak: ['L18', 'P18'],
    kod_rujukan_wa: 'WA TR 22',
    spesifikasi_mengikut_kategori: {
      L18: 'Tinggi: 0.838m | 10 Pagar | Mula→P1: 45.0m | Antara: 35.0m | Akhir: 40.0m',
      P18: 'Tinggi: 0.762m | 10 Pagar | Mula→P1: 45.0m | Antara: 35.0m | Akhir: 40.0m',
    },
    ringkasan_peraturan: [
      'Kekal di dalam lorong masing-masing sepanjang 400m.',
      'Batal jika kaki meleret di luar satah atas palang pagar.',
    ],
    kod_dq_lazim: [
      'TR 16.8 — Salah Mula',
      'TR 17.3 — Memijak Garisan Dalam Selekoh',
      'TR 22.6.1 — Kaki Meleret di Luar Sisi Pagar',
    ],
  },
  {
    kod: '4X100M',
    nama_acara: '4 x 100m',
    kumpulan: 'Berganti-ganti',
    enjin_acara: 'balapan_berpasukan',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'],
    kod_rujukan_wa: 'WA TR 24',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Zon Pertukaran Baton: 30 meter | 4 Pelari + 2 Simpanan',
    },
    ringkasan_peraturan: [
      'Sah atau batal ditentukan oleh kedudukan BATON dalam zon 30m (bukan kaki pelari).',
      'Jika baton jatuh, hanya pelari yang menjatuhkannya boleh mengutip semula.',
      'Dilarang melontar baton kepada rakan sepasukan.',
    ],
    kod_dq_lazim: [
      'TR 24.7 — Pertukaran Baton Luar Zon 30m',
      'TR 24.6 — Tidak Membawa Baton / Melontar Baton',
      'TR 24.19 — Menghalang Pasukan Lain Selepas Pertukaran',
    ],
  },
  {
    kod: '4X200M',
    nama_acara: '4 x 200m',
    kumpulan: 'Berganti-ganti',
    enjin_acara: 'balapan_berpasukan',
    unit: 'saat',
    kategori_layak: ['L12', 'P12'],
    kod_rujukan_wa: 'WA TR 24 / MSSM',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Acara Khas Bawah 12 Tahun MSSM | Zon Pertukaran 30m',
    },
    ringkasan_peraturan: [
      'Pelari 1 dan Pelari 2 kekal dalam lorong; Pelari 3 masuk lorong dalam selepas breakline.',
      'Pertukaran baton wajib lengkap di dalam zon 30m.',
    ],
    kod_dq_lazim: [
      'TR 24.7 — Pertukaran Baton Luar Zon',
      'TR 17.3 — Memotong Masuk Sebelum Garisan Breakline',
    ],
  },
  {
    kod: '4X400M',
    nama_acara: '4 x 400m',
    kumpulan: 'Berganti-ganti',
    enjin_acara: 'balapan_berpasukan',
    unit: 'saat',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 24',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Zon Pertukaran 20m | 3 Selekoh Berperingkat (Breakline selepas 100m pelari ke-2)',
    },
    ringkasan_peraturan: [
      'Pelari 1 lari penuh dalam lorong; Pelari 2 masuk lorong dalam selepas garisan breakline.',
      'Pelari 3 & 4 disusun mengikut kedudukan pasukan pada tanda 200m sebelumnya.',
    ],
    kod_dq_lazim: [
      'TR 24.7 — Pertukaran Baton Luar Zon 20m',
      'TR 24.19 — Menghalang Pasukan Lain di Zon Pertukaran',
    ],
  },
  {
    kod: 'LJ',
    nama_acara: 'Lompat Jauh',
    kumpulan: 'Lompatan',
    enjin_acara: 'padang_jarak',
    unit: 'meter',
    kategori_layak: ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'],
    kod_rujukan_wa: 'WA TR 29',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Lebar Papan: 20cm | Had Masa Percubaan: 30 saat',
    },
    ringkasan_peraturan: [
      '3 percubaan awal + 3 percubaan akhir (8 terbaik).',
      'Batal (X) jika memijak plastisin / melepasi garisan lonjakan.',
      'Batal (X) jika berjalan undur semula melalui pasir selepas mendarat.',
      'Ukur dari kesan pendaratan PALING HAMPIR dengan papan lonjakan.',
    ],
    kod_dq_lazim: [
      'TR 29.1 — Memijak Plastisin / Melepasi Garisan Lonjakan',
      'TR 29.1 — Berjalan Undur di Kawasan Pasir',
    ],
  },
  {
    kod: 'LK',
    nama_acara: 'Lompat Kijang',
    kumpulan: 'Lompatan',
    enjin_acara: 'padang_jarak',
    unit: 'meter',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 30',
    spesifikasi_mengikut_kategori: {
      L18: 'Papan Lonjakan ke Pasir: 11m / 13m | Turutan: Hop → Step → Jump',
      L15: 'Papan Lonjakan ke Pasir: 9m / 11m | Turutan: Hop → Step → Jump',
      P18: 'Papan Lonjakan ke Pasir: 9m / 11m | Turutan: Hop → Step → Jump',
      P15: 'Papan Lonjakan ke Pasir: 7m / 9m | Turutan: Hop → Step → Jump',
    },
    ringkasan_peraturan: [
      'Wajib ikut turutan tepat: HOP (kaki sama) → STEP (kaki berlainan) → JUMP (ke pasir).',
      'Kaki bebas menyentuh bumi semasa fasa hop/step tidak dianggap batal kecuali mengheret kuat.',
    ],
    kod_dq_lazim: [
      'TR 30.1 — Salah Turutan Hop-Step-Jump',
      'TR 29.1 — Memijak Plastisin Lonjakan',
    ],
  },
  {
    kod: 'LT',
    nama_acara: 'Lompat Tinggi',
    kumpulan: 'Lompatan',
    enjin_acara: 'padang_tinggi',
    unit: 'meter',
    kategori_layak: ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'],
    kod_rujukan_wa: 'WA TR 27',
    spesifikasi_mengikut_kategori: {
      DEFAULT: 'Lonjakan Sebelah Kaki Sahaja | Rekod O / X / - (Auto Countback)',
    },
    ringkasan_peraturan: [
      'Wajib melonjak menggunakan SEBELAH kaki sahaja.',
      '3 kegagalan berturut-turut (XXX) menyingkirkan atlet.',
      'Seri diselesaikan ikut percubaan tersedikit pada tinggi akhir, kemudian jumlah gagal keseluruhan.',
    ],
    kod_dq_lazim: [
      'TR 27.2 — Melonjak Menggunakan Dua Belah Kaki',
      'TR 25.17 — Melebihi Had Masa Percubaan',
    ],
  },
  {
    kod: 'LP',
    nama_acara: 'Lontar Peluru',
    kumpulan: 'Balingan',
    enjin_acara: 'padang_jarak',
    unit: 'meter',
    kategori_layak: ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'],
    kod_rujukan_wa: 'WA TR 36',
    spesifikasi_mengikut_kategori: {
      L18: 'Berat Peluru: 5.00 kg | Diameter Bulatan: 2.135m | Sektor: 34.92°',
      L15: 'Berat Peluru: 4.00 kg | Diameter Bulatan: 2.135m | Sektor: 34.92°',
      P18: 'Berat Peluru: 3.00 kg | Diameter Bulatan: 2.135m | Sektor: 34.92°',
      P15: 'Berat Peluru: 3.00 kg | Diameter Bulatan: 2.135m | Sektor: 34.92°',
      L12: 'Berat Peluru: 2.72 kg | Diameter Bulatan: 2.135m | Sektor: 34.92°',
      P12: 'Berat Peluru: 2.72 kg | Diameter Bulatan: 2.135m | Sektor: 34.92°',
    },
    ringkasan_peraturan: [
      'Peluru wajib rapat di leher/dagu dan ditolak (bukan dibaling).',
      'Atlet DILARANG keluar bulatan sebelum peluru menyentuh bumi.',
      'Wajib keluar melalui BAHAGIAN BELAKANG garisan tengah secara terkawal.',
      'Peluru mesti mendarat sepenuhnya di dalam garisan sektor 34.92°.',
    ],
    kod_dq_lazim: [
      'TR 32.14 — Keluar Bulatan Sebelum Peluru Jatuh / Dari Hadapan',
      'TR 36.1 — Teknik Lontaran Tidak Sah (Tangan Jatuh Bawah Bahu)',
      'TR 32.14 — Mendarat Atas / Luar Garisan Sektor',
    ],
  },
  {
    kod: 'LC',
    nama_acara: 'Lempar Cakera',
    kumpulan: 'Balingan',
    enjin_acara: 'padang_jarak',
    unit: 'meter',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 34',
    spesifikasi_mengikut_kategori: {
      L18: 'Berat Cakera: 1.50 kg | Diameter Bulatan: 2.50m | Sektor: 34.92°',
      L15: 'Berat Cakera: 1.00 kg | Diameter Bulatan: 2.50m | Sektor: 34.92°',
      P18: 'Berat Cakera: 1.00 kg | Diameter Bulatan: 2.50m | Sektor: 34.92°',
      P15: 'Berat Cakera: 1.00 kg | Diameter Bulatan: 2.50m | Sektor: 34.92°',
    },
    ringkasan_peraturan: [
      'Atlet dilarang keluar bulatan sebelum cakera menyentuh bumi sepenuhnya.',
      'Wajib keluar melalui separuh belakang garisan tengah bulatan.',
      'Cakera mesti mendarat di dalam garisan dalam sektor 34.92°.',
    ],
    kod_dq_lazim: [
      'TR 32.14 — Keluar Bulatan Sebelum Cakera Jatuh / Dari Hadapan',
      'TR 32.14 — Cakera Mendarat Luar Sektor',
    ],
  },
  {
    kod: 'RL',
    nama_acara: 'Rejam Lembing',
    kumpulan: 'Balingan',
    enjin_acara: 'padang_jarak',
    unit: 'meter',
    kategori_layak: ['L18', 'P18', 'L15', 'P15'],
    kod_rujukan_wa: 'WA TR 38',
    spesifikasi_mengikut_kategori: {
      L18: 'Berat Lembing: 700g | Sektor: 28.96° | Hujung Logam Mendarat Dahulu',
      L15: 'Berat Lembing: 600g | Sektor: 28.96° | Hujung Logam Mendarat Dahulu',
      P18: 'Berat Lembing: 500g | Sektor: 28.96° | Hujung Logam Mendarat Dahulu',
      P15: 'Berat Lembing: 500g | Sektor: 28.96° | Hujung Logam Mendarat Dahulu',
    },
    ringkasan_peraturan: [
      'Lembing mesti dipegang pada balutan (grip) dan direjam melalui atas bahu.',
      'Hujung logam hadapan (tip) mesti menyentuh bumi terlebih dahulu (tidak wajib terpacak).',
      'Atlet dilarang melintasi lengkok balingan dan mesti keluar dari belakang garisan selepas lembing mendarat.',
    ],
    kod_dq_lazim: [
      'TR 38.1 — Hujung Logam Tidak Menyentuh Bumi Dahulu (Rejaman Rata)',
      'TR 32.14 — Memijak Lengkok / Keluar Sebelum Lembing Jatuh',
    ],
  },
];