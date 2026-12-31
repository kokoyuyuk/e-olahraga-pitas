import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod') || 'demo-pitas';
    const idsParam = req.nextUrl.searchParams.get('ids') || '';

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, penganjur, lokasi
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];

    const [acaraList, kontinjenList] = await Promise.all([
      sql`
        SELECT
          a.id, a.no_acara, a.nama_acara, a.kategori, a.peringkat_pusingan, a.status,
          (
            SELECT MAX(kp.disahkan_pada)
            FROM keputusan kp
            WHERE kp.acara_id = a.id AND kp.disahkan = true
          ) AS masa_disahkan
        FROM acara a
        WHERE a.kejohanan_id = ${kj.id}
        ORDER BY a.no_acara ASC
      `,
      sql`
        SELECT id, kod_kontinjen, nama, warna_hex
        FROM kontinjen
        WHERE kejohanan_id = ${kj.id}
        ORDER BY kod_kontinjen ASC
      `,
    ]);

    const senaraiIdSah = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter((s) => UUID_REGEX.test(s))
      .slice(0, 15);

    let tiketSaya: Record<string, unknown>[] = [];
    if (senaraiIdSah.length > 0) {
      tiketSaya = await sql`
        SELECT
          ab.id, ab.jenis, ab.keutamaan, ab.lokasi_stesen, ab.tajuk, ab.butiran,
          ab.dalam_tempoh_30m, ab.wang_pertaruhan_status,
          ab.no_resit, ab.jumlah_pertaruhan, ab.kaedah_bayaran, ab.masa_bayaran,
          ab.status_tiket, ab.keputusan_rasmi, ab.tindakan_oleh,
          ab.created_at, ab.selesai_pada,
          a.no_acara, a.nama_acara, a.kategori
        FROM aduan_bantahan ab
        LEFT JOIN acara a ON a.id = ab.acara_id
        WHERE ab.kejohanan_id = ${kj.id}
          AND ab.id = ANY(${senaraiIdSah}::uuid[])
        ORDER BY ab.created_at DESC
      `;
    }

    return NextResponse.json({
      kejohanan: kj,
      acaraList,
      kontinjenList,
      tiketSaya,
      masaPelayan: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[API GET /api/lapor] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan portal laporan.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      kod = 'demo-pitas',
      jenis,
      keutamaan = 'biasa',
      acaraId = null,
      kontinjenId = null,
      namaPelapor,
      perananPelapor = 'Pegawai / Pengurus',
      noTelefon = '',
      lokasiStesen,
      tajuk,
      butiran,
    } = body;

    if (!['sos_perubatan', 'bantahan_teknikal', 'aduan_logistik'].includes(jenis)) {
      return NextResponse.json({ error: 'Jenis laporan tidak sah.' }, { status: 400 });
    }

    if (!namaPelapor?.trim() || !lokasiStesen?.trim() || !tajuk?.trim() || !butiran?.trim()) {
      return NextResponse.json(
        { error: 'Nama pelapor, lokasi/stesen, tajuk, dan butiran wajib diisi.' },
        { status: 400 }
      );
    }

    const kjRows = await sql`
      SELECT id FROM kejohanan WHERE kod_url = ${kod} LIMIT 1
    `;
    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }
    const kejohananId = kjRows[0].id;

    let dalamTempoh30m: boolean | null = null;
    const keutamaanFinal: 'kritikal' | 'tinggi' | 'biasa' =
      jenis === 'sos_perubatan'
        ? 'kritikal'
        : jenis === 'bantahan_teknikal'
          ? 'tinggi'
          : keutamaan === 'tinggi'
            ? 'tinggi'
            : 'biasa';

    const statusPertaruhan =
      jenis === 'bantahan_teknikal' ? 'belum_bayar' : 'tidak_berkaitan';

    const acaraSahId = acaraId && UUID_REGEX.test(acaraId) ? acaraId : null;
    const kontinjenSahId = kontinjenId && UUID_REGEX.test(kontinjenId) ? kontinjenId : null;

    if (jenis === 'bantahan_teknikal') {
      if (acaraSahId) {
        const sahRows = await sql`
          SELECT MAX(disahkan_pada) AS masa_sah
          FROM keputusan
          WHERE acara_id = ${acaraSahId} AND disahkan = true
        `;
        const masaSah = sahRows[0]?.masa_sah;
        if (masaSah) {
          const bezaMinit = (Date.now() - new Date(masaSah).getTime()) / 60000;
          dalamTempoh30m = bezaMinit <= 30;
        } else {
          dalamTempoh30m = true;
        }
      } else {
        dalamTempoh30m = true;
      }
    }

    const inserted = await sql`
      INSERT INTO aduan_bantahan (
        kejohanan_id, jenis, keutamaan, acara_id, kontinjen_id,
        nama_pelapor, peranan_pelapor, no_telefon, lokasi_stesen,
        tajuk, butiran, dalam_tempoh_30m, wang_pertaruhan_status, status_tiket
      ) VALUES (
        ${kejohananId},
        ${jenis},
        ${keutamaanFinal},
        ${acaraSahId},
        ${kontinjenSahId},
        ${namaPelapor.trim()},
        ${perananPelapor.trim() || 'Pegawai / Pengurus'},
        ${noTelefon.trim() || null},
        ${lokasiStesen.trim()},
        ${tajuk.trim()},
        ${butiran.trim()},
        ${dalamTempoh30m},
        ${statusPertaruhan},
        'baharu'
      )
      RETURNING id, created_at, dalam_tempoh_30m
    `;

    const rekod = inserted[0];
    const kodTiket = String(rekod.id).slice(0, 6).toUpperCase();

    return NextResponse.json({
      ok: true,
      id: rekod.id,
      kodTiket,
      dalamTempoh30m: rekod.dalam_tempoh_30m,
      mesej:
        jenis === 'sos_perubatan'
          ? `AMARAN SOS (#${kodTiket}) DIHANTAR! Bilik Kawalan & pasukan perubatan telah dimaklumkan serta-merta.`
          : jenis === 'bantahan_teknikal'
            ? `Bantahan Rasmi (#${kodTiket}) direkodkan. Sila buat bayaran pertaruhan kepada Bendahari/Urus Setia untuk menerima Resit Rasmi Digital.`
            : `Aduan Logistik (#${kodTiket}) berjaya dihantar ke Bilik Kawalan Urus Setia.`,
    });
  } catch (err) {
    console.error('[API POST /api/lapor] Ralat:', err);
    return NextResponse.json({ error: 'Gagal menghantar laporan.' }, { status: 500 });
  }
}