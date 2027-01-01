export type StatusKehadiranCallRoom = 'HADIR' | 'BELUM_LAPOR' | 'DNS';
export type StatusKeputusanWA = 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
export type JenisAcaraHakim = 'balapan' | 'padang_jarak' | 'lompat_tinggi';

export interface KodPeraturanDQ {
  kod: string;
  label: string;
  kategori: 'balapan' | 'padang' | 'umum';
}

export const SENARAI_KOD_DQ_WA: KodPeraturanDQ[] = [
  { kod: 'TR 16.8', label: 'TR 16.8 — Salah Mula (False Start)', kategori: 'balapan' },
  { kod: 'TR 17.3.1', label: 'TR 17.3.1 — Pijak Garisan / Keluar Lorong', kategori: 'balapan' },
  { kod: 'TR 17.2.2', label: 'TR 17.2.2 — Menghalang Pelari Lain', kategori: 'balapan' },
  { kod: 'TR 22.6', label: 'TR 22.6 — Kesalahan Lari Berpagar', kategori: 'balapan' },
  { kod: 'TR 24.7', label: 'TR 24.7 — Pertukaran Baton Luar Zon', kategori: 'balapan' },
  { kod: 'TR 24.6', label: 'TR 24.6 — Gangguan Selepas Hantar Baton', kategori: 'balapan' },
  { kod: 'TR 30.1', label: 'TR 30.1 — Batal Teknikal Acara Padang', kategori: 'padang' },
  { kod: 'TR 6.3', label: 'TR 6.3 — Bantuan Luar Tidak Sah', kategori: 'umum' },
  { kod: 'TR 7.2', label: 'TR 7.2 — Kelakuan Tidak Semangat Kesukanan', kategori: 'umum' },
];

export interface HasilSemakTypo {
  tahap: 'ok' | 'amaran' | 'ralat';
  mesej: string;
}

export function parseMasaKepadaSaat(nilai: string | number | null | undefined): number | null {
  if (nilai === null || nilai === undefined) return null;
  const teks = String(nilai).trim().replace(',', '.');
  if (!teks) return null;

  if (teks.includes(':')) {
    const bahagian = teks.split(':').map((b) => Number(b));
    if (bahagian.some((n) => Number.isNaN(n) || n < 0)) return null;
    if (bahagian.length === 2) return bahagian[0] * 60 + bahagian[1];
    if (bahagian.length === 3) return bahagian[0] * 3600 + bahagian[1] * 60 + bahagian[2];
    return null;
  }

  const num = Number(teks);
  return Number.isNaN(num) ? null : num;
}

export function semakTypoCatatan(
  namaAcara: string,
  jenis: JenisAcaraHakim,
  nilaiMentah: string | number | null | undefined
): HasilSemakTypo {
  if (nilaiMentah === null || nilaiMentah === undefined) {
    return { tahap: 'ok', mesej: '' };
  }
  const teks = String(nilaiMentah).trim();
  if (!teks) return { tahap: 'ok', mesej: '' };

  const acara = (namaAcara || '').toLowerCase();

  if (jenis === 'balapan') {
    const saat = parseMasaKepadaSaat(teks);
    if (saat === null || saat <= 0) {
      return { tahap: 'ralat', mesej: 'Format masa tidak sah. Guna contoh: 11.45 atau 2:05.30.' };
    }

    if (acara.includes('4x100') || acara.includes('4 x 100')) {
      if (saat < 36.5) return { tahap: 'amaran', mesej: `Masa ${teks}s terlalu pantas bagi 4x100m. Semak titik perpuluhan.` };
      if (saat > 95) return { tahap: 'amaran', mesej: `Masa ${teks}s luar biasa perlahan bagi 4x100m. Sila sahkan.` };
    } else if (acara.includes('4x400') || acara.includes('4 x 400')) {
      if (saat < 175) return { tahap: 'amaran', mesej: `Masa ${teks} terlalu pantas bagi 4x400m. Guna format m:ss.xx (cth: 3:35.20).` };
      if (saat > 450) return { tahap: 'amaran', mesej: `Masa ${teks} luar biasa tinggi bagi 4x400m. Sila sahkan.` };
    } else if (acara.includes('pagar') && (acara.includes('100') || acara.includes('110'))) {
      if (saat < 12.0) return { tahap: 'amaran', mesej: `Masa ${teks}s melepasi had realistik Lari Berpagar. Semak typo.` };
      if (saat > 32) return { tahap: 'amaran', mesej: `Masa ${teks}s terlalu tinggi bagi 100m/110m Pagar.` };
    } else if (/\b100\s?m\b/.test(acara) || acara.startsWith('100m')) {
      if (saat < 9.58) return { tahap: 'amaran', mesej: `Masa ${teks}s lebih pantas daripada rekod dunia 100m! Semak titik perpuluhan.` };
      if (saat > 25) return { tahap: 'amaran', mesej: `Masa ${teks}s luar biasa perlahan bagi 100m. Sila semak.` };
    } else if (/\b200\s?m\b/.test(acara)) {
      if (saat < 19.19) return { tahap: 'amaran', mesej: `Masa ${teks}s lebih pantas daripada rekod dunia 200m! Semak typo.` };
      if (saat > 48) return { tahap: 'amaran', mesej: `Masa ${teks}s luar biasa tinggi bagi 200m.` };
    } else if (/\b400\s?m\b/.test(acara)) {
      if (saat < 43.0) return { tahap: 'amaran', mesej: `Masa ${teks}s terlalu pantas bagi 400m. Semak typo.` };
      if (saat > 110) return { tahap: 'amaran', mesej: `Masa ${teks}s terlalu tinggi bagi 400m.` };
    } else if (/\b800\s?m\b/.test(acara)) {
      if (saat < 100) return { tahap: 'amaran', mesej: `Masa ${teks} terlalu singkat bagi 800m (guna format m:ss.xx).` };
      if (saat > 300) return { tahap: 'amaran', mesej: `Masa ${teks} terlalu tinggi bagi 800m.` };
    } else if (/\b1500\s?m\b/.test(acara)) {
      if (saat < 205) return { tahap: 'amaran', mesej: `Masa ${teks} terlalu singkat bagi 1500m (guna format m:ss.xx).` };
    }

    return { tahap: 'ok', mesej: '' };
  }

  const meter = Number(teks.replace(',', '.'));
  if (Number.isNaN(meter) || meter <= 0) {
    return { tahap: 'ralat', mesej: 'Catatan jarak/tinggi mesti nombor positif dalam meter (cth: 5.42).' };
  }

  if (jenis === 'lompat_tinggi') {
    const isBergalah = acara.includes('bergalah') || acara.includes('pole');
    const hadMaks = isBergalah ? 6.3 : 2.45;
    const hadMin = isBergalah ? 1.2 : 0.7;
    if (meter > hadMaks) {
      return { tahap: 'amaran', mesej: `Ketinggian ${meter}m melepasi had realistik (${hadMaks}m). Semak unit cm vs m.` };
    }
    if (meter < hadMin) {
      return { tahap: 'amaran', mesej: `Ketinggian ${meter}m terlalu rendah (< ${hadMin}m). Sila sahkan.` };
    }
    return { tahap: 'ok', mesej: '' };
  }

  if (meter > 100) {
    return { tahap: 'ralat', mesej: `Catatan ${meter}m mustahil. Pastikan unit ialah meter (bukan sentimeter).` };
  }
  if (acara.includes('jauh') && (meter < 1.0 || meter > 8.95)) {
    return { tahap: 'amaran', mesej: `Lompat Jauh ${meter}m di luar julat normal (1.00m – 8.95m). Semak titik perpuluhan.` };
  }
  if (acara.includes('kijang') && (meter < 3.0 || meter > 18.29)) {
    return { tahap: 'amaran', mesej: `Lompat Kijang ${meter}m di luar julat normal (3.00m – 18.29m). Semak semula.` };
  }
  if (acara.includes('peluru') && (meter < 2.0 || meter > 23.6)) {
    return { tahap: 'amaran', mesej: `Lontar Peluru ${meter}m di luar julat normal (2.00m – 23.60m). Semak semula.` };
  }
  if (acara.includes('cakera') && (meter < 5.0 || meter > 75.0)) {
    return { tahap: 'amaran', mesej: `Lempar Cakera ${meter}m di luar julat normal (5.00m – 75.00m). Semak semula.` };
  }
  if (acara.includes('lembing') && (meter < 5.0 || meter > 98.5)) {
    return { tahap: 'amaran', mesej: `Rejam Lembing ${meter}m di luar julat normal (5.00m – 98.50m). Semak semula.` };
  }

  return { tahap: 'ok', mesej: '' };
}

export interface CalonGiliranPadang {
  id: string;
  no_bib: string;
  nama_atlet: string;
  kontinjen: string;
  status_wa?: StatusKeputusanWA;
  status_call_room?: StatusKehadiranCallRoom;
  sudah_tersingkir?: boolean;
}

export function kesanGiliranAktifPadang<T extends CalonGiliranPadang>(
  senarai: T[],
  indeksSasaran = 0
): { semasa: T | null; seterusnya: T | null; indeksSebenar: number } {
  const layak = senarai
    .map((atlet, indeks) => ({ atlet, indeks }))
    .filter(({ atlet }) => {
      if (atlet.sudah_tersingkir) return false;
      if (atlet.status_call_room === 'DNS') return false;
      if (atlet.status_wa && ['DNS', 'DNF', 'DQ'].includes(atlet.status_wa)) return false;
      return true;
    });

  if (layak.length === 0) {
    return { semasa: null, seterusnya: null, indeksSebenar: -1 };
  }

  // Utamakan atlet berstatus HADIR dahulu; jika belum ada yang ditanda HADIR, guna senarai layak
  const hadirSahaja = layak.filter(({ atlet }) => atlet.status_call_room === 'HADIR');
  const kumpulanAktif = hadirSahaja.length > 0 ? hadirSahaja : layak;

  const pos = kumpulanAktif.findIndex((item) => item.indeks >= indeksSasaran);
  const posAktif = pos >= 0 ? pos : 0;
  const posSeterusnya = kumpulanAktif.length > 1 ? (posAktif + 1) % kumpulanAktif.length : -1;

  return {
    semasa: kumpulanAktif[posAktif].atlet,
    seterusnya: posSeterusnya >= 0 ? kumpulanAktif[posSeterusnya].atlet : null,
    indeksSebenar: kumpulanAktif[posAktif].indeks,
  };
}

export interface ItemSemakPenghakiman {
  id: string;
  lorong_atau_giliran?: number | string | null;
  no_bib: string;
  nama_atlet: string;
  kontinjen: string;
  catatan_paparan: string;
  status_wa: StatusKeputusanWA;
  kod_dq?: string;
  status_call_room?: StatusKehadiranCallRoom;
  amaran_typo: HasilSemakTypo;
}