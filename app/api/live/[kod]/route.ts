import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ kod: string }> }
) {
  try {
    const { kod } = await context.params;

    const kejohananRows = await sql`
      SELECT
        id, nama_kejohanan, kod_url, peringkat, penganjur,
        lokasi, tarikh_mula, tarikh_tamat, logo_url, status_pendaftaran
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];
    const kejohananId = kejohanan.id;

    const [kontinjen, acaraAktif, keputusanTerkini, pengumuman, penaja] = await Promise.all([
      sql`
        SELECT
          id, kod_kontinjen, nama, warna_hex,
          emas, perak, gangsa, mata_sukantara, mata_acara, mata_bonus, jumlah_mata
        FROM kontinjen
        WHERE kejohanan_id = ${kejohananId}
        ORDER BY emas DESC, perak DESC, gangsa DESC, jumlah_mata DESC, nama ASC
      `,
      sql`
        SELECT
          id, no_acara, nama_acara, kategori, peringkat_pusingan,
          masa_jadual, status, rekod_nilai, rekod_pemegang, rekod_tahun, unit
        FROM acara
        WHERE kejohanan_id = ${kejohananId}
          AND status IN ('panggilan', 'berjalan', 'belum_mula')
        ORDER BY
          CASE status
            WHEN 'berjalan' THEN 1
            WHEN 'panggilan' THEN 2
            ELSE 3
          END,
          masa_jadual ASC NULLS LAST,
          no_acara ASC
        LIMIT 12
      `,
      sql`
        SELECT
          kp.id, kp.kedudukan, kp.catatan_nilai, kp.status_atlet, kp.kod_dq,
          kp.is_pecah_rekod, kp.disahkan_pada,
          a.no_acara, a.nama_acara, a.kategori, a.unit,
          a.rekod_nilai AS rekod_lama_nilai,
          a.rekod_pemegang AS rekod_lama_pemegang,
          a.rekod_tahun AS rekod_lama_tahun,
          at.nama_penuh AS nama_atlet, at.no_bib,
          k.nama AS nama_kontinjen, k.warna_hex
        FROM keputusan kp
        JOIN acara a ON a.id = kp.acara_id
        JOIN kontinjen k ON k.id = kp.kontinjen_id
        LEFT JOIN atlet at ON at.id = kp.atlet_id
        WHERE kp.kejohanan_id = ${kejohananId}
          AND kp.disahkan = true
        ORDER BY kp.disahkan_pada DESC NULLS LAST, kp.kedudukan ASC
        LIMIT 20
      `,
      sql`
        SELECT
          id, tajuk, mesej, jenis, papar_di_ticker, papar_skrin_penuh, created_at
        FROM pengumuman
        WHERE kejohanan_id = ${kejohananId}
          AND aktif = true
        ORDER BY created_at DESC
        LIMIT 15
      `,
      sql`
        SELECT
          id, nama_penaja, tahap_tajaan, jenis_sumbangan, slogan,
          media_url, jenis_media, papar_di_bar, papar_di_slaid, susunan
        FROM penaja_kejohanan
        WHERE kejohanan_id = ${kejohananId}
          AND aktif = true
        ORDER BY
          CASE tahap_tajaan WHEN 'utama' THEN 1 WHEN 'rasmi' THEN 2 ELSE 3 END,
          susunan ASC,
          created_at ASC
      `,
    ]);

    return NextResponse.json(
      {
        kejohanan,
        kontinjen,
        acaraAktif,
        keputusanTerkini,
        pengumuman,
        penaja,
        dikemaskiniPada: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=10',
        },
      }
    );
  } catch (err) {
    console.error('[API /api/live] Ralat Neon:', err);
    return NextResponse.json(
      { error: 'Gagal memuatkan data siaran langsung.' },
      { status: 500 }
    );
  }
}