import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod') || 'demo-pitas';

    const kejohananRows = await sql`
      SELECT id, nama_kejohanan, kod_url, peringkat, penganjur, lokasi, status_pendaftaran
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];
    const kejohananId = kejohanan.id;

    const [keputusanSemua, acaraSemua, pengumumanSemua] = await Promise.all([
      sql`
        SELECT
          kp.id, kp.acara_id, kp.kedudukan, kp.catatan_nilai,
          kp.status_atlet, kp.kod_dq, kp.mata_diperoleh,
          kp.is_pecah_rekod, kp.disahkan, kp.disahkan_pada,
          a.no_acara, a.nama_acara, a.kategori, a.unit, a.peringkat_pusingan,
          a.rekod_nilai AS rekod_lama_nilai,
          at.nama_penuh AS nama_atlet, at.no_bib,
          k.nama AS nama_kontinjen, k.warna_hex
        FROM keputusan kp
        JOIN acara a ON a.id = kp.acara_id
        JOIN kontinjen k ON k.id = kp.kontinjen_id
        LEFT JOIN atlet at ON at.id = kp.atlet_id
        WHERE kp.kejohanan_id = ${kejohananId}
        ORDER BY kp.disahkan ASC, a.no_acara ASC, kp.kedudukan ASC NULLS LAST
      `,
      sql`
        SELECT id, no_acara, nama_acara, kategori, peringkat_pusingan, status, rekod_nilai, unit
        FROM acara
        WHERE kejohanan_id = ${kejohananId}
        ORDER BY no_acara ASC
      `,
      sql`
        SELECT id, tajuk, mesej, jenis, papar_di_ticker, papar_skrin_penuh, aktif, created_at
        FROM pengumuman
        WHERE kejohanan_id = ${kejohananId}
        ORDER BY created_at DESC
        LIMIT 25
      `,
    ]);

    return NextResponse.json({
      kejohanan,
      keputusanSemua,
      acaraSemua,
      pengumumanSemua,
    });
  } catch (err) {
    console.error('[API GET /api/admin] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan data Urus Setia.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kejohananRows = await sql`
      SELECT id, pin_admin
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];
    if (pin !== kejohanan.pin_admin) {
      return NextResponse.json({ error: 'PIN Urus Setia (Admin) tidak sah.' }, { status: 401 });
    }

    if (action === 'semak_pin') {
      return NextResponse.json({ ok: true });
    }

    // 1. Sahkan semua keputusan bagi satu acara & auto-cetus Breaking Alert jika Pecah Rekod!
    if (action === 'sahkan_acara') {
      const { acaraId } = body;

      await sql`
        UPDATE keputusan
        SET disahkan = true, disahkan_pada = now()
        WHERE acara_id = ${acaraId}
          AND kejohanan_id = ${kejohanan.id}
          AND disahkan = false
      `;

      await sql`
        UPDATE acara
        SET status = 'selesai'
        WHERE id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
      `;

      // Semak sama ada wujud rekod yang baru dipecahkan dalam acara ini
      const pecahRekodRows = await sql`
        SELECT
          kp.catatan_nilai,
          a.nama_acara, a.kategori, a.unit, a.rekod_nilai AS rekod_lama,
          at.nama_penuh AS nama_atlet,
          k.nama AS nama_kontinjen
        FROM keputusan kp
        JOIN acara a ON a.id = kp.acara_id
        JOIN kontinjen k ON k.id = kp.kontinjen_id
        LEFT JOIN atlet at ON at.id = kp.atlet_id
        WHERE kp.acara_id = ${acaraId}
          AND kp.disahkan = true
          AND kp.is_pecah_rekod = true
      `;

      for (const r of pecahRekodRows) {
        const unitLabel = r.unit === 'saat' ? 's' : r.unit === 'meter' ? 'm' : ' mata';
        const namaPemenang = r.nama_atlet || r.nama_kontinjen;
        const tajuk = `PECAH REKOD ${r.nama_acara.toUpperCase()} (${r.kategori})!`;
        const mesej = `${namaPemenang} (${r.nama_kontinjen}) mencatat ${Number(r.catatan_nilai).toFixed(2)}${unitLabel} — memadam rekod lama ${Number(r.rekod_lama).toFixed(2)}${unitLabel}!`;

        await sql`
          INSERT INTO pengumuman (
            kejohanan_id, tajuk, mesej, jenis, papar_di_ticker, papar_skrin_penuh, aktif
          ) VALUES (
            ${kejohanan.id}, ${tajuk}, ${mesej}, 'pecah_rekod', true, true, true
          )
        `;
      }

      return NextResponse.json({
        ok: true,
        pecahRekodCount: pecahRekodRows.length,
        mesej:
          pecahRekodRows.length > 0
            ? `Disahkan! ${pecahRekodRows.length} Pecah Rekod dikesan dan disiarkan ke Skrin Besar!`
            : 'Keputusan acara disahkan dan papan pingat dikemas kini secara langsung.',
      });
    }

    // 2. Tarik balik pengesahan jika berlaku bantahan teknikal
    if (action === 'tarik_pengesahan') {
      const { acaraId } = body;
      await sql`
        UPDATE keputusan
        SET disahkan = false, disahkan_pada = NULL
        WHERE acara_id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
      `;
      await sql`
        UPDATE acara
        SET status = 'semakan'
        WHERE id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
      `;
      return NextResponse.json({
        ok: true,
        mesej: 'Pengesahan ditarik balik ke status semakan dan papan pingat dilaras semula.',
      });
    }

    // 3. Hantar Pengumuman / Panggilan Bilik Panggilan / Kecemasan
    if (action === 'hantar_pengumuman') {
      const {
        tajuk,
        mesej,
        jenis = 'info_umum',
        paparDiTicker = true,
        paparSkrinPenuh = false,
      } = body;

      if (!tajuk?.trim() || !mesej?.trim()) {
        return NextResponse.json({ error: 'Tajuk dan mesej wajib diisi.' }, { status: 400 });
      }

      await sql`
        INSERT INTO pengumuman (
          kejohanan_id, tajuk, mesej, jenis, papar_di_ticker, papar_skrin_penuh, aktif
        ) VALUES (
          ${kejohanan.id},
          ${tajuk.trim()},
          ${mesej.trim()},
          ${jenis},
          ${Boolean(paparDiTicker)},
          ${Boolean(paparSkrinPenuh)},
          true
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: paparSkrinPenuh
          ? 'Pengumuman & Breaking Alert Skrin Penuh dihantar!'
          : 'Pengumuman dihantar ke Live Ticker.',
      });
    }

    // 4. Padam / Nyahaktifkan pengumuman
    if (action === 'nyahaktif_pengumuman') {
      const { pengumumanId } = body;
      await sql`
        UPDATE pengumuman
        SET aktif = false
        WHERE id = ${pengumumanId} AND kejohanan_id = ${kejohanan.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Pengumuman dikeluarkan daripada siaran.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API POST /api/admin] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses tindakan Urus Setia.' }, { status: 500 });
  }
}