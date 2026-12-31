import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const kunci = decodeURIComponent(id).trim();
    const isUuid = UUID_REGEX.test(kunci);

    const rows = isUuid
      ? await sql`
          SELECT
            ab.id, ab.no_resit, ab.nama_pelapor, ab.peranan_pelapor, ab.no_telefon,
            ab.lokasi_stesen, ab.tajuk, ab.butiran, ab.dalam_tempoh_30m,
            ab.wang_pertaruhan_status, ab.jumlah_pertaruhan, ab.kaedah_bayaran,
            ab.masa_bayaran, ab.diterima_oleh, ab.masa_pulangan, ab.catatan_kewangan,
            ab.status_tiket, ab.keputusan_rasmi, ab.tindakan_oleh, ab.created_at,
            a.no_acara, a.nama_acara, a.kategori,
            k.nama AS nama_kontinjen, k.kod_kontinjen,
            kj.nama_kejohanan, kj.kod_url, kj.penganjur, kj.lokasi
          FROM aduan_bantahan ab
          JOIN kejohanan kj ON kj.id = ab.kejohanan_id
          LEFT JOIN acara a ON a.id = ab.acara_id
          LEFT JOIN kontinjen k ON k.id = ab.kontinjen_id
          WHERE ab.id = ${kunci}::uuid
            AND ab.no_resit IS NOT NULL
          LIMIT 1
        `
      : await sql`
          SELECT
            ab.id, ab.no_resit, ab.nama_pelapor, ab.peranan_pelapor, ab.no_telefon,
            ab.lokasi_stesen, ab.tajuk, ab.butiran, ab.dalam_tempoh_30m,
            ab.wang_pertaruhan_status, ab.jumlah_pertaruhan, ab.kaedah_bayaran,
            ab.masa_bayaran, ab.diterima_oleh, ab.masa_pulangan, ab.catatan_kewangan,
            ab.status_tiket, ab.keputusan_rasmi, ab.tindakan_oleh, ab.created_at,
            a.no_acara, a.nama_acara, a.kategori,
            k.nama AS nama_kontinjen, k.kod_kontinjen,
            kj.nama_kejohanan, kj.kod_url, kj.penganjur, kj.lokasi
          FROM aduan_bantahan ab
          JOIN kejohanan kj ON kj.id = ab.kejohanan_id
          LEFT JOIN acara a ON a.id = ab.acara_id
          LEFT JOIN kontinjen k ON k.id = ab.kontinjen_id
          WHERE LOWER(ab.no_resit) = LOWER(${kunci})
          LIMIT 1
        `;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'Resit bayaran pertaruhan belum dijana atau tidak ditemui.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ resit: rows[0] });
  } catch (err) {
    console.error('[API /api/resit/[id]] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan resit rasmi.' }, { status: 500 });
  }
}