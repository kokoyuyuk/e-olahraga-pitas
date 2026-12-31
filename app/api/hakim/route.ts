import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

async function kiraSemulaKedudukanAcara(acaraId: string) {
  const acaraRows = await sql`
    SELECT enjin_acara, skema_mata, peringkat_pusingan
    FROM acara
    WHERE id = ${acaraId}
    LIMIT 1
  `;
  if (acaraRows.length === 0) return;

  const acara = acaraRows[0];
  const skemaRaw = acara.skema_mata;
  const skema: Record<string, number> =
    typeof skemaRaw === 'string' ? JSON.parse(skemaRaw) : skemaRaw || {};

  const isBalapan =
    acara.enjin_acara === 'balapan_individu' ||
    acara.enjin_acara === 'balapan_berpasukan';

  // Ambil semua rekod sah (OK) yang mempunyai nilai
  const rekodSah = isBalapan
    ? await sql`
        SELECT id, catatan_nilai
        FROM keputusan
        WHERE acara_id = ${acaraId}
          AND status_atlet = 'OK'
          AND catatan_nilai IS NOT NULL
        ORDER BY catatan_nilai ASC, created_at ASC
      `
    : await sql`
        SELECT id, catatan_nilai
        FROM keputusan
        WHERE acara_id = ${acaraId}
          AND status_atlet = 'OK'
          AND catatan_nilai IS NOT NULL
        ORDER BY catatan_nilai DESC, created_at ASC
      `;

  // Tetapkan kedudukan & mata secara automatik
  for (let i = 0; i < rekodSah.length; i++) {
    const kedudukan = i + 1;
    const mata =
      acara.peringkat_pusingan === 'Akhir'
        ? Number(skema[String(kedudukan)] ?? 0)
        : 0;

    await sql`
      UPDATE keputusan
      SET kedudukan = ${kedudukan}, mata_diperoleh = ${mata}
      WHERE id = ${rekodSah[i].id}
    `;
  }

  // Pastikan rekod DNS / DNF / DQ / NM tidak mempunyai kedudukan atau mata
  await sql`
    UPDATE keputusan
    SET kedudukan = NULL, mata_diperoleh = 0
    WHERE acara_id = ${acaraId}
      AND (status_atlet <> 'OK' OR catatan_nilai IS NULL)
  `;
}

export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod') || 'demo-pitas';

    const kejohananRows = await sql`
      SELECT id, nama_kejohanan, kod_url, peringkat, penganjur, lokasi
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];
    const kejohananId = kejohanan.id;

    const [acaraList, kontinjenList, atletList, keputusanList] = await Promise.all([
      sql`
        SELECT
          a.id, a.no_acara, a.nama_acara, a.kategori, a.peringkat_pusingan,
          a.enjin_acara, a.unit, a.masa_jadual, a.status,
          a.rekod_nilai, a.rekod_pemegang, a.rekod_tahun,
          tm.spesifikasi_alatan, tm.kod_rujukan_wa,
          tm.ringkasan_peraturan, tm.kod_dq_lazim
        FROM acara a
        LEFT JOIN LATERAL (
          SELECT spesifikasi_alatan, kod_rujukan_wa, ringkasan_peraturan, kod_dq_lazim
          FROM templat_acara_mssm t
          WHERE t.id = a.templat_id
             OR (LOWER(t.nama_acara) = LOWER(a.nama_acara) AND t.kategori = a.kategori)
             OR LOWER(t.nama_acara) = LOWER(a.nama_acara)
          ORDER BY (t.id = a.templat_id) DESC NULLS LAST, (t.kategori = a.kategori) DESC
          LIMIT 1
        ) tm ON true
        WHERE a.kejohanan_id = ${kejohananId}
        ORDER BY a.no_acara ASC
      `,
      sql`
        SELECT id, kod_kontinjen, nama, warna_hex
        FROM kontinjen
        WHERE kejohanan_id = ${kejohananId}
        ORDER BY kod_kontinjen ASC
      `,
      sql`
        SELECT
          at.id, at.kontinjen_id, at.nama_penuh, at.kategori, at.no_bib, at.kod_qr,
          k.nama AS nama_kontinjen, k.warna_hex
        FROM atlet at
        JOIN kontinjen k ON k.id = at.kontinjen_id
        WHERE at.kejohanan_id = ${kejohananId}
        ORDER BY at.kategori ASC, at.no_bib ASC
      `,
      sql`
        SELECT
          kp.id, kp.acara_id, kp.atlet_id, kp.kontinjen_id,
          kp.kedudukan, kp.catatan_nilai, kp.butiran_percubaan,
          kp.status_atlet, kp.kod_dq, kp.mata_diperoleh,
          kp.is_pecah_rekod, kp.disahkan,
          at.nama_penuh AS nama_atlet, at.no_bib,
          k.nama AS nama_kontinjen, k.warna_hex
        FROM keputusan kp
        JOIN kontinjen k ON k.id = kp.kontinjen_id
        LEFT JOIN atlet at ON at.id = kp.atlet_id
        WHERE kp.kejohanan_id = ${kejohananId}
        ORDER BY kp.kedudukan ASC NULLS LAST, kp.created_at DESC
      `,
    ]);

    return NextResponse.json({
      kejohanan,
      acaraList,
      kontinjenList,
      atletList,
      keputusanList,
    });
  } catch (err) {
    console.error('[API GET /api/hakim] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan data hakim.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kejohananRows = await sql`
      SELECT id, pin_hakim, pin_admin
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];
    if (pin !== kejohanan.pin_hakim && pin !== kejohanan.pin_admin) {
      return NextResponse.json({ error: 'PIN Hakim tidak sah.' }, { status: 401 });
    }

    if (action === 'semak_pin') {
      return NextResponse.json({ ok: true });
    }

    // 1. Tukar status acara (Panggilan / Berjalan / Semakan)
    if (action === 'tukar_status_acara') {
      const { acaraId, status } = body;
      await sql`
        UPDATE acara
        SET status = ${status}
        WHERE id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Status acara dikemas kini.' });
    }

    // 2. Simpan keputusan atlet/pasukan (Auto-kira kedudukan & mata)
    if (action === 'simpan_keputusan') {
      const {
        acaraId,
        atletId,
        kontinjenId,
        catatanNilai,
        butiranPercubaan = [],
        statusAtlet = 'OK',
        kodDq = null,
      } = body;

      const nilaiSah =
        statusAtlet === 'OK' && catatanNilai !== '' && catatanNilai !== null
          ? Number(catatanNilai)
          : null;

      // Elak rekod bertindih jika atlet sama sudah dimasukkan dalam acara ini
      if (atletId) {
        await sql`
          DELETE FROM keputusan
          WHERE acara_id = ${acaraId}
            AND atlet_id = ${atletId}
            AND disahkan = false
        `;
      }

      await sql`
        INSERT INTO keputusan (
          kejohanan_id, acara_id, atlet_id, kontinjen_id,
          catatan_nilai, butiran_percubaan, status_atlet, kod_dq, disahkan
        ) VALUES (
          ${kejohanan.id},
          ${acaraId},
          ${atletId || null},
          ${kontinjenId},
          ${nilaiSah},
          ${JSON.stringify(butiranPercubaan)}::jsonb,
          ${statusAtlet},
          ${statusAtlet === 'DQ' ? kodDq : null},
          false
        )
      `;

      // Tukar status acara kepada 'semakan' jika sebelum ini belum mula
      await sql`
        UPDATE acara
        SET status = CASE WHEN status IN ('belum_mula', 'panggilan') THEN 'berjalan' ELSE status END
        WHERE id = ${acaraId}
      `;

      await kiraSemulaKedudukanAcara(acaraId);

      return NextResponse.json({
        ok: true,
        mesej: 'Keputusan direkodkan & kedudukan disusun automatik (menunggu pengesahan Urus Setia).',
      });
    }

    // 3. Padam draf keputusan (sebelum disahkan Urus Setia)
    if (action === 'padam_keputusan') {
      const { keputusanId, acaraId } = body;
      await sql`
        DELETE FROM keputusan
        WHERE id = ${keputusanId}
          AND kejohanan_id = ${kejohanan.id}
          AND disahkan = false
      `;
      if (acaraId) {
        await kiraSemulaKedudukanAcara(acaraId);
      }
      return NextResponse.json({ ok: true, mesej: 'Draf keputusan dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API POST /api/hakim] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses permintaan hakim.' }, { status: 500 });
  }
}