import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ siri: string }> }
) {
  try {
    const { siri } = await context.params;
    const siriBersih = decodeURIComponent(siri).trim();

    const rows = await sql`
      SELECT
        s.id, s.no_siri, s.kategori_sijil, s.gelaran_protokol,
        s.nama_penerima, s.no_kp_atau_kod, s.organisasi_kontinjen,
        s.peranan_atau_pencapaian, s.butiran_tambahan, s.is_pecah_rekod,
        s.tarikh_dikeluarkan, s.aktif,
        kj.nama_kejohanan, kj.kod_url, kj.penganjur, kj.lokasi,
        kj.tarikh_mula, kj.tarikh_tamat, kj.nama_penandatangan
      FROM sijil_kejohanan s
      JOIN kejohanan kj ON kj.id = s.kejohanan_id
      WHERE LOWER(s.no_siri) = LOWER(${siriBersih})
        AND s.aktif = true
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { sah: false, mesej: 'Nombor siri sijil tidak wujud atau telah dibatalkan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ sah: true, sijil: rows[0] });
  } catch (err) {
    console.error('[API /api/sijil/sah] Ralat:', err);
    return NextResponse.json({ sah: false, mesej: 'Gagal menyemak ketulenan sijil.' }, { status: 500 });
  }
}