import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ kod: string }> }
) {
  try {
    const { kod } = await context.params;
    const q = (req.nextUrl.searchParams.get('q') || '').trim();

    const kjRows = await sql`
      SELECT
        id, nama_kejohanan, kod_url, penganjur, lokasi,
        tarikh_mula, tarikh_tamat, nama_penandatangan, jawatan_penandatangan
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    const corak = `%${q}%`;

    const senarai = q
      ? await sql`
          SELECT
            id, no_siri, kategori_sijil, gelaran_protokol, nama_penerima,
            no_kp_atau_kod, organisasi_kontinjen, peranan_atau_pencapaian,
            butiran_tambahan, is_pecah_rekod, tarikh_dikeluarkan
          FROM sijil_kejohanan
          WHERE kejohanan_id = ${kj.id}
            AND aktif = true
            AND (
              nama_penerima ILIKE ${corak}
              OR no_kp_atau_kod ILIKE ${corak}
              OR no_siri ILIKE ${corak}
              OR organisasi_kontinjen ILIKE ${corak}
            )
          ORDER BY created_at DESC
          LIMIT 50
        `
      : await sql`
          SELECT
            id, no_siri, kategori_sijil, gelaran_protokol, nama_penerima,
            no_kp_atau_kod, organisasi_kontinjen, peranan_atau_pencapaian,
            butiran_tambahan, is_pecah_rekod, tarikh_dikeluarkan
          FROM sijil_kejohanan
          WHERE kejohanan_id = ${kj.id} AND aktif = true
          ORDER BY created_at DESC
          LIMIT 25
        `;

    return NextResponse.json({ kejohanan: kj, senarai });
  } catch (err) {
    console.error('[API /api/sijil/[kod]] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan portal e-Sijil.' }, { status: 500 });
  }
}