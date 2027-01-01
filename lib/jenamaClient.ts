export interface AsetJenama {
  kod_url: string;
  nama_kejohanan: string;
  penganjur: string;
  logo_url: string | null;
  tandatangan_url: string | null;
  templat_sijil_url: string | null;
  warna_teks_templat: 'gelap' | 'cerah';
  templat_sembunyi_logo: boolean;
}

const cacheJenama = new Map<string, Promise<AsetJenama | null>>();

/**
 * Kesan kod kejohanan semasa daripada URL (?kod=... atau /live/[kod], /sijil/[kod], dll.)
 */
export function kesanKodSemasa(kodEksplisit?: string): string {
  if (kodEksplisit && kodEksplisit.trim()) return kodEksplisit.trim();
  if (typeof window === 'undefined') return '';

  const qs = new URLSearchParams(window.location.search).get('kod');
  if (qs && qs.trim()) return qs.trim();

  const padan = window.location.pathname.match(
    /^\/(live|skrin|sijil|anugerah)\/([^/]+)/
  );
  if (padan && padan[2] && padan[2] !== 'sah') {
    return decodeURIComponent(padan[2]);
  }
  return '';
}

/**
 * Muat aset jenama kejohanan aktif (sekali sahaja setiap sesi halaman)
 */
export function muatAsetJenama(kodEksplisit?: string): Promise<AsetJenama | null> {
  const kod = kesanKodSemasa(kodEksplisit);
  const kunci = kod || '__lalai__';

  if (!cacheJenama.has(kunci)) {
    const p = fetch(
      `/api/jenama${kod ? `?kod=${encodeURIComponent(kod)}` : ''}`,
      { cache: 'no-store' }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => (json?.aset ? (json.aset as AsetJenama) : null))
      .catch(() => null);

    cacheJenama.set(kunci, p);
  }

  return cacheJenama.get(kunci)!;
}

/**
 * Kosongkan cache selepas Admin memuat naik logo/tandatangan/templat baharu
 */
export function kosongkanCacheJenama() {
  cacheJenama.clear();
}