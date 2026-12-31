export interface InputBarisTinggi {
  atlet_id: string;
  kontinjen_id: string;
  nama_penuh: string;
  no_bib: string | null;
  nama_kontinjen: string;
  kod_kontinjen: string;
  status_manual: 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
  /** Peta ketinggian (cth "1.40") kepada rentetan percubaan (cth "O", "XO", "XXO", "XXX", "X-", "-") */
  matriks: Record<string, string>;
  susunan_asal: number;
}

export interface HasilBarisTinggi extends InputBarisTinggi {
  matriks_bersih: Record<string, string>;
  terbaik: number | null;
  gagal_pada_terbaik: number;
  jumlah_gagal_hingga_terbaik: number;
  x_berturut_semasa: number;
  tersingkir: boolean;
  kedudukan: number | null;
  status_akhir: 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
  nota_countback: string;
  perlu_jump_off: boolean;
  is_pecah_rekod: boolean;
}

/**
 * Bersihkan & susun senarai ketinggian palang dari terendah ke tertinggi (format "1.40")
 */
export function susunKetinggian(senarai: Array<string | number>): string[] {
  const setUnik = new Map<number, string>();
  for (const item of senarai) {
    const n = Number(String(item).replace(',', '.').trim());
    if (Number.isFinite(n) && n >= 0.4 && n <= 7.0) {
      const bulat = Math.round(n * 100) / 100;
      setUnik.set(bulat, bulat.toFixed(2));
    }
  }
  return Array.from(setUnik.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, str]) => str);
}

/**
 * Bersihkan rentetan satu petak ketinggian (maksimum 3 simbol: O, X, -)
 */
export function bersihkanPetakTinggi(mentah: string | undefined | null): string {
  const atas = String(mentah ?? '')
    .toUpperCase()
    .replace(/[^OX\-]/g, '');
  let hasil = '';
  for (const ch of atas) {
    if (hasil.length >= 3) break;
    hasil += ch;
    // Sebaik sahaja melepasi (O), tiada percubaan tambahan pada ketinggian yang sama
    if (ch === 'O') break;
  }
  return hasil;
}

/**
 * Cadangan ketinggian permulaan (MSSM & Kelonggaran MSSN Sabah) mengikut acara & kategori
 */
export function cadanganKetinggianAwal(namaAcara: string, kategori: string): string[] {
  const ac = (namaAcara || '').toLowerCase();
  const kat = (kategori || '').toUpperCase();

  if (ac.includes('bergalah')) {
    if (kat.includes('L18')) return ['2.60', '2.80', '3.00', '3.10', '3.20'];
    return ['2.00', '2.20', '2.40', '2.50', '2.60'];
  }

  // Lompat Tinggi (Piawaian MSSM & kelonggaran permulaan MSSN Sabah / MSSD)
  if (kat.includes('L18')) return ['1.45', '1.50', '1.55', '1.60', '1.64'];
  if (kat.includes('L15')) return ['1.30', '1.35', '1.40', '1.45', '1.49'];
  if (kat.includes('P18')) return ['1.20', '1.25', '1.30', '1.35', '1.38'];
  if (kat.includes('P15')) return ['1.10', '1.15', '1.20', '1.25', '1.28'];
  if (kat.includes('L12')) return ['1.05', '1.10', '1.15', '1.20', '1.23'];
  if (kat.includes('P12')) return ['0.95', '1.00', '1.05', '1.10', '1.13'];
  return ['1.20', '1.25', '1.30', '1.35', '1.40'];
}

export function rujukanSpesifikasiTinggi(namaAcara: string, kategori: string): string {
  const ac = (namaAcara || '').toLowerCase();
  const kat = (kategori || '').toUpperCase();

  if (ac.includes('bergalah')) {
    return 'Lompat Bergalah (WA TR 27): Kenaikan palang minimum 5cm • 3x X berturut-turut = Tersingkir • Countback WA TR 26.8.';
  }
  if (kat.includes('12')) {
    return 'Lompat Tinggi U12 (MSSM / MSSN Sabah): Permulaan fleksibel (0.95m–1.10m) • Kenaikan +5cm/+3cm/+2cm • Gaya Gunting/Fosbury dibenarkan ikut taklimat.';
  }
  return 'Lompat Tinggi (WA TR 26 / MSSM): Kenaikan palang minimum 2cm • 3x X berturut-turut (termasuk merentas palang) = OUT • Countback 4 lapis automatik.';
}

/**
 * Bandingkan dua atlet yang berjaya melepasi sekurang-kurangnya satu ketinggian (WA TR 26.8)
 * Negatif = A lebih tinggi kedudukan, Positif = B lebih tinggi, 0 = Seri mutlak.
 */
function bandingkanWaTr26(
  a: HasilBarisTinggi,
  b: HasilBarisTinggi
): { beza: number; sebab: '' | 'tinggi' | 'gagal_akhir' | 'jumlah_gagal' } {
  const ta = a.terbaik ?? -1;
  const tb = b.terbaik ?? -1;
  if (Math.abs(ta - tb) > 0.0001) {
    return { beza: tb - ta, sebab: 'tinggi' };
  }
  if (a.gagal_pada_terbaik !== b.gagal_pada_terbaik) {
    return { beza: a.gagal_pada_terbaik - b.gagal_pada_terbaik, sebab: 'gagal_akhir' };
  }
  if (a.jumlah_gagal_hingga_terbaik !== b.jumlah_gagal_hingga_terbaik) {
    return {
      beza: a.jumlah_gagal_hingga_terbaik - b.jumlah_gagal_hingga_terbaik,
      sebab: 'jumlah_gagal',
    };
  }
  return { beza: 0, sebab: '' };
}

/**
 * Enjin Utama Pengiraan Lompat Tinggi & Bergalah (WA TR 26.2 & TR 26.8)
 */
export function kiraKedudukanLompatTinggi(
  senaraiInput: InputBarisTinggi[],
  senaraiKetinggian: string[],
  rekodLama?: number | null
): HasilBarisTinggi[] {
  const ketinggianTersusun = susunKetinggian(senaraiKetinggian);

  // 1. Proses setiap atlet merentas ketinggian palang mengikut susunan menaik
  const asas: HasilBarisTinggi[] = senaraiInput.map((item, idx) => {
    const matriksBersih: Record<string, string> = {};
    let terbaik: number | null = null;
    let gagalPadaTerbaik = 0;
    let jumlahGagalHinggaTerbaik = 0;
    let jumlahGagalTerkumpul = 0;
    let xBerturut = 0;
    let adaSebarangX = false;
    let tersingkir = false;

    const aktifBertanding = item.status_manual !== 'DNS' && item.status_manual !== 'DQ';

    for (const hStr of ketinggianTersusun) {
      const petak = bersihkanPetakTinggi(item.matriks?.[hStr] ?? '');
      matriksBersih[hStr] = petak;
      if (!aktifBertanding || !petak) continue;

      let xDiPalangIni = 0;
      for (const ch of petak) {
        if (ch === 'X') {
          adaSebarangX = true;
          xDiPalangIni++;
          jumlahGagalTerkumpul++;
          xBerturut++;
          if (xBerturut >= 3) {
            tersingkir = true;
          }
        } else if (ch === 'O') {
          xBerturut = 0;
          terbaik = Number(hStr);
          gagalPadaTerbaik = xDiPalangIni;
          jumlahGagalHinggaTerbaik = jumlahGagalTerkumpul;
        }
        // Simbol '-' (Langkau) tidak menetapkan semula xBerturut (WA TR 26.2)
      }
    }

    let statusAkhir: HasilBarisTinggi['status_akhir'] = item.status_manual;
    if (item.status_manual === 'OK' || item.status_manual === 'NM') {
      if (terbaik !== null) {
        statusAkhir = 'OK';
      } else if (adaSebarangX) {
        statusAkhir = 'NM';
      } else {
        statusAkhir = 'OK';
      }
    }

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
      matriks: matriksBersih,
      matriks_bersih: matriksBersih,
      terbaik,
      gagal_pada_terbaik: gagalPadaTerbaik,
      jumlah_gagal_hingga_terbaik: jumlahGagalHinggaTerbaik,
      x_berturut_semasa: xBerturut,
      tersingkir,
      kedudukan: null,
      status_akhir: statusAkhir,
      nota_countback: '',
      perlu_jump_off: false,
      is_pecah_rekod: pecahRekod,
    };
  });

  // 2. Susun semua atlet yang mempunyai ketinggian sah menggunakan WA TR 26.8
  const sahList = asas
    .filter((a) => a.status_akhir === 'OK' && a.terbaik !== null)
    .sort((a, b) => {
      const cmp = bandingkanWaTr26(a, b);
      if (cmp.beza !== 0) return cmp.beza;
      return a.susunan_asal - b.susunan_asal;
    });

  // Kelompokkan mengikut ketinggian terbaik untuk label nota countback
  const petaTinggi = new Map<string, HasilBarisTinggi[]>();
  for (const a of sahList) {
    const kunci = a.terbaik!.toFixed(2);
    const arr = petaTinggi.get(kunci) || [];
    arr.push(a);
    petaTinggi.set(kunci, arr);
  }

  let rankSemasa = 0;
  for (let i = 0; i < sahList.length; i++) {
    const curr = sahList[i];
    if (i === 0) {
      rankSemasa = 1;
    } else {
      const prev = sahList[i - 1];
      const cmp = bandingkanWaTr26(prev, curr);
      if (cmp.beza !== 0) {
        rankSemasa = i + 1;
      }
    }
    curr.kedudukan = rankSemasa;

    const samaTinggi = petaTinggi.get(curr.terbaik!.toFixed(2)) || [];
    if (samaTinggi.length > 1) {
      const seriMutlak = samaTinggi.some(
        (lain) =>
          lain.atlet_id !== curr.atlet_id && bandingkanWaTr26(curr, lain).beza === 0
      );

      if (seriMutlak) {
        if (curr.kedudukan === 1) {
          curr.perlu_jump_off = true;
          curr.nota_countback = 'SERI EMAS — Jump-Off (WA TR 26.8.4) atau Kongsi Emas';
        } else {
          curr.nota_countback = 'Seri mutlak (Kongsi kedudukan WA TR 26.8)';
        }
      } else {
        curr.nota_countback = `Countback WA TR 26.8 (${curr.gagal_pada_terbaik}X di ${curr.terbaik!.toFixed(
          2
        )}m • Jumlah ${curr.jumlah_gagal_hingga_terbaik}X)`;
      }
    }
  }

  return asas;
}