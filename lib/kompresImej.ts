export type JenisBucketImej = 'logo' | 'tandatangan' | 'templat';

export interface HasilKompresImej {
  dataUrl: string;
  saizKb: number;
  lebar: number;
  tinggi: number;
}

/**
 * Mampatkan fail gambar di pelayar sebelum disimpan ke pangkalan data:
 * - Logo & Tandatangan: Kekalkan ketelusan PNG (maksimum 700px)
 * - Templat Sijil A4: Resolusi cetak tajam JPEG (maksimum 1754px)
 */
export async function kompresFailImej(
  fail: File,
  jenis: JenisBucketImej
): Promise<HasilKompresImej> {
  if (!fail.type.startsWith('image/')) {
    throw new Error('Sila pilih fail imej sahaja (PNG, JPG atau WebP).');
  }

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
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Pelayar tidak menyokong pemprosesan kanvas imej.');
    }

    if (jenis === 'templat') {
      // Latar putih asas untuk templat A4 JPEG
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, lebar, tinggi);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, lebar, tinggi);

    let dataUrl =
      jenis === 'templat'
        ? canvas.toDataURL('image/jpeg', 0.85)
        : canvas.toDataURL('image/png');

    // Jika terlalu besar (> 1.4MB), rendahkan kualiti secara automatik
    if (dataUrl.length > 1_900_000) {
      dataUrl =
        jenis === 'templat'
          ? canvas.toDataURL('image/jpeg', 0.72)
          : canvas.toDataURL('image/webp', 0.88);
    }

    const saizKb = Math.round((dataUrl.length * 3) / 4 / 1024);
    if (saizKb > 2200) {
      throw new Error('Saiz fail selepas mampatan masih melebihi 2MB. Sila guna gambar lebih ringan.');
    }

    return { dataUrl, saizKb, lebar, tinggi };
  } finally {
    URL.revokeObjectURL(urlObjek);
  }
}