import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

const HAD_AKSARA_IMEJ = 3_000_000;

function sahkanSumberImej(nilai: unknown): string | null {
  if (nilai === null || nilai === undefined || nilai === '') return null;
  const teks = String(nilai).trim();
  if (!teks) return null;
  if (teks.length > HAD_AKSARA_IMEJ) {
    throw new Error('Saiz fail melebihi had maksimum pelayan (2.2MB).');
  }
  if (
    !teks.startsWith('data:image/') &&
    !teks.startsWith('https://') &&
    !teks.startsWith('/')
  ) {
    throw new Error('Format sumber imej tidak sah.');
  }
  return teks;
}

// GET AWAM: Tarik logo, tandatangan & templat sijil mengikut ?kod=...
export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod')?.trim() || '';

    let rows = kod
      ? await sql`
          SELECT
            kod_url, nama_kejohanan, penganjur,
            logo_url, tandatangan_url, templat_sijil_url,
            COALESCE(warna_teks_templat, 'gelap') AS warna_teks_templat,
            COALESCE(templat_sembunyi_logo, false) AS templat_sembunyi_logo
          FROM kejohanan
          WHERE kod_url = ${kod}
          LIMIT 1
        `
      : [];

    if (rows.length === 0) {
      rows = await sql`
        SELECT
          kod_url, nama_kejohanan, penganjur,
          logo_url, tandatangan_url, templat_sijil_url,
          COALESCE(warna_teks_templat, 'gelap') AS warna_teks_templat,
          COALESCE(templat_sembunyi_logo, false) AS templat_sembunyi_logo
        FROM kejohanan
        ORDER BY (kod_url = 'demo-pitas') DESC, id ASC
        LIMIT 1
      `;
    }

    return NextResponse.json(
      { aset: rows[0] || null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[API GET /api/jenama] Ralat:', err);
    return NextResponse.json({ aset: null }, { status: 200 });
  }
}

// POST ADMIN: Muat senarai kejohanan & simpan/padam aset bucket
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT
        id, kod_url, nama_kejohanan, penganjur, lokasi,
        tarikh_mula, tarikh_tamat, nama_penandatangan, jawatan_penandatangan,
        pin_admin, logo_url, tandatangan_url, templat_sijil_url,
        COALESCE(warna_teks_templat, 'gelap') AS warna_teks_templat,
        COALESCE(templat_sembunyi_logo, false) AS templat_sembunyi_logo
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    if (pin !== kj.pin_admin) {
      return NextResponse.json(
        { error: 'PIN Admin tidak sah untuk mengurus aset jenama.' },
        { status: 401 }
      );
    }

    if (action === 'muat') {
      const senaraiKejohanan = await sql`
        SELECT kod_url, nama_kejohanan, penganjur
        FROM kejohanan
        ORDER BY (kod_url = 'demo-pitas') DESC, nama_kejohanan ASC
      `;

      return NextResponse.json({
        kejohanan: {
          kod_url: kj.kod_url,
          nama_kejohanan: kj.nama_kejohanan,
          penganjur: kj.penganjur,
          lokasi: kj.lokasi,
          tarikh_mula: kj.tarikh_mula,
          tarikh_tamat: kj.tarikh_tamat,
          nama_penandatangan: kj.nama_penandatangan,
          jawatan_penandatangan: kj.jawatan_penandatangan,
          logo_url: kj.logo_url,
          tandatangan_url: kj.tandatangan_url,
          templat_sijil_url: kj.templat_sijil_url,
          warna_teks_templat: kj.warna_teks_templat,
          templat_sembunyi_logo: kj.templat_sembunyi_logo,
        },
        senaraiKejohanan,
      });
    }

    if (action === 'simpan') {
      const logoSah = sahkanSumberImej(body.logo_url);
      const tandatanganSah = sahkanSumberImej(body.tandatangan_url);
      const templatSah = sahkanSumberImej(body.templat_sijil_url);
      const warnaTeks = body.warna_teks_templat === 'cerah' ? 'cerah' : 'gelap';
      const sembunyiLogo = Boolean(body.templat_sembunyi_logo);

      await sql`
        UPDATE kejohanan
        SET
          logo_url = ${logoSah},
          tandatangan_url = ${tandatanganSah},
          templat_sijil_url = ${templatSah},
          warna_teks_templat = ${warnaTeks},
          templat_sembunyi_logo = ${sembunyiLogo}
        WHERE id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Aset jenama (${kj.nama_kejohanan}) berjaya dikemas kini ke semua modul dan cetakan!`,
      });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API POST /api/jenama] Ralat:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan aset jenama kejohanan.',
      },
      { status: 500 }
    );
  }
}