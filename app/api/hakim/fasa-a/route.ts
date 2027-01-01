import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

const STATUS_CALL_SAH = new Set(['HADIR', 'BELUM_LAPOR', 'DNS']);
const STATUS_WA_SAH = new Set(['OK', 'DNS', 'DNF', 'DQ', 'NM']);
const JENIS_SAH = new Set(['balapan', 'padang_jarak', 'lompat_tinggi']);

async function pastikanJadualDanDemo(kod: string) {
  await sql`
    CREATE TABLE IF NOT EXISTS penghakiman_fasa_a_rekod (
      id SERIAL PRIMARY KEY,
      kod_kejohanan TEXT NOT NULL DEFAULT 'demo-pitas',
      kod_acara TEXT NOT NULL,
      nama_acara TEXT NOT NULL,
      jenis_acara TEXT NOT NULL DEFAULT 'balapan',
      lorong_giliran INT NOT NULL DEFAULT 1,
      no_bib TEXT NOT NULL,
      nama_atlet TEXT NOT NULL,
      kontinjen TEXT NOT NULL,
      status_call_room TEXT NOT NULL DEFAULT 'BELUM_LAPOR',
      status_wa TEXT NOT NULL DEFAULT 'OK',
      kod_dq TEXT NOT NULL DEFAULT '',
      catatan TEXT NOT NULL DEFAULT '',
      dikemas_kini_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (kod_kejohanan, kod_acara, no_bib)
    )
  `;

  const kiraan = await sql`
    SELECT COUNT(*)::int AS bil
    FROM penghakiman_fasa_a_rekod
    WHERE kod_kejohanan = ${kod}
  `;

  if ((Number(kiraan[0]?.bil) || 0) === 0) {
    const contoh = [
      // Acara 1: Balapan 100m L18 Akhir
      ['100M-L18-AKHIR', '100m Lelaki 18 (Akhir)', 'balapan', 1, 'L101', 'MOHD FARHAN RAZAK', 'SMK PITAS II', 'HADIR', 'OK', '', ''],
      ['100M-L18-AKHIR', '100m Lelaki 18 (Akhir)', 'balapan', 2, 'L102', 'DANIEL HAKIMI JUSOH', 'SMK PINGGAN-PINGGAN', 'HADIR', 'OK', '', ''],
      ['100M-L18-AKHIR', '100m Lelaki 18 (Akhir)', 'balapan', 3, 'L103', 'RYAN JOSHUA ALFRED', 'SMK KANIBONGAN', 'HADIR', 'OK', '', ''],
      ['100M-L18-AKHIR', '100m Lelaki 18 (Akhir)', 'balapan', 4, 'L104', 'AMIRUL AIMAN ZAINAL', 'SMK PITAS', 'HADIR', 'OK', '', ''],
      ['100M-L18-AKHIR', '100m Lelaki 18 (Akhir)', 'balapan', 5, 'L105', 'SYAFIQ IKHWAN HAMID', 'SMK BONGKOL', 'BELUM_LAPOR', 'OK', '', ''],
      ['100M-L18-AKHIR', '100m Lelaki 18 (Akhir)', 'balapan', 6, 'L106', 'KEVIN MARKUS LING', 'SMK TELAGA', 'DNS', 'DNS', '', ''],
      // Acara 2: Padang Jarak (Lompat Jauh P18)
      ['LJ-P18-AKHIR', 'Lompat Jauh Perempuan 18 (Akhir)', 'padang_jarak', 1, 'P201', 'AISYAH HUMAIRA', 'SMK PINGGAN-PINGGAN', 'HADIR', 'OK', '', '4.92'],
      ['LJ-P18-AKHIR', 'Lompat Jauh Perempuan 18 (Akhir)', 'padang_jarak', 2, 'P202', 'NUR ALYA MAISARAH', 'SMK PITAS', 'HADIR', 'OK', '', '4.78'],
      ['LJ-P18-AKHIR', 'Lompat Jauh Perempuan 18 (Akhir)', 'padang_jarak', 3, 'P203', 'CLARA JESSICA PETER', 'SMK KANIBONGAN', 'HADIR', 'OK', '', ''],
      ['LJ-P18-AKHIR', 'Lompat Jauh Perempuan 18 (Akhir)', 'padang_jarak', 4, 'P204', 'SITI NURBALQIS', 'SMK PITAS II', 'BELUM_LAPOR', 'OK', '', ''],
      ['LJ-P18-AKHIR', 'Lompat Jauh Perempuan 18 (Akhir)', 'padang_jarak', 5, 'P205', 'VELMA GRACE LUKAS', 'SMK BONGKOL', 'DNS', 'DNS', '', ''],
      // Acara 3: Lompat Tinggi L15
      ['LT-L15-AKHIR', 'Lompat Tinggi Lelaki 15 (Akhir)', 'lompat_tinggi', 1, 'L301', 'HAZIQ DANISH', 'SMK PITAS', 'HADIR', 'OK', '', '1.68'],
      ['LT-L15-AKHIR', 'Lompat Tinggi Lelaki 15 (Akhir)', 'lompat_tinggi', 2, 'L302', 'BRANDON RAYMOND', 'SMK PINGGAN-PINGGAN', 'HADIR', 'OK', '', '1.64'],
      ['LT-L15-AKHIR', 'Lompat Tinggi Lelaki 15 (Akhir)', 'lompat_tinggi', 3, 'L303', 'ARIF MUQRI', 'SMK TELAGA', 'HADIR', 'OK', '', ''],
      ['LT-L15-AKHIR', 'Lompat Tinggi Lelaki 15 (Akhir)', 'lompat_tinggi', 4, 'L304', 'EDDIE JASON', 'SMK KANIBONGAN', 'BELUM_LAPOR', 'OK', '', ''],
    ] as const;

    for (const r of contoh) {
      await sql`
        INSERT INTO penghakiman_fasa_a_rekod (
          kod_kejohanan, kod_acara, nama_acara, jenis_acara,
          lorong_giliran, no_bib, nama_atlet, kontinjen,
          status_call_room, status_wa, kod_dq, catatan
        ) VALUES (
          ${kod}, ${r[0]}, ${r[1]}, ${r[2]},
          ${r[3]}, ${r[4]}, ${r[5]}, ${r[6]},
          ${r[7]}, ${r[8]}, ${r[9]}, ${r[10]}
        )
        ON CONFLICT (kod_kejohanan, kod_acara, no_bib) DO NOTHING
      `;
    }
  }
}

export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod')?.trim() || 'demo-pitas';
    const kodAcaraDiminta = req.nextUrl.searchParams.get('kod_acara')?.trim() || '';

    await pastikanJadualDanDemo(kod);

    const senaraiAcara = await sql`
      SELECT
        kod_acara,
        MAX(nama_acara) AS nama_acara,
        MAX(jenis_acara) AS jenis_acara,
        COUNT(*)::int AS jumlah_atlet,
        COUNT(*) FILTER (WHERE status_call_room = 'HADIR' AND status_wa <> 'DNS')::int AS bil_hadir
      FROM penghakiman_fasa_a_rekod
      WHERE kod_kejohanan = ${kod}
      GROUP BY kod_acara
      ORDER BY MAX(jenis_acara) ASC, kod_acara ASC
    `;

    const kodAcaraAktif =
      kodAcaraDiminta || (senaraiAcara[0]?.kod_acara ? String(senaraiAcara[0].kod_acara) : '');

    const peserta = kodAcaraAktif
      ? await sql`
          SELECT
            id::text AS id,
            kod_acara,
            nama_acara,
            jenis_acara,
            lorong_giliran,
            no_bib,
            nama_atlet,
            kontinjen,
            status_call_room,
            status_wa,
            kod_dq,
            catatan,
            dikemas_kini_pada
          FROM penghakiman_fasa_a_rekod
          WHERE kod_kejohanan = ${kod} AND kod_acara = ${kodAcaraAktif}
          ORDER BY lorong_giliran ASC, no_bib ASC
        `
      : [];

    return NextResponse.json(
      {
        kod_kejohanan: kod,
        kod_acara_aktif: kodAcaraAktif,
        senarai_acara: senaraiAcara,
        peserta,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[API GET /api/hakim/fasa-a] Ralat:', err);
    return NextResponse.json(
      { error: 'Gagal memuatkan Start List penghakiman Fasa A.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const kod = String(body.kod || 'demo-pitas').trim();
    const action = String(body.action || '');

    await pastikanJadualDanDemo(kod);

    if (action === 'simpan_semua') {
      const senarai = Array.isArray(body.peserta) ? body.peserta : [];
      if (senarai.length === 0) {
        return NextResponse.json({ error: 'Tiada rekod atlet untuk disimpan.' }, { status: 400 });
      }

      for (const item of senarai) {
        const idNum = Number(item.id);
        if (!Number.isFinite(idNum)) continue;

        const statusCall = STATUS_CALL_SAH.has(String(item.status_call_room))
          ? String(item.status_call_room)
          : 'BELUM_LAPOR';
        const statusWa = STATUS_WA_SAH.has(String(item.status_wa))
          ? String(item.status_wa)
          : 'OK';
        const kodDq = statusWa === 'DQ' ? String(item.kod_dq || 'TR 16.8').trim() : '';
        const catatan = statusWa === 'OK' ? String(item.catatan || '').trim() : '';

        await sql`
          UPDATE penghakiman_fasa_a_rekod
          SET
            status_call_room = ${statusCall},
            status_wa = ${statusWa},
            kod_dq = ${kodDq},
            catatan = ${catatan},
            dikemas_kini_pada = NOW()
          WHERE id = ${idNum} AND kod_kejohanan = ${kod}
        `;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Berjaya menyimpan keputusan rasmi bagi ${senarai.length} atlet ke pangkalan data Neon.`,
      });
    }

    if (action === 'import_startlist') {
      const namaAcara = String(body.nama_acara || '').trim();
      const jenisAcara = JENIS_SAH.has(String(body.jenis_acara))
        ? String(body.jenis_acara)
        : 'balapan';
      const teksBaris = String(body.teks_csv || '').trim();

      if (!namaAcara || !teksBaris) {
        return NextResponse.json(
          { error: 'Sila isi Nama Acara dan sekurang-kurangnya satu baris atlet.' },
          { status: 400 }
        );
      }

      const kodAcara = namaAcara
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);

      const baris = teksBaris
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter(Boolean);

      let berjaya = 0;
      for (let i = 0; i < baris.length; i++) {
        const bahagian = baris[i].split(/[,;\t|]+/).map((s) => s.trim());
        const noBib = (bahagian[0] || `B${i + 1}`).toUpperCase();
        const namaAtlet = (bahagian[1] || '').toUpperCase();
        const kontinjen = (bahagian[2] || 'KONTINJEN').toUpperCase();
        const lorong = Number(bahagian[3]) > 0 ? Number(bahagian[3]) : i + 1;

        if (!namaAtlet) continue;

        await sql`
          INSERT INTO penghakiman_fasa_a_rekod (
            kod_kejohanan, kod_acara, nama_acara, jenis_acara,
            lorong_giliran, no_bib, nama_atlet, kontinjen,
            status_call_room, status_wa, kod_dq, catatan
          ) VALUES (
            ${kod}, ${kodAcara}, ${namaAcara}, ${jenisAcara},
            ${lorong}, ${noBib}, ${namaAtlet}, ${kontinjen},
            'BELUM_LAPOR', 'OK', '', ''
          )
          ON CONFLICT (kod_kejohanan, kod_acara, no_bib)
          DO UPDATE SET
            nama_acara = EXCLUDED.nama_acara,
            jenis_acara = EXCLUDED.jenis_acara,
            lorong_giliran = EXCLUDED.lorong_giliran,
            nama_atlet = EXCLUDED.nama_atlet,
            kontinjen = EXCLUDED.kontinjen,
            dikemas_kini_pada = NOW()
        `;
        berjaya++;
      }

      if (berjaya === 0) {
        return NextResponse.json(
          { error: 'Format baris tidak sah. Guna format: NoBib, Nama Atlet, Sekolah, Lorong' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        kod_acara: kodAcara,
        mesej: `Start List "${namaAcara}" berjaya diimport (${berjaya} atlet).`,
      });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API POST /api/hakim/fasa-a] Ralat:', err);
    return NextResponse.json(
      { error: 'Gagal memproses permintaan penghakiman Fasa A.' },
      { status: 500 }
    );
  }
}