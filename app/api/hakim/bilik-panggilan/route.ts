import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kejohananRows = await sql`
      SELECT id, nama_kejohanan, kod_url, pin_hakim, pin_admin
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

    // 1. Muat data acara, atlet & senarai pendaftaran bilik panggilan
    if (action === 'muat_data') {
      const [acaraList, atletList, senaraiPanggilan] = await Promise.all([
        sql`
          SELECT id, no_acara, nama_acara, kategori, peringkat_pusingan, status
          FROM acara
          WHERE kejohanan_id = ${kejohanan.id}
          ORDER BY no_acara ASC
        `,
        sql`
          SELECT
            at.id, at.nama_penuh, at.kategori, at.no_bib, at.kod_qr,
            k.nama AS nama_kontinjen, k.warna_hex
          FROM atlet at
          JOIN kontinjen k ON k.id = at.kontinjen_id
          WHERE at.kejohanan_id = ${kejohanan.id}
          ORDER BY at.kategori ASC, at.no_bib ASC
        `,
        sql`
          SELECT
            pa.id, pa.acara_id, pa.atlet_id, pa.no_saringan, pa.no_lorong_atau_giliran,
            pa.hadir_bilik_panggilan, pa.masa_checkin,
            at.nama_penuh, at.kategori, at.no_bib, at.kod_qr,
            k.nama AS nama_kontinjen, k.warna_hex
          FROM pendaftaran_acara pa
          JOIN atlet at ON at.id = pa.atlet_id
          JOIN kontinjen k ON k.id = pa.kontinjen_id
          WHERE at.kejohanan_id = ${kejohanan.id}
          ORDER BY pa.hadir_bilik_panggilan DESC, pa.no_lorong_atau_giliran ASC NULLS LAST, at.no_bib ASC
        `,
      ]);

      return NextResponse.json({
        kejohanan: {
          id: kejohanan.id,
          nama_kejohanan: kejohanan.nama_kejohanan,
          kod_url: kejohanan.kod_url,
        },
        acaraList,
        atletList,
        senaraiPanggilan,
      });
    }

    // 2. Imbas Gelang QR / No. Bib untuk Check-In Bilik Panggilan
    if (action === 'imbas_checkin') {
      const { acaraId, kodImbas } = body as { acaraId: string; kodImbas: string };
      const carian = (kodImbas || '').trim();
      if (!acaraId || !carian) {
        return NextResponse.json({ error: 'Acara dan kod QR diperlukan.' }, { status: 400 });
      }

      // Cari atlet berdasarkan kod_qr ATAU no_bib (memudahkan sandaran di padang)
      const atletRows = await sql`
        SELECT
          at.id, at.kontinjen_id, at.nama_penuh, at.kategori, at.no_bib, at.kod_qr,
          k.nama AS nama_kontinjen, k.warna_hex
        FROM atlet at
        JOIN kontinjen k ON k.id = at.kontinjen_id
        WHERE at.kejohanan_id = ${kejohanan.id}
          AND (LOWER(at.kod_qr) = LOWER(${carian}) OR LOWER(at.no_bib) = LOWER(${carian}))
        LIMIT 1
      `;

      if (atletRows.length === 0) {
        return NextResponse.json({
          statusImbas: 'tidak_ditemui',
          mesej: `Kod "${carian}" tidak berdaftar pada mana-mana atlet. Sila buat Padanan Gelang (Scan-to-Bind) terlebih dahulu.`,
        });
      }

      const atlet = atletRows[0];

      const acaraRows = await sql`
        SELECT id, no_acara, nama_acara, kategori
        FROM acara
        WHERE id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
        LIMIT 1
      `;
      if (acaraRows.length === 0) {
        return NextResponse.json({ error: 'Acara tidak ditemui.' }, { status: 404 });
      }
      const acara = acaraRows[0];

      // Semak pendaftaran acara sedia ada
      const paRows = await sql`
        SELECT id, no_saringan, no_lorong_atau_giliran, hadir_bilik_panggilan
        FROM pendaftaran_acara
        WHERE acara_id = ${acaraId} AND atlet_id = ${atlet.id}
        LIMIT 1
      `;

      if (paRows.length > 0) {
        await sql`
          UPDATE pendaftaran_acara
          SET hadir_bilik_panggilan = true, masa_checkin = now()
          WHERE id = ${paRows[0].id}
        `;
        return NextResponse.json({
          statusImbas: 'sah_hadir',
          atlet,
          pendaftaran: paRows[0],
          mesej: `SAH HADIR! ${atlet.nama_penuh} (${atlet.no_bib}) disahkan melapor diri untuk [${acara.no_acara}] ${acara.nama_acara}.`,
        });
      }

      // Jika belum ada dalam pendaftaran_acara — semak kesesuaian kategori umur
      if (acara.kategori !== 'TERBUKA' && atlet.kategori !== acara.kategori) {
        return NextResponse.json({
          statusImbas: 'salah_kategori',
          atlet,
          mesej: `AMARAN SALAH KATEGORI! ${atlet.nama_penuh} ialah kategori ${atlet.kategori}, tetapi acara ini untuk ${acara.kategori}.`,
        });
      }

      return NextResponse.json({
        statusImbas: 'belum_daftar_acara',
        atlet,
        mesej: `${atlet.nama_penuh} (${atlet.kategori}) sah berdaftar dalam kejohanan tetapi belum disenaraikan dalam acara [${acara.no_acara}] ${acara.nama_acara}.`,
      });
    }

    // 3. Daftar & Check-In Terus (Untuk kes gantian kecemasan / walk-in yang diluluskan hakim)
    if (action === 'daftar_dan_checkin') {
      const { acaraId, atletId } = body;
      const atletRows = await sql`
        SELECT id, kontinjen_id, nama_penuh, no_bib
        FROM atlet
        WHERE id = ${atletId} AND kejohanan_id = ${kejohanan.id}
        LIMIT 1
      `;
      if (atletRows.length === 0) {
        return NextResponse.json({ error: 'Atlet tidak ditemui.' }, { status: 404 });
      }
      const atlet = atletRows[0];

      // Kira giliran lorong seterusnya
      const countRows = await sql`
        SELECT COALESCE(MAX(no_lorong_atau_giliran), 0)::int AS max_lorong
        FROM pendaftaran_acara
        WHERE acara_id = ${acaraId}
      `;
      const lorongBaharu = (countRows[0]?.max_lorong || 0) + 1;

      await sql`
        INSERT INTO pendaftaran_acara (
          acara_id, atlet_id, kontinjen_id, no_saringan, no_lorong_atau_giliran,
          hadir_bilik_panggilan, masa_checkin
        ) VALUES (
          ${acaraId}, ${atlet.id}, ${atlet.kontinjen_id}, 1, ${lorongBaharu}, true, now()
        )
        ON CONFLICT (acara_id, atlet_id)
        DO UPDATE SET hadir_bilik_panggilan = true, masa_checkin = now()
      `;

      return NextResponse.json({
        ok: true,
        mesej: `${atlet.nama_penuh} (${atlet.no_bib}) didaftarkan ke Lorong/Giliran ${lorongBaharu} dan disahkan HADIR.`,
      });
    }

    // 4. Padanan Gelang QR Tyvek (Scan-to-Bind)
    if (action === 'padan_gelang_qr') {
      const { atletId, kodQr } = body as { atletId: string; kodQr: string };
      const qrBersih = (kodQr || '').trim();
      if (!atletId || !qrBersih) {
        return NextResponse.json({ error: 'Pilih atlet dan imbas kod gelang QR.' }, { status: 400 });
      }

      try {
        await sql`
          UPDATE atlet
          SET kod_qr = ${qrBersih}
          WHERE id = ${atletId} AND kejohanan_id = ${kejohanan.id}
        `;
      } catch (dbErr: unknown) {
        const msg = dbErr instanceof Error ? dbErr.message : '';
        if (msg.includes('atlet_kod_qr_key')) {
          return NextResponse.json(
            { error: `Gelang QR "${qrBersih}" sudah dipadankan kepada atlet lain!` },
            { status: 409 }
          );
        }
        throw dbErr;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Gelang QR "${qrBersih}" berjaya dipadankan (Scan-to-Bind).`,
      });
    }

    // 5. Tukar status hadir manual pada senarai semak
    if (action === 'toggle_hadir') {
      const { pendaftaranId, hadir } = body;
      await sql`
        UPDATE pendaftaran_acara
        SET hadir_bilik_panggilan = ${Boolean(hadir)},
            masa_checkin = ${hadir ? new Date().toISOString() : null}
        WHERE id = ${pendaftaranId}
      `;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Tindakan tidak sah.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/hakim/bilik-panggilan] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses Bilik Panggilan.' }, { status: 500 });
  }
}