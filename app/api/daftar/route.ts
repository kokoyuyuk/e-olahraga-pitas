import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { semakNoKpMssm } from '@/lib/olahragaUtils';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    // 1. Sahkan kejohanan & kontinjen melalui PIN Pengurus Pasukan
    const rows = await sql`
      SELECT
        k.id AS kontinjen_id, k.kod_kontinjen, k.nama AS nama_kontinjen, k.warna_hex,
        kj.id AS kejohanan_id, kj.nama_kejohanan, kj.kod_url, kj.peringkat,
        kj.penganjur, kj.lokasi, kj.tarikh_mula, kj.status_pendaftaran,
        kj.had_acara_individu, kj.had_acara_pasukan
      FROM kontinjen k
      JOIN kejohanan kj ON kj.id = k.kejohanan_id
      WHERE kj.kod_url = ${kod}
        AND k.pin_pengurus = ${pin}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'Kod kejohanan atau PIN Pengurus Kontinjen tidak sah.' },
        { status: 401 }
      );
    }

    const sesi = rows[0];
    const tahunKejohanan = new Date(sesi.tarikh_mula).getFullYear();

    // 2. Muat semua data kontinjen (Atlet, Acara, dan Pendaftaran Acara)
    if (action === 'muat_data') {
      const [atletList, acaraList, pendaftaranList] = await Promise.all([
        sql`
          SELECT id, no_kp, nama_penuh, jantina, kategori, kelas_atau_sekolah, no_bib, kod_qr
          FROM atlet
          WHERE kejohanan_id = ${sesi.kejohanan_id}
            AND kontinjen_id = ${sesi.kontinjen_id}
          ORDER BY kategori ASC, no_bib ASC, nama_penuh ASC
        `,
        sql`
          SELECT id, no_acara, nama_acara, kategori, peringkat_pusingan, enjin_acara, kira_pingat
          FROM acara
          WHERE kejohanan_id = ${sesi.kejohanan_id}
          ORDER BY no_acara ASC
        `,
        sql`
          SELECT pa.id, pa.acara_id, pa.atlet_id, pa.catatan_kelayakan
          FROM pendaftaran_acara pa
          WHERE pa.kontinjen_id = ${sesi.kontinjen_id}
        `,
      ]);

      return NextResponse.json({
        sesi,
        tahunKejohanan,
        atletList,
        acaraList,
        pendaftaranList,
      });
    }

    // Sekat sebarang ubah suai jika pendaftaran sudah dikunci Urus Setia
    if (sesi.status_pendaftaran !== 'buka') {
      return NextResponse.json(
        {
          error:
            'Pendaftaran telah DITUTUP / DIKUNCI oleh Urus Setia. Sila hubungi Urus Setia untuk gantian rasmi.',
        },
        { status: 403 }
      );
    }

    // 3. Daftar seorang atlet (Auto-semak No. KP & Auto-jana No. Bib)
    if (action === 'daftar_atlet') {
      const { namaPenuh, noKp, kelasAtauSekolah = '', noBib = '', kodQr = '' } = body;
      if (!namaPenuh?.trim()) {
        return NextResponse.json({ error: 'Nama penuh atlet wajib diisi.' }, { status: 400 });
      }

      const semakan = semakNoKpMssm(noKp || '', tahunKejohanan);
      if (!semakan.sah || !semakan.jantina || !semakan.kategori) {
        return NextResponse.json({ error: semakan.mesej }, { status: 400 });
      }

      // Jana No. Bib automatik jika dibiarkan kosong (cth: P01-04)
      let bibFinal = noBib.trim();
      if (!bibFinal) {
        const countRows = await sql`
          SELECT COUNT(*)::int AS jumlah
          FROM atlet
          WHERE kejohanan_id = ${sesi.kejohanan_id} AND kontinjen_id = ${sesi.kontinjen_id}
        `;
        const turutan = String((countRows[0]?.jumlah || 0) + 1).padStart(2, '0');
        bibFinal = `${sesi.kod_kontinjen}-${turutan}`;
      }

      try {
        await sql`
          INSERT INTO atlet (
            kejohanan_id, kontinjen_id, no_kp, nama_penuh,
            jantina, kategori, kelas_atau_sekolah, no_bib, kod_qr
          ) VALUES (
            ${sesi.kejohanan_id},
            ${sesi.kontinjen_id},
            ${semakan.noKpBersih},
            ${namaPenuh.trim().toUpperCase()},
            ${semakan.jantina},
            ${semakan.kategori},
            ${kelasAtauSekolah.trim() || sesi.nama_kontinjen},
            ${bibFinal},
            ${kodQr.trim() || null}
          )
        `;
      } catch (dbErr: unknown) {
        const msg = dbErr instanceof Error ? dbErr.message : '';
        if (msg.includes('atlet_kejohanan_id_no_kp_key')) {
          return NextResponse.json(
            { error: `No. KP ${semakan.noKpBersih} sudah berdaftar dalam kejohanan ini.` },
            { status: 409 }
          );
        }
        if (msg.includes('atlet_kod_qr_key')) {
          return NextResponse.json(
            { error: `Kod Gelang QR "${kodQr}" sudah dipadankan kepada atlet lain.` },
            { status: 409 }
          );
        }
        throw dbErr;
      }

      return NextResponse.json({
        ok: true,
        mesej: `${namaPenuh.trim().toUpperCase()} berjaya didaftarkan (${semakan.kategori} • Bib ${bibFinal}).`,
      });
    }

    // 4. Import Pukal Atlet (Tampal dari Excel / APDM: Nama, No KP, Kelas)
    if (action === 'import_pukal_atlet') {
      const { teksPukal = '' } = body as { teksPukal: string };
      const baris = teksPukal
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (baris.length === 0) {
        return NextResponse.json({ error: 'Tiada data untuk diimport.' }, { status: 400 });
      }

      const countRows = await sql`
        SELECT COUNT(*)::int AS jumlah
        FROM atlet
        WHERE kejohanan_id = ${sesi.kejohanan_id} AND kontinjen_id = ${sesi.kontinjen_id}
      `;
      let nomborBibSemasa = (countRows[0]?.jumlah || 0) + 1;

      let berjaya = 0;
      let gagal = 0;

      for (const line of baris) {
        // Sokong pemisah Tab (tampal terus dari Excel) atau Koma (CSV)
        const bahagian = line.includes('\t') ? line.split('\t') : line.split(',');
        const nama = (bahagian[0] || '').trim();
        const kp = (bahagian[1] || '').trim();
        const kelas = (bahagian[2] || '').trim() || sesi.nama_kontinjen;

        const semakan = semakNoKpMssm(kp, tahunKejohanan);
        if (!nama || !semakan.sah || !semakan.jantina || !semakan.kategori) {
          gagal++;
          continue;
        }

        const bib = `${sesi.kod_kontinjen}-${String(nomborBibSemasa).padStart(2, '0')}`;
        const resInsert = await sql`
          INSERT INTO atlet (
            kejohanan_id, kontinjen_id, no_kp, nama_penuh,
            jantina, kategori, kelas_atau_sekolah, no_bib
          ) VALUES (
            ${sesi.kejohanan_id},
            ${sesi.kontinjen_id},
            ${semakan.noKpBersih},
            ${nama.toUpperCase()},
            ${semakan.jantina},
            ${semakan.kategori},
            ${kelas},
            ${bib}
          )
          ON CONFLICT (kejohanan_id, no_kp) DO NOTHING
          RETURNING id
        `;

        if (resInsert.length > 0) {
          berjaya++;
          nomborBibSemasa++;
        } else {
          gagal++;
        }
      }

      return NextResponse.json({
        ok: true,
        mesej: `Import selesai: ${berjaya} atlet berjaya dimasukkan, ${gagal} baris dilangkau (KP tidak sah / duplikasi).`,
      });
    }

    // 5. Padam Atlet
    if (action === 'padam_atlet') {
      const { atletId } = body;
      await sql`
        DELETE FROM atlet
        WHERE id = ${atletId} AND kontinjen_id = ${sesi.kontinjen_id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Rekod atlet dipadam.' });
    }

    // 6. Daftar Atlet ke Acara (ENJIN PENGAWAL HAD MSSM: Umur, Had 3+2 & Kuota Kontinjen)
    if (action === 'toggle_acara_atlet') {
      const { atletId, acaraId } = body;

      // Semak jika sudah didaftar → batal pendaftaran
      const sedia = await sql`
        SELECT id FROM pendaftaran_acara
        WHERE acara_id = ${acaraId} AND atlet_id = ${atletId} AND kontinjen_id = ${sesi.kontinjen_id}
        LIMIT 1
      `;

      if (sedia.length > 0) {
        await sql`DELETE FROM pendaftaran_acara WHERE id = ${sedia[0].id}`;
        return NextResponse.json({ ok: true, mesej: 'Penyertaan acara dibatalkan.' });
      }

      // Ambil maklumat atlet & acara untuk pengesahan ketat
      const [atletRows, acaraRows] = await Promise.all([
        sql`SELECT id, kategori, nama_penuh FROM atlet WHERE id = ${atletId} AND kontinjen_id = ${sesi.kontinjen_id} LIMIT 1`,
        sql`SELECT id, nama_acara, kategori, enjin_acara, peringkat_pusingan, kira_pingat FROM acara WHERE id = ${acaraId} AND kejohanan_id = ${sesi.kejohanan_id} LIMIT 1`,
      ]);

      if (atletRows.length === 0 || acaraRows.length === 0) {
        return NextResponse.json({ error: 'Atlet atau acara tidak ditemui.' }, { status: 404 });
      }

      const atlet = atletRows[0];
      const acara = acaraRows[0];

      // A. Semakan Ketat Kategori Umur & Jantina
      if (acara.kategori !== 'TERBUKA' && acara.kategori !== atlet.kategori) {
        return NextResponse.json(
          {
            error: `SEKATAN UMUR MSSM: ${atlet.nama_penuh} (${atlet.kategori}) tidak layak menyertai acara kategori ${acara.kategori}.`,
          },
          { status: 400 }
        );
      }

      // B. Semakan Had Acara Individu & Berpasukan (Hanya untuk acara rasmi berpingat selain Sukantara)
      if (acara.kira_pingat && acara.peringkat_pusingan !== 'Sukantara') {
        const penyertaanSemasa = await sql`
          SELECT a.enjin_acara
          FROM pendaftaran_acara pa
          JOIN acara a ON a.id = pa.acara_id
          WHERE pa.atlet_id = ${atletId}
            AND a.kira_pingat = true
            AND a.peringkat_pusingan <> 'Sukantara'
        `;

        const bilIndividu = penyertaanSemasa.filter((p) =>
          ['balapan_individu', 'padang_jarak', 'padang_tinggi'].includes(p.enjin_acara)
        ).length;

        const bilPasukan = penyertaanSemasa.filter(
          (p) => p.enjin_acara === 'balapan_berpasukan'
        ).length;

        const isAcaraIndividu = ['balapan_individu', 'padang_jarak', 'padang_tinggi'].includes(
          acara.enjin_acara
        );

        if (isAcaraIndividu && bilIndividu >= sesi.had_acara_individu) {
          return NextResponse.json(
            {
              error: `HAD MAKSIMUM MSSM: ${atlet.nama_penuh} sudah mencapai had ${sesi.had_acara_individu} acara individu.`,
            },
            { status: 400 }
          );
        }

        if (acara.enjin_acara === 'balapan_berpasukan' && bilPasukan >= sesi.had_acara_pasukan) {
          return NextResponse.json(
            {
              error: `HAD MAKSIMUM MSSM: ${atlet.nama_penuh} sudah mencapai had ${sesi.had_acara_pasukan} acara berpasukan.`,
            },
            { status: 400 }
          );
        }

        // C. Semakan Kuota Kontinjen Per Acara (Maksimum 2 atlet per acara individu)
        if (isAcaraIndividu) {
          const kuotaKontinjen = await sql`
            SELECT COUNT(*)::int AS jumlah
            FROM pendaftaran_acara
            WHERE acara_id = ${acaraId} AND kontinjen_id = ${sesi.kontinjen_id}
          `;
          if ((kuotaKontinjen[0]?.jumlah || 0) >= 2) {
            return NextResponse.json(
              {
                error: `KUOTA PENUH: Kontinjen anda sudah mendaftarkan maksimum 2 atlet bagi ${acara.nama_acara} (${acara.kategori}).`,
              },
              { status: 400 }
            );
          }
        }
      }

      await sql`
        INSERT INTO pendaftaran_acara (acara_id, atlet_id, kontinjen_id)
        VALUES (${acaraId}, ${atletId}, ${sesi.kontinjen_id})
      `;

      return NextResponse.json({
        ok: true,
        mesej: `${atlet.nama_penuh} didaftarkan ke acara ${acara.nama_acara} (${acara.kategori}).`,
      });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/daftar] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses pendaftaran kontinjen.' }, { status: 500 });
  }
}