import { NextResponse , connection } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  await connection();
  try {
    const senarai = await sql`
      SELECT
        kj.id, kj.nama_kejohanan, kj.kod_url, kj.peringkat,
        kj.penganjur, kj.lokasi, kj.tarikh_mula, kj.tarikh_tamat,
        kj.status_pendaftaran,
        (SELECT COUNT(*)::int FROM kontinjen k WHERE k.kejohanan_id = kj.id) AS bil_kontinjen,
        (SELECT COUNT(*)::int FROM acara a WHERE a.kejohanan_id = kj.id) AS bil_acara,
        (SELECT COUNT(*)::int FROM atlet at WHERE at.kejohanan_id = kj.id) AS bil_atlet,
        (SELECT COUNT(*)::int FROM keputusan kp WHERE kp.kejohanan_id = kj.id AND kp.disahkan = true AND kp.is_pecah_rekod = true) AS bil_rekod
      FROM kejohanan kj
      ORDER BY kj.created_at DESC
      LIMIT 10
    `;

    return NextResponse.json(
      { senarai },
      { headers: { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20' } }
    );
  } catch (err) {
    console.error('[API /api/kejohanan] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan senarai kejohanan.' }, { status: 500 });
  }
}