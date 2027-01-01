import {
  JenisAcaraHakim,
  StatusKeputusanWA,
  parseMasaKepadaSaat,
} from '@/lib/penghakimanFasaA';

export interface MetaTeknikalFasaB {
  rekod_nilai: string;
  rekod_pemegang: string;
  bacaan_angin: string;
  nama_ketua_hakim: string;
  nama_refri: string;
  lokasi_sektor: string;
}

export interface SpesifikasiAlatanMSSM {
  kategori: string;
  ringkas: string;
  perincian: string;
}

export interface AnalisisAnginWA {
  adaBacaan: boolean;
  nilaiNum: number | null;
  paparan: string;
  dibantuAngin: boolean;
  sahRekod: boolean;
  ralatFormat: boolean;
}

export interface HasilPecahRekod {
  melepasi: boolean;
  sahRekod: boolean;
  label: string;
}

export function kesanKategoriMSSM(namaAcara: string): string {
  const teks = (namaAcara || '').toUpperCase();
  if (/\bL\s?18\b|LELAKI\s*18/.test(teks)) return 'L18';
  if (/\bP\s?18\b|PEREMPUAN\s*18/.test(teks)) return 'P18';
  if (/\bL\s?15\b|LELAKI\s*15/.test(teks)) return 'L15';
  if (/\bP\s?15\b|PEREMPUAN\s*15/.test(teks)) return 'P15';
  if (/\bL\s?12\b|LELAKI\s*12/.test(teks)) return 'L12';
  if (/\bP\s?12\b|PEREMPUAN\s*12/.test(teks)) return 'P12';
  return 'TERBUKA';
}

/**
 * Mengesan spesifikasi rasmi alatan / pagar / papan lonjak mengikut peraturan MSSM & WA.
 */
export function kesanSpesifikasiAlatanMSSM(
  namaAcara: string,
  jenis: JenisAcaraHakim
): SpesifikasiAlatanMSSM {
  const a = (namaAcara || '').toLowerCase();
  const kat = kesanKategoriMSSM(namaAcara);

  if (a.includes('peluru')) {
    const berat: Record<string, string> = {
      L18: '5.00 kg',
      L15: '4.00 kg',
      P18: '3.00 kg',
      P15: '3.00 kg',
      L12: '2.72 kg',
      P12: '2.72 kg',
    };
    const b = berat[kat] || 'Semak Peraturan Kategori';
    return {
      kategori: kat,
      ringkas: `Peluru ${kat}: ${b}`,
      perincian: `Bulatan 2.135m • Sektor 34.92° • Berat Rasmi MSSM: ${b}`,
    };
  }

  if (a.includes('cakera')) {
    const berat: Record<string, string> = {
      L18: '1.50 kg',
      L15: '1.00 kg',
      P18: '1.00 kg',
      P15: '1.00 kg',
    };
    const b = berat[kat] || '1.00 kg / 1.50 kg';
    return {
      kategori: kat,
      ringkas: `Cakera ${kat}: ${b}`,
      perincian: `Bulatan 2.50m • Sangkar Keselamatan • Berat Rasmi MSSM: ${b}`,
    };
  }

  if (a.includes('lembing')) {
    const berat: Record<string, string> = {
      L18: '700 g',
      L15: '600 g',
      P18: '500 g',
      P15: '500 g',
    };
    const b = berat[kat] || '500 g – 700 g';
    return {
      kategori: kat,
      ringkas: `Lembing ${kat}: ${b}`,
      perincian: `Sektor 28.96° • Landas Lari min. 30m • Berat Rasmi MSSM: ${b}`,
    };
  }

  if (a.includes('tukul')) {
    const b = kat === 'L18' ? '5.00 kg' : '3.00 kg';
    return {
      kategori: kat,
      ringkas: `Tukul Besi ${kat}: ${b}`,
      perincian: `Bulatan 2.135m • Sangkar Keselamatan • Berat Rasmi: ${b}`,
    };
  }

  if (a.includes('pagar')) {
    if (a.includes('110')) {
      const tinggi = kat === 'L15' ? '0.914 m' : '0.991 m';
      return {
        kategori: kat,
        ringkas: `110m Pagar ${kat}: ${tinggi}`,
        perincian: `10 Pagar • Mula-P1: 13.72m • Jarak Pagar: 9.14m • Tinggi: ${tinggi}`,
      };
    }
    if (a.includes('100')) {
      return {
        kategori: kat,
        ringkas: `100m Pagar ${kat}: 0.762 m`,
        perincian: `10 Pagar • Mula-P1: 13.00m • Jarak Pagar: 8.50m • Tinggi: 0.762m`,
      };
    }
    if (a.includes('80')) {
      return {
        kategori: kat,
        ringkas: `80m Pagar ${kat}: 0.762 m`,
        perincian: `8 Pagar • Mula-P1: 12.00m • Jarak Pagar: 8.00m • Tinggi: 0.762m`,
      };
    }
    if (a.includes('200')) {
      const tinggi = kat === 'L15' ? '0.838 m' : '0.762 m';
      return {
        kategori: kat,
        ringkas: `200m Pagar ${kat}: ${tinggi}`,
        perincian: `5 Pagar • Jarak Pagar: 35.00m • Tinggi Rasmi MSSM: ${tinggi}`,
      };
    }
    if (a.includes('400')) {
      const tinggi = kat === 'L18' ? '0.838 m' : '0.762 m';
      return {
        kategori: kat,
        ringkas: `400m Pagar ${kat}: ${tinggi}`,
        perincian: `10 Pagar • Mula-P1: 45.00m • Jarak Pagar: 35.00m • Tinggi: ${tinggi}`,
      };
    }
  }

  if (a.includes('jauh')) {
    return {
      kategori: kat,
      ringkas: `Lompat Jauh ${kat} • Papan 1m–3m`,
      perincian: `Papan Lonjak 20cm (Plastisin) • Format 3+3 Cubaan (8 Terbaik ke P4–P6)`,
    };
  }

  if (a.includes('kijang')) {
    const papan = kat === 'L18' ? '11m / 9m' : '9m / 7m';
    return {
      kategori: kat,
      ringkas: `Lompat Kijang ${kat} • Papan ${papan}`,
      perincian: `Turutan Hop-Step-Jump • Format 3+3 Cubaan • Angin diukur 5 saat`,
    };
  }

  if (jenis === 'lompat_tinggi' || a.includes('tinggi')) {
    return {
      kategori: kat,
      ringkas: `Lompat Tinggi ${kat} • Kenaikan 3cm–5cm`,
      perincian: `3 Kegagalan Berturut (XXX) = Tersingkir • Auto-Countback WA TR 26.8`,
    };
  }

  if (a.includes('4x100') || a.includes('4 x 100')) {
    return {
      kategori: kat,
      ringkas: `4x100m ${kat} • Zon Baton 30m`,
      perincian: `Zon Pertukaran 30m (WA TR 24.3) • Larian Lorong Penuh`,
    };
  }

  if (a.includes('4x400') || a.includes('4 x 400')) {
    return {
      kategori: kat,
      ringkas: `4x400m ${kat} • Zon Baton 20m`,
      perincian: `3 Selekoh Lorong (Breakline selepas selekoh pertama Pelari 2)`,
    };
  }

  return {
    kategori: kat,
    ringkas: `Acara ${kat} • Piawaian WA / MSSM`,
    perincian:
      jenis === 'balapan'
        ? 'Pengukuran Masa Elektronik / Jam Randik (1/100s) • Undang-undang WA'
        : 'Ukur dari kesan terdekat ke papan/bulatan • Format 3+3 Rasmi WA',
  };
}

/**
 * Mengenal pasti acara yang tertakluk kepada had bacaan angin +2.0 m/s (WA TR 17.13 / TR 29.10).
 */
export function isAcaraKenaAngin(namaAcara: string, jenis: JenisAcaraHakim): boolean {
  const a = (namaAcara || '').toLowerCase();
  if (a.includes('4x100') || a.includes('4 x 100') || a.includes('4x400')) return false;
  if (jenis === 'padang_jarak') {
    return a.includes('jauh') || a.includes('kijang');
  }
  if (jenis === 'balapan') {
    if (/\b100\s?m\b/.test(a) || a.startsWith('100m')) return true;
    if (/\b200\s?m\b/.test(a) || a.startsWith('200m')) return true;
    if (a.includes('pagar') && (a.includes('80') || a.includes('100') || a.includes('110') || a.includes('200'))) {
      return true;
    }
  }
  return false;
}

export function analisisBacaanAngin(bacaan: string | null | undefined): AnalisisAnginWA {
  const teks = String(bacaan || '').trim().replace(',', '.');
  if (!teks) {
    return {
      adaBacaan: false,
      nilaiNum: null,
      paparan: '',
      dibantuAngin: false,
      sahRekod: true,
      ralatFormat: false,
    };
  }

  const num = Number(teks);
  if (Number.isNaN(num) || num < -15 || num > 15) {
    return {
      adaBacaan: true,
      nilaiNum: null,
      paparan: teks,
      dibantuAngin: false,
      sahRekod: true,
      ralatFormat: true,
    };
  }

  const tanda = num > 0 ? '+' : '';
  const paparan = `${tanda}${num.toFixed(1)} m/s`;
  const dibantuAngin = num > 2.0;

  return {
    adaBacaan: true,
    nilaiNum: num,
    paparan,
    dibantuAngin,
    sahRekod: !dibantuAngin,
    ralatFormat: false,
  };
}

/**
 * Semak sama ada catatan atlet mengatasi rekod kejohanan semasa (dan semak had angin WA).
 */
export function semakPecahRekod(
  jenis: JenisAcaraHakim,
  catatan: string,
  rekodNilai: string,
  bacaanAngin: string,
  kenaAngin: boolean
): HasilPecahRekod {
  const rek = String(rekodNilai || '').trim();
  const cat = String(catatan || '').trim();
  if (!rek || !cat) {
    return { melepasi: false, sahRekod: false, label: '' };
  }

  let melepasi = false;
  if (jenis === 'balapan') {
    const saatAtlet = parseMasaKepadaSaat(cat);
    const saatRekod = parseMasaKepadaSaat(rek);
    if (saatAtlet !== null && saatRekod !== null && saatAtlet > 0 && saatAtlet < saatRekod) {
      melepasi = true;
    }
  } else {
    const mAtlet = Number(cat.replace(',', '.'));
    const mRekod = Number(rek.replace(',', '.'));
    if (!Number.isNaN(mAtlet) && !Number.isNaN(mRekod) && mAtlet > mRekod) {
      melepasi = true;
    }
  }

  if (!melepasi) {
    return { melepasi: false, sahRekod: false, label: '' };
  }

  const angin = analisisBacaanAngin(bacaanAngin);
  if (kenaAngin && angin.adaBacaan && angin.dibantuAngin) {
    return {
      melepasi: true,
      sahRekod: false,
      label: `MELEPASI REKOD • ANGIN ${angin.paparan} (TIDAK SAH RB)`,
    };
  }

  return {
    melepasi: true,
    sahRekod: true,
    label: 'PECAH REKOD BAHARU (RB)',
  };
}

export interface CalonRankingRasmi {
  id: string;
  lorong_giliran: number;
  no_bib: string;
  nama_atlet: string;
  kontinjen: string;
  status_call_room: string;
  status_wa: StatusKeputusanWA;
  kod_dq: string;
  catatan: string;
}

export interface BarisRankingRasmi<T extends CalonRankingRasmi> {
  atlet: T;
  kedudukan: number | null;
  nilaiNumerik: number | null;
}

/**
 * Susun kedudukan rasmi 1 hingga akhir bagi Cetakan Keputusan Rasmi A4.
 */
export function susunKedudukanRasmi<T extends CalonRankingRasmi>(
  senarai: T[],
  jenis: JenisAcaraHakim
): BarisRankingRasmi<T>[] {
  const nilaiUntuk = (a: T): number | null => {
    if (a.status_wa !== 'OK' || !a.catatan.trim()) return null;
    if (jenis === 'balapan') {
      const s = parseMasaKepadaSaat(a.catatan);
      return s !== null && s > 0 ? s : null;
    }
    const m = Number(a.catatan.replace(',', '.'));
    return !Number.isNaN(m) && m > 0 ? m : null;
  };

  const keutamaanStatus: Record<StatusKeputusanWA, number> = {
    OK: 1,
    NM: 2,
    DNF: 2,
    DQ: 3,
    DNS: 4,
  };

  const disusun = [...senarai]
    .map((atlet) => ({ atlet, nilaiNumerik: nilaiUntuk(atlet) }))
    .sort((x, y) => {
      const xSah = x.atlet.status_wa === 'OK' && x.nilaiNumerik !== null;
      const ySah = y.atlet.status_wa === 'OK' && y.nilaiNumerik !== null;
      if (xSah && ySah) {
        return jenis === 'balapan'
          ? (x.nilaiNumerik as number) - (y.nilaiNumerik as number)
          : (y.nilaiNumerik as number) - (x.nilaiNumerik as number);
      }
      if (xSah) return -1;
      if (ySah) return 1;

      const pX = keutamaanStatus[x.atlet.status_wa] ?? 5;
      const pY = keutamaanStatus[y.atlet.status_wa] ?? 5;
      if (pX !== pY) return pX - pY;

      return x.atlet.lorong_giliran - y.atlet.lorong_giliran;
    });

  let kedSemasa = 0;
  let nilaiSebelum: number | null = null;

  return disusun.map((item, idx) => {
    if (item.atlet.status_wa === 'OK' && item.nilaiNumerik !== null) {
      if (nilaiSebelum === null || item.nilaiNumerik !== nilaiSebelum) {
        kedSemasa = idx + 1;
        nilaiSebelum = item.nilaiNumerik;
      }
      return { ...item, kedudukan: kedSemasa };
    }
    return { ...item, kedudukan: null };
  });
}