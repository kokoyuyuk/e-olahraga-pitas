import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, pin_admin
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    if (pin !== kj.pin_admin) {
      return NextResponse.json({ error: 'PIN Urus Setia tidak sah.' }, { status: 401 });
    }

    // 1. Muat senarai penaja kejohanan
    if (action === 'muat_data') {
      const penajaList = await sql`
        SELECT
          id, nama_penaja, tahap_tajaan, jenis_sumbangan, slogan,
          media_url, jenis_media, papar_di_bar, papar_di_slaid, susunan, aktif
        FROM penaja_kejohanan
        WHERE kejohanan_id = ${kj.id}
        ORDER BY
          CASE tahap_tajaan WHEN 'utama' THEN 1 WHEN 'rasmi' THEN 2 ELSE 3 END,
          susunan ASC,
          created_at ASC
      `;

      return NextResponse.json({
        kejohanan: { id: kj.id, nama_kejohanan: kj.nama_kejohanan, kod_url: kj.kod_url },
        penajaList,
      });
    }

    // 2. Tambah penaja baharu
    if (action === 'tambah_penaja') {
      const {
        namaPenaja,
        tahapTajaan = 'rasmi',
        jenisSumbangan = 'Penaja Rasmi Kejohanan',
        slogan = '',
        mediaUrl = '',
        jenisMedia = 'logo',
        paparDiBar = true,
        paparDiSlaid = true,
        susunan = 1,
      } = body;

      if (!namaPenaja?.trim()) {
        return NextResponse.json({ error: 'Nama penaja / syarikat wajib diisi.' }, { status: 400 });
      }

      await sql`
        INSERT INTO penaja_kejohanan (
          kejohanan_id, nama_penaja, tahap_tajaan, jenis_sumbangan, slogan,
          media_url, jenis_media, papar_di_bar, papar_di_slaid, susunan, aktif
        ) VALUES (
          ${kj.id},
          ${namaPenaja.trim()},
          ${tahapTajaan},
          ${jenisSumbangan.trim() || 'Penaja Rasmi Kejohanan'},
          ${slogan.trim()},
          ${mediaUrl.trim()},
          ${jenisMedia},
          ${Boolean(paparDiBar)},
          ${Boolean(paparDiSlaid)},
          ${Number(susunan) || 1},
          true
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Penaja "${namaPenaja.trim()}" berjaya ditambah dan terus disiarkan di TV Screen!`,
      });
    }

    // 3. Hidup / Matikan paparan penaja di TV
    if (action === 'toggle_aktif') {
      const { penajaId, aktif } = body;
      await sql`
        UPDATE penaja_kejohanan
        SET aktif = ${Boolean(aktif)}
        WHERE id = ${penajaId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Status paparan penaja dikemas kini.' });
    }

    // 4. Padam penaja
    if (action === 'padam_penaja') {
      const { penajaId } = body;
      await sql`
        DELETE FROM penaja_kejohanan
        WHERE id = ${penajaId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Rekod penaja dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak sah.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/penaja] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses data penaja.' }, { status: 500 });
  }
}