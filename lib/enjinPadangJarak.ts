export type FormatPadangJarak = 'kom_3_3' | 'mssd_3_1' | 'penuh_6' | 'sekolah_3';

export interface KonfigFormatPadang {
  id: FormatPadangJarak;
  label: string;
  labelPendek: string;
  pusinganAwal: number;
  pusinganAkhir: number;
  jumlahPusingan: number;
  kuotaAkhir: number; // 8 bagi KOM/MSSM, 0 jika tiada saringan
  perihalan: string;
}

export const SENARAI_FORMAT_PADANG: Record<FormatPadangJarak, KonfigFormatPadang> = {
  kom_3_3: {
    id: 'kom_3_3',
    label: 'KOM / MSSM Piawai (3 + 3 • Top-8 Akhir)',
    labelPendek: 'KOM/MSSM 3+3',
    pusinganAwal: 3,
    pusinganAkhir: 3,
    jumlahPusingan: 6,
    kuotaAkhir: 8,
    perihalan:
      'Semua atlet buat 3 percubaan awal. 8 terbaik (termasuk seri ke-8) mara ke P4–P6 mengikut susunan terbalik. Jika ≤ 8 atlet, semua terus dapat 6 percubaan (WA TR 25.5).',
  },
  mssd_3_1: {
    id: 'mssd_3_1',
    label: 'Kelonggaran MSSN Sabah / MSSD / U12 (3 + 1 • 4 Percubaan)',
    labelPendek: 'MSSD/U12 3+1',
    pusinganAwal: 3,
    pusinganAkhir: 1,
    jumlahPusingan: 4,
    kuotaAkhir: 8,
    perihalan:
      'Sesuai untuk kategori U12 atau jadual padat/hujan: 3 percubaan awal, kemudian 8 terbaik mara ke 1 percubaan penentuan akhir (P4) secara terbalik.',
  },
  penuh_6: {
    id: 'penuh_6',
    label: '6 Percubaan Penuh (Semua Atlet)',
    labelPendek: '6 Penuh',
    pusinganAwal: 6,
    pusinganAkhir: 0,
    jumlahPusingan: 6,
    kuotaAkhir: 0,
    perihalan: 'Semua atlet diberikan 6 percubaan penuh tanpa saringan pusingan awal.',
  },
  sekolah_3: {
    id: 'sekolah_3',
    label: 'Hari Sukan Sekolah / Ramai Peserta (3 Percubaan Terus)',
    labelPendek: 'Sekolah 3x',
    pusinganAwal: 3,
    pusinganAkhir: 0,
    jumlahPusingan: 3,
    kuotaAkhir: 0,
    perihalan: 'Paling pantas untuk acara sekolah (>15 peserta): 3 percubaan terus tanpa pusingan akhir.',
  },
};

export interface InputBarisPadang {
  atlet_id: string;
  kontinjen_id: string;
  nama_penuh: string;
  no_bib: string | null;
  nama_kontinjen: string;
  kod_kontinjen: string;
  status_manual: 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
  percubaan: string[]; // Panjang sehingga 6: cth ["11.45", "X", "11.80", "-", "12.05", "X"]
  susunan_asal: number;
}

export interface HasilBarisPadang extends InputBarisPadang {
  percubaan_bersih: string[];
  catatan_sah_tersusun: number[];
  terbaik: number | null;
  kedua_terbaik: number | null;
  terbaik_p3: number | null;
  kedudukan_p3: number | null;
  layak_akhir: boolean;
  susunan_akhir: number | null; // Susunan terbalik: 1 = lontar dahulu (tempat ke-8), 8 = lontar akhir (tempat ke-1)
  kedudukan: number | null;
  status_akhir: 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
  nota_tie_breaker: string;
  is_pecah_rekod: boolean;
}

/**
 * Bersihkan input satu petak percubaan (nombor meter atau simbol rasmi WA: X, -, r, <)
 */
export function bersihkanNilaiPercubaan(mentah: string | number | null | undefined): string {
  const s = String(mentah ?? '').trim();
  if (!s) return '';
  const atas = s.toUpperCase();
  if (atas === 'X' || atas === 'FOUL' || atas === 'BATAL') return 'X';
  if (atas === '-' || atas === 'PASS' || atas === 'P') return '-';
  if (atas === 'R' || atas === 'RET') return 'r';
  if (atas === '<' || atas === 'CUT') return '<';

  const nomborTeks = s.replace(',', '.').replace(/[^0-9.]/g, '');
  const n = Number(nomborTeks);
  if (!Number.isFinite(n) || n <= 0) return '';
  return n.toFixed(2);
}

/**
 * Tarik senarai catatan sah (nombor > 0) disusun dari tertinggi ke terendah
 */
function tarikCatatanSahTersusun(percubaan: string[], hadBilangan: number): number[] {
  const sah: number[] = [];
  for (let i = 0; i < Math.min(percubaan.length, hadBilangan); i++) {
    const val = percubaan[i];
    if (!val || val === 'X' || val === '-' || val === 'r' || val === '<') continue;
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) {
      sah.push(n);
    }
  }
  return sah.sort((a, b) => b - a);
}

/**
 * Bandingkan dua susunan catatan sah mengikut WA TR 25.22 (Terbaik -> ke-2 -> ke-3 -> ... -> ke-6)
 * Mengembalikan negatif jika A menang, positif jika B menang, 0 jika seri mutlak.
 */
function bandingkanWaTr25(a: number[], b: number[]): { beza: number; indeksPenentu: number } {
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i++) {
    const valA = a[i] ?? -1;
    const valB = b[i] ?? -1;
    if (Math.abs(valA - valB) > 0.0001) {
      return { beza: valB - valA, indeksPenentu: i };
    }
  }
  return { beza: 0, indeksPenentu: -1 };
}

/**
 * Enjin Utama Pengiraan Kedudukan, Saringan Top-8, Susunan Terbalik & Tie-Breaker WA TR 25.22
 */
export function kiraKedudukanPadangJarak(
  senaraiInput: InputBarisPadang[],
  format: FormatPadangJarak,
  rekodLama?: number | null
): HasilBarisPadang[] {
  const konfig = SENARAI_FORMAT_PADANG[format] || SENARAI_FORMAT_PADANG.kom_3_3;
  const maxPusingan = konfig.jumlahPusingan;
  const pAwal = konfig.pusinganAwal;

  // 1. Bersihkan semua baris & asingkan atlet yang ada catatan sah
  const asas: HasilBarisPadang[] = senaraiInput.map((item, idx) => {
    const percubaanEnam = Array.from({ length: 6 }, (_, i) =>
      bersihkanNilaiPercubaan(item.percubaan[i] ?? '')
    );

    const statusManual = item.status_manual;
    const adaInputSebarang = percubaanEnam.slice(0, maxPusingan).some((v) => v !== '');
    const sahSemua =
      statusManual === 'DNS' || statusManual === 'DQ'
        ? []
        : tarikCatatanSahTersusun(percubaanEnam, maxPusingan);

    const sahP3 =
      statusManual === 'DNS' || statusManual === 'DQ'
        ? []
        : tarikCatatanSahTersusun(percubaanEnam, pAwal);

    let statusAkhir: HasilBarisPadang['status_akhir'] = statusManual;
    if (statusManual === 'OK' || statusManual === 'NM') {
      if (sahSemua.length > 0) {
        statusAkhir = 'OK';
      } else if (adaInputSebarang) {
        statusAkhir = 'NM';
      } else {
        statusAkhir = 'OK';
      }
    }

    const terbaik = sahSemua.length > 0 ? sahSemua[0] : null;
    const keduaTerbaik = sahSemua.length > 1 ? sahSemua[1] : null;
    const terbaikP3 = sahP3.length > 0 ? sahP3[0] : null;
    const pecahRekod =
      statusAkhir === 'OK' &&
      terbaik !== null &&
      rekodLama !== null &&
      rekodLama !== undefined &&
      Number(rekodLama) > 0 &&
      terbaik > Number(rekodLama);

    return {
      ...item,
      susunan_asal: item.susunan_asal || idx + 1,
      percubaan: percubaanEnam,
      percubaan_bersih: percubaanEnam,
      catatan_sah_tersusun: sahSemua,
      terbaik,
      kedua_terbaik: keduaTerbaik,
      terbaik_p3: terbaikP3,
      kedudukan_p3: null,
      layak_akhir: false,
      susunan_akhir: null,
      kedudukan: null,
      status_akhir: statusAkhir,
      nota_tie_breaker: '',
      is_pecah_rekod: pecahRekod,
    };
  });

  // 2. KIRAAN SARINGAN PUSINGAN AWAL (P1–P3) & SUSUNAN TERBALIK TOP-8 (WA TR 25.5 & 25.6)
  const atletAktif = asas.filter((a) => a.status_manual !== 'DNS' && a.status_manual !== 'DQ');

  if (konfig.kuotaAkhir === 0) {
    // Tiada pusingan saringan (cth: Sekolah 3x atau 6 Penuh)
    atletAktif.forEach((a, i) => {
      a.layak_akhir = konfig.pusinganAkhir > 0;
      a.susunan_akhir = i + 1;
    });
  } else if (atletAktif.length <= konfig.kuotaAkhir) {
    // Peraturan WA TR 25.5: Jika peserta ≤ 8 orang, SEMUA layak ke pusingan akhir (6 percubaan penuh)
    const susunP3 = [...atletAktif].sort((a, b) => {
      const sa = tarikCatatanSahTersusun(a.percubaan_bersih, pAwal);
      const sb = tarikCatatanSahTersusun(b.percubaan_bersih, pAwal);
      const cmp = bandingkanWaTr25(sa, sb);
      if (cmp.beza !== 0) return cmp.beza;
      return a.susunan_asal - b.susunan_asal;
    });

    susunP3.forEach((a, idx) => {
      a.kedudukan_p3 = a.terbaik_p3 !== null ? idx + 1 : null;
      a.layak_akhir = true;
    });

    // Susunan terbalik: terbaik lontar paling akhir
    const terbalik = [...susunP3].reverse();
    terbalik.forEach((a, idx) => {
      a.susunan_akhir = idx + 1;
    });
  } else {
    // Lebih daripada 8 peserta: Saring Top-8 + semua yang seri di tempat ke-8
    const layakP3 = atletAktif
      .filter((a) => a.terbaik_p3 !== null)
      .sort((a, b) => {
        const sa = tarikCatatanSahTersusun(a.percubaan_bersih, pAwal);
        const sb = tarikCatatanSahTersusun(b.percubaan_bersih, pAwal);
        const cmp = bandingkanWaTr25(sa, sb);
        if (cmp.beza !== 0) return cmp.beza;
        return a.susunan_asal - b.susunan_asal;
      });

    let rankSemasa = 0;
    for (let i = 0; i < layakP3.length; i++) {
      if (i === 0) {
        rankSemasa = 1;
      } else {
        const sa = tarikCatatanSahTersusun(layakP3[i - 1].percubaan_bersih, pAwal);
        const sb = tarikCatatanSahTersusun(layakP3[i].percubaan_bersih, pAwal);
        const cmp = bandingkanWaTr25(sa, sb);
        if (cmp.beza !== 0) {
          rankSemasa = i + 1;
        }
      }
      layakP3[i].kedudukan_p3 = rankSemasa;
      if (rankSemasa <= konfig.kuotaAkhir) {
        layakP3[i].layak_akhir = true;
      }
    }

    // Susunan terbalik bagi semua yang layak akhir (Tempat ke-8 -> Tempat ke-1)
    const finalis = layakP3.filter((a) => a.layak_akhir).reverse();
    finalis.forEach((a, idx) => {
      a.susunan_akhir = idx + 1;
    });
  }

  // 3. KIRAAN KEDUDUKAN AKHIR PENUH + NOTA PENENTUAN SERI WA TR 25.22
  const adaCatatan = asas
    .filter((a) => a.status_akhir === 'OK' && a.terbaik !== null)
    .sort((a, b) => {
      const cmp = bandingkanWaTr25(a.catatan_sah_tersusun, b.catatan_sah_tersusun);
      if (cmp.beza !== 0) return cmp.beza;
      return a.susunan_asal - b.susunan_asal;
    });

  // Kesan kumpulan yang mempunyai jarak terbaik sama untuk catat nota tie-breaker
  const petaTerbaik = new Map<string, HasilBarisPadang[]>();
  for (const a of adaCatatan) {
    const kunci = a.terbaik!.toFixed(2);
    const arr = petaTerbaik.get(kunci) || [];
    arr.push(a);
    petaTerbaik.set(kunci, arr);
  }

  let kedudukanSemasa = 0;
  for (let i = 0; i < adaCatatan.length; i++) {
    const curr = adaCatatan[i];
    if (i === 0) {
      kedudukanSemasa = 1;
    } else {
      const prev = adaCatatan[i - 1];
      const cmp = bandingkanWaTr25(prev.catatan_sah_tersusun, curr.catatan_sah_tersusun);
      if (cmp.beza !== 0) {
        kedudukanSemasa = i + 1;
      }
    }
    curr.kedudukan = kedudukanSemasa;

    // Semak jika ada atlet lain dengan jarak terbaik yang sama
    const kumpulanSeri = petaTerbaik.get(curr.terbaik!.toFixed(2)) || [];
    if (kumpulanSeri.length > 1) {
      const seriMutlak = kumpulanSeri.some(
        (lain) =>
          lain.atlet_id !== curr.atlet_id &&
          bandingkanWaTr25(curr.catatan_sah_tersusun, lain.catatan_sah_tersusun).beza === 0
      );

      if (seriMutlak) {
        curr.nota_tie_breaker = 'Seri mutlak (Kongsi kedudukan WA TR 25.22)';
      } else {
        // Cari indeks penentu berbanding pesaing terdekat yang sama terbaik
        let indeksTerdekat = 1;
        for (const lain of kumpulanSeri) {
          if (lain.atlet_id === curr.atlet_id) continue;
          const cmp = bandingkanWaTr25(curr.catatan_sah_tersusun, lain.catatan_sah_tersusun);
          if (cmp.indeksPenentu > 0) {
            indeksTerdekat = Math.max(indeksTerdekat, cmp.indeksPenentu);
          }
        }
        const nilaiPenentu = curr.catatan_sah_tersusun[indeksTerdekat];
        curr.nota_tie_breaker =
          nilaiPenentu !== undefined
            ? `WA TR 25.22 (Catatan ke-${indeksTerdekat + 1}: ${nilaiPenentu.toFixed(2)}m)`
            : `WA TR 25.22 (Tiada catatan ke-${indeksTerdekat + 1})`;
      }
    }
  }

  return asas;
}

/**
 * Rujukan Pantas Spesifikasi Rasmi KOM / MSSM / MSSN Sabah mengikut Nama Acara & Kategori
 */
export function rujukanSpesifikasiPadang(namaAcara: string, kategori: string): string {
  const ac = (namaAcara || '').toLowerCase();
  const kat = (kategori || '').toUpperCase();

  if (ac.includes('peluru')) {
    if (kat.includes('L18')) return 'Spesifikasi MSSM: Peluru 5.00 kg • Bulatan 2.135m • Sektor 34.92°';
    if (kat.includes('L15')) return 'Spesifikasi MSSM: Peluru 4.00 kg • Bulatan 2.135m • Sektor 34.92°';
    if (kat.includes('P18') || kat.includes('P15'))
      return 'Spesifikasi WA/MSSM: Peluru 3.00 kg (P18/P15) • Bulatan 2.135m';
    if (kat.includes('12')) return 'Spesifikasi MSSM U12: Peluru 2.72 kg • Bulatan 2.135m';
    return 'Spesifikasi Peluru MSSM: L18 (5kg) | L15 (4kg) | P18/P15 (3kg) | U12 (2.72kg)';
  }

  if (ac.includes('cakera')) {
    if (kat.includes('L18')) return 'Spesifikasi MSSM: Cakera 1.50 kg • Bulatan 2.50m • Sangkar Keselamatan';
    return 'Spesifikasi MSSM: Cakera 1.00 kg (L15 / P18 / P15) • Bulatan 2.50m';
  }

  if (ac.includes('lembing')) {
    if (kat.includes('L18')) return 'Spesifikasi MSSM: Lembing 700 g • Sektor 28.96° • Landasan ≥ 30m';
    if (kat.includes('L15')) return 'Spesifikasi MSSM: Lembing 600 g • Sektor 28.96°';
    return 'Spesifikasi WA/MSSM: Lembing 500 g (P18 / P15) • Sektor 28.96°';
  }

  if (ac.includes('tukul')) {
    if (kat.includes('L18')) return 'Spesifikasi MSSM: Tukul Besi 5.00 kg • Bulatan 2.135m';
    return 'Spesifikasi MSSM: Tukul Besi 3.00 kg (P18) • Bulatan 2.135m';
  }

  if (ac.includes('lompat jauh')) {
    if (kat.includes('12'))
      return 'Kelonggaran MSSM/MSSN Sabah U12: Zon Lonjakan Kapur 1.00m × 1.22m (Ukur dari hujung kasut terakhir dalam zon)';
    return 'Spesifikasi WA/MSSM: Papan Lonjakan 20cm (1m–3m dari hujung pasir) • Ukur dari garisan lonjakan';
  }

  if (ac.includes('kijang')) {
    if (kat.includes('L18'))
      return 'Spesifikasi MSSM L18: Papan Lonjakan 11m / 13m (MSSN Sabah tertakluk taklimat teknikal)';
    if (kat.includes('L15') || kat.includes('P18'))
      return 'Spesifikasi MSSM L15/P18: Papan Lonjakan 9m / 11m';
    return 'Spesifikasi MSSM P15: Papan Lonjakan 7m / 9m';
  }

  return 'Piawaian Acara Padang Jarak & Balingan KOM / WA TR 25 & MSSM';
}