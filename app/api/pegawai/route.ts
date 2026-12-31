import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { janaPinHarian } from '@/lib/pinHarian';

function lindungiNoKp(kp: string | null) {
  if (!kp) return '';
  const bersih = kp.trim();
  if (bersih.length < 6) return '******';
  return `${bersih.slice(0, 6)}-**-**${bersih.slice(-2)}`;
}

export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod') || 'demo-pitas';
    const q = (req.nextUrl.searchParams.get('q') || '').trim();

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, penganjur, lokasi, tarikh_mula, tarikh_tamat
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    const corak = `%${q}%`;

    const rows = q
      ? await sql`
          SELECT
            id, nama_penuh, no_kp, sekolah_organisasi,
            hari_bertugas, sesi, jawatankuasa_stesen, peranan,
            hadir_checkin, masa_checkin, diganti_oleh, jam_bertugas, catatan
          FROM pegawai_bertugas
          WHERE kejohanan_id = ${kj.id}
            AND (
              nama_penuh ILIKE ${corak}
              OR sekolah_organisasi ILIKE ${corak}
              OR jawatankuasa_stesen ILIKE ${corak}
            )
          ORDER BY jawatankuasa_stesen ASC, nama_penuh ASC
          LIMIT 80
        `
      : await sql`
          SELECT
            id, nama_penuh, no_kp, sekolah_organisasi,
            hari_bertugas, sesi, jawatankuasa_stesen, peranan,
            hadir_checkin, masa_checkin, diganti_oleh, jam_bertugas, catatan
          FROM pegawai_bertugas
          WHERE kejohanan_id = ${kj.id}
          ORDER BY
            jawatankuasa_stesen ASC,
            CASE peranan WHEN 'Ketua' THEN 1 WHEN 'Penolong Ketua' THEN 2 ELSE 3 END,
            nama_penuh ASC
          LIMIT 120
        `;

    const pegawaiList = rows.map((r) => ({
      ...r,
      no_kp_bertutup: lindungiNoKp(r.no_kp),
      no_kp: undefined,
    }));

    return NextResponse.json({ kejohanan: kj, pegawaiList });
  } catch (err) {
    console.error('[API GET /api/pegawai] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan portal pegawai.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pegawaiId, pinHarian, catatan = '' } = body;

    if (!pegawaiId || !pinHarian?.trim()) {
      return NextResponse.json(
        { error: 'Sila masukkan 4-digit PIN Harian hari ini untuk mengesahkan kehadiran.' },
        { status: 400 }
      );
    }

    const kjRows = await sql`
      SELECT id, pin_hakim, pin_admin
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    const pinHariIni = janaPinHarian(String(kj.id), String(kj.pin_hakim || '2027'));

    if (pinHarian.trim() !== pinHariIni && pinHarian.trim() !== kj.pin_admin) {
      return NextResponse.json(
        {
          error:
            'PIN Harian tidak sah atau sudah tamat tempoh. Sila semak PIN baharu hari ini di papan maklumat Urus Setia padang.',
        },
        { status: 401 }
      );
    }

    const updated = await sql`
      UPDATE pegawai_bertugas
      SET
        hadir_checkin = true,
        masa_checkin = now(),
        catatan = COALESCE(NULLIF(${catatan.trim()}, ''), catatan)
      WHERE id = ${pegawaiId} AND kejohanan_id = ${kj.id}
      RETURNING id, nama_penuh, jawatankuasa_stesen, masa_checkin
    `;

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Rekod pegawai tidak ditemui.' }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      pegawai: updated[0],
      mesej: `Terima kasih ${updated[0].nama_penuh}! Kehadiran anda di stesen ${updated[0].jawatankuasa_stesen} telah direkodkan.`,
    });
  } catch (err) {
    console.error('[API POST /api/pegawai] Ralat:', err);
    return NextResponse.json({ error: 'Gagal merekodkan lapor diri.' }, { status: 500 });
  }
}