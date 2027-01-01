export type JenisBucketImej = 'logo' | 'tandatangan' | 'templat';

export interface PilihanKompresImej {
  autoLutsinar?: boolean;
  /** 200–248: lebih rendah = lebih agresif membuang putih/kelabu muda */
  kepekaan?: number;
}

export interface HasilKompresImej {
  dataUrl: string;
  saizKb: number;
  lebar: number;
  tinggi: number;
  sudahLutsinar: boolean;
}

/**
 * Buang latar putih LUAR sahaja menggunakan BFS Flood-Fill dari 4 tepi imej.
 * Melindungi bahagian putih di dalam logo (seperti Jata Negara / tulisan putih).
 */
function buangLatarPutihLogo(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hadPutih = 232
) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const jumlah = w * h;
  const dilawat = new Uint8Array(jumlah);
  const baris = new Int32Array(jumlah);
  let kepala = 0;
  let ekor = 0;

  const isLatarPutih = (idxPiksel: number) => {
    const o = idxPiksel * 4;
    const a = d[o + 3];
    if (a < 25) return true; // Sudah lutsinar
    const r = d[o];
    const g = d[o + 1];
    const b = d[o + 2];
    const maks = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return r >= hadPutih && g >= hadPutih && b >= hadPutih && maks - min <= 30;
  };

  const tambahJikaLayak = (x: number, y: number) => {
    const idx = y * w + x;
    if (dilawat[idx]) return;
    if (isLatarPutih(idx)) {
      dilawat[idx] = 1;
      baris[ekor++] = idx;
    }
  };

  // Mulakan imbasan dari semua sisi sempadan gambar
  for (let x = 0; x < w; x++) {
    tambahJikaLayak(x, 0);
    tambahJikaLayak(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tambahJikaLayak(0, y);
    tambahJikaLayak(w - 1, y);
  }

  while (kepala < ekor) {
    const idx = baris[kepala++];
    const o = idx * 4;
    d[o + 3] = 0;

    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) tambahJikaLayak(x - 1, y);
    if (x + 1 < w) tambahJikaLayak(x + 1, y);
    if (y > 0) tambahJikaLayak(x, y - 1);
    if (y + 1 < h) tambahJikaLayak(x, y + 1);
  }

  // Pelembut sisi 1px (elak kesan halo putih bergerigi di tepi logo)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (dilawat[idx]) continue;
      if (
        dilawat[idx - 1] ||
        dilawat[idx + 1] ||
        dilawat[idx - w] ||
        dilawat[idx + w]
      ) {
        const o = idx * 4;
        const lum = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
        const sat = Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]);
        if (lum > hadPutih - 28 && sat <= 35) {
          d[o + 3] = Math.round(d[o + 3] * 0.35);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Buang latar kertas putih/kelabu muda pada tandatangan termasuk di dalam gelung huruf,
 * sambil mengekalkan kehalusan tepi dakwat pen.
 */
function buangLatarKertasTandatangan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hadKertas = 212
) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const zonLembut = 38;

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 10) continue;

    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);

    // Kertas putih/kelabu muda (ketepuan warna rendah) dijadikan lutsinar
    if (lum >= hadKertas && sat <= 36) {
      d[i + 3] = 0;
    } else if (lum >= hadKertas - zonLembut && sat <= 42) {
      const nisbah = (hadKertas - lum) / zonLembut;
      d[i + 3] = Math.round(a * Math.max(0, Math.min(1, nisbah)));
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Mampatkan fail gambar di pelayar sebelum disimpan ke pangkalan data:
 * - Logo & Tandatangan: Sentiasa PNG lutsinar (maksimum 700px) + pilihan Auto-Buang Latar Putih
 * - Templat Sijil A4: Resolusi cetak tajam JPEG (maksimum 1754px)
 */
export async function kompresFailImej(
  fail: File,
  jenis: JenisBucketImej,
  pilihan: PilihanKompresImej = {}
): Promise<HasilKompresImej> {
  if (!fail.type.startsWith('image/')) {
    throw new Error('Sila pilih fail imej sahaja (PNG, JPG atau WebP).');
  }

  const autoLutsinar = pilihan.autoLutsinar ?? jenis !== 'templat';
  const urlObjek = URL.createObjectURL(fail);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Fail gambar rosak atau tidak disokong.'));
      el.src = urlObjek;
    });

    const hadMaks = jenis === 'templat' ? 1754 : 700;
    let lebar = img.naturalWidth || img.width;
    let tinggi = img.naturalHeight || img.height;

    if (lebar > hadMaks || tinggi > hadMaks) {
      const nisbah = Math.min(hadMaks / lebar, hadMaks / tinggi);
      lebar = Math.max(1, Math.round(lebar * nisbah));
      tinggi = Math.max(1, Math.round(tinggi * nisbah));
    }

    const canvas = document.createElement('canvas');
    canvas.width = lebar;
    canvas.height = tinggi;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Pelayar tidak menyokong pemprosesan kanvas imej.');
    }

    if (jenis === 'templat') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, lebar, tinggi);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, lebar, tinggi);

    let sudahLutsinar = false;
    if (autoLutsinar && jenis === 'logo') {
      buangLatarPutihLogo(ctx, lebar, tinggi, pilihan.kepekaan ?? 232);
      sudahLutsinar = true;
    } else if (autoLutsinar && jenis === 'tandatangan') {
      buangLatarKertasTandatangan(ctx, lebar, tinggi, pilihan.kepekaan ?? 212);
      sudahLutsinar = true;
    }

    let dataUrl =
      jenis === 'templat'
        ? canvas.toDataURL('image/jpeg', 0.85)
        : canvas.toDataURL('image/png');

    if (dataUrl.length > 1_900_000) {
      dataUrl =
        jenis === 'templat'
          ? canvas.toDataURL('image/jpeg', 0.72)
          : canvas.toDataURL('image/webp', 0.9);
    }

    const saizKb = Math.round((dataUrl.length * 3) / 4 / 1024);
    if (saizKb > 2200) {
      throw new Error(
        'Saiz fail selepas mampatan masih melebihi 2MB. Sila guna gambar lebih ringan.'
      );
    }

    return { dataUrl, saizKb, lebar, tinggi, sudahLutsinar };
  } finally {
    URL.revokeObjectURL(urlObjek);
  }
}