import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

interface CalonAnugerah {
  atlet_id: string;
  nama_penuh: string;
  jantina: 'L' | 'P';
  kategori: string;
  no_bib: string | null;
  nama_kontinjen: string;
  warna_hex: string;
  emas: number;
  perak: number;
  gangsa: number;
  pecah_rekod: number;
  jumlah_mata_individu: number;
  butiran_pingat: Array<{
    no_acara: string;
    nama_acara: string;
    kedudukan: number;
    catatan_nilai: number | null;
    unit: string;
    is_pecah_rekod: boolean;
  }>;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ kod: string }> }
) {
  try {
    const { kod } = await context.params;

    const kejohananRows = await sql`
      SELECT id, nama_kejohanan, kod_url, peringkat, penganjur, lokasi, tarikh_mula, tarikh_tamat
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];

    // Pengiraan rasmi Olahragawan / Olahragawati MSSM (Acara Individu Akhir Sahaja)
    const cartaAtlet = (await sql`
      SELECT
        at.id AS atlet_id,
        at.nama_penuh,
        at.jantina,
        at.kategori,
        at.no_bib,
        k.nama AS nama_kontinjen,
        k.warna_hex,
        COUNT(*) FILTER (WHERE kp.kedudukan = 1)::int AS emas,
        COUNT(*) FILTER (WHERE kp.kedudukan = 2)::int AS perak,
        COUNT(*) FILTER (WHERE kp.kedudukan = 3)::int AS gangsa,
        COUNT(*) FILTER (WHERE kp.is_pecah_rekod = true)::int AS pecah_rekod,
        COALESCE(SUM(kp.mata_diperoleh), 0)::int AS jumlah_mata_individu,
        json_agg(
          json_build_object(
            'no_acara', a.no_acara,
            'nama_acara', a.nama_acara,
            'kedudukan', kp.kedudukan,
            'catatan_nilai', kp.catatan_nilai,
            'unit', a.unit,
            'is_pecah_rekod', kp.is_pecah_rekod
          ) ORDER BY kp.kedudukan ASC, a.no_acara ASC
        ) AS butiran_pingat
      FROM keputusan kp
      JOIN acara a ON a.id = kp.acara_id
      JOIN atlet at ON at.id = kp.atlet_id
      JOIN kontinjen k ON k.id = at.kontinjen_id
      WHERE kp.kejohanan_id = ${kejohanan.id}
        AND kp.disahkan = true
        AND kp.status_atlet = 'OK'
        AND kp.kedudukan IN (1, 2, 3)
        AND a.kira_pingat = true
        AND a.peringkat_pusingan = 'Akhir'
        AND a.enjin_acara IN ('balapan_individu', 'padang_jarak', 'padang_tinggi')
      GROUP BY at.id, at.nama_penuh, at.jantina, at.kategori, at.no_bib, k.nama, k.warna_hex
      ORDER BY
        emas DESC,
        pecah_rekod DESC,
        perak DESC,
        gangsa DESC,
        jumlah_mata_individu DESC,
        at.nama_penuh ASC
    `) as unknown as CalonAnugerah[];

    // Olahragawan (Lelaki Terbaik Keseluruhan) & Olahragawati (Perempuan Terbaik Keseluruhan)
    const olahragawan = cartaAtlet.find((c) => c.jantina === 'L') || null;
    const olahragawati = cartaAtlet.find((c) => c.jantina === 'P') || null;

    // Atlet Terbaik Mengikut Kategori Umur (L18, P18, L15, P15, L12, P12)
    const kategoriUrutan = ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'];
    const terbaikKategori = kategoriUrutan
      .map((kat) => ({
        kategori: kat,
        pemenang: cartaAtlet.find((c) => c.kategori === kat) || null,
      }))
      .filter((item) => item.pemenang !== null);

    return NextResponse.json(
      {
        kejohanan,
        olahragawan,
        olahragawati,
        terbaikKategori,
        cartaAtlet,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=10',
        },
      }
    );
  } catch (err) {
    console.error('[API /api/anugerah] Ralat:', err);
    return NextResponse.json(
      { error: 'Gagal mengira anugerah Olahragawan/Olahragawati.' },
      { status: 500 }
    );
  }
}