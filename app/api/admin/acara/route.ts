import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { PUSTAKA_ACARA_MSSM } from '@/lib/olahragaUtils';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kejohananRows = await sql`
      SELECT id, nama_kejohanan, kod_url, peringkat, status_pendaftaran, pin_admin
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kejohananRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kejohanan = kejohananRows[0];
    if (pin !== kejohanan.pin_admin) {
      return NextResponse.json({ error: 'PIN Urus Setia tidak sah.' }, { status: 401 });
    }

    // 1. Muat data senarai acara semasa
    if (action === 'muat_data') {
      const acaraList = await sql`
        SELECT
          id, no_acara, nama_acara, kategori, peringkat_pusingan,
          enjin_acara, unit, status, kira_pingat,
          rekod_nilai, rekod_pemegang, rekod_kontinjen, rekod_tahun
        FROM acara
        WHERE kejohanan_id = ${kejohanan.id}
        ORDER BY no_acara ASC, kategori ASC
      `;

      return NextResponse.json({
        kejohanan: {
          id: kejohanan.id,
          nama_kejohanan: kejohanan.nama_kejohanan,
          kod_url: kejohanan.kod_url,
          peringkat: kejohanan.peringkat,
          status_pendaftaran: kejohanan.status_pendaftaran,
        },
        acaraList,
      });
    }

    // 2. Buka / Tutup Portal Pendaftaran Kontinjen (/daftar)
    if (action === 'tukar_status_pendaftaran') {
      const { statusBaharu } = body;
      await sql`
        UPDATE kejohanan
        SET status_pendaftaran = ${statusBaharu}
        WHERE id = ${kejohanan.id}
      `;
      return NextResponse.json({
        ok: true,
        mesej:
          statusBaharu === 'buka'
            ? 'Portal pendaftaran kontinjen (/daftar) kini DIBUKA.'
            : 'Portal pendaftaran kontinjen (/daftar) telah DIKUNCI.',
      });
    }

    // 3. Penjana 1-Klik Acara KOM / MSSM (Auto-paut Buku Poket Hakim)
    if (action === 'jana_pukal_mssm') {
      const {
        kodAcaraDipilih = [],
        kategoriDipilih = [],
        peringkatPusingan = 'Akhir',
        nomborMula = 101,
      } = body as {
        kodAcaraDipilih: string[];
        kategoriDipilih: string[];
        peringkatPusingan: string;
        nomborMula: number;
      };

      if (!kodAcaraDipilih.length || !kategoriDipilih.length) {
        return NextResponse.json(
          { error: 'Sila pilih sekurang-kurangnya satu acara dan satu kategori umur.' },
          { status: 400 }
        );
      }

      // Semak acara sedia ada supaya tidak berlaku duplikasi
      const sediaAda = await sql`
        SELECT LOWER(nama_acara) AS nama, kategori, peringkat_pusingan
        FROM acara
        WHERE kejohanan_id = ${kejohanan.id}
      `;
      const setSediaAda = new Set(
        sediaAda.map((r) => `${r.nama}|${r.kategori}|${r.peringkat_pusingan}`)
      );

      let noSemasa = Number(nomborMula) || 101;
      let bilDijana = 0;
      let bilDilangkau = 0;

      for (const kodAcara of kodAcaraDipilih) {
        const def = PUSTAKA_ACARA_MSSM.find((p) => p.kod === kodAcara);
        if (!def) continue;

        for (const kat of kategoriDipilih) {
          // Hanya jana jika kategori itu memang layak di bawah peraturan MSSM
          if (!def.kategori_layak.includes(kat)) continue;

          const kunci = `${def.nama_acara.toLowerCase()}|${kat}|${peringkatPusingan}`;
          if (setSediaAda.has(kunci)) {
            bilDilangkau++;
            continue;
          }

          const spek =
            def.spesifikasi_mengikut_kategori[kat] ||
            def.spesifikasi_mengikut_kategori.DEFAULT ||
            'Piawaian KOM / MSSM';

          // Cari atau cipta templat Buku Poket Hakim bagi acara & kategori ini
          const existingTmpl = await sql`
            SELECT id FROM templat_acara_mssm
            WHERE LOWER(nama_acara) = LOWER(${def.nama_acara}) AND kategori = ${kat}
            LIMIT 1
          `;

          let templatId: string;
          if (existingTmpl.length > 0) {
            templatId = existingTmpl[0].id;
          } else {
            const insertedTmpl = await sql`
              INSERT INTO templat_acara_mssm (
                nama_acara, kategori, enjin_acara, unit,
                spesifikasi_alatan, kod_rujukan_wa, ringkasan_peraturan, kod_dq_lazim
              ) VALUES (
                ${def.nama_acara},
                ${kat},
                ${def.enjin_acara},
                ${def.unit},
                ${spek},
                ${def.kod_rujukan_wa},
                ${JSON.stringify(def.ringkasan_peraturan)}::jsonb,
                ${JSON.stringify(def.kod_dq_lazim)}::jsonb
              ) RETURNING id
            `;
            templatId = insertedTmpl[0].id;
          }

          const skemaMata =
            def.enjin_acara === 'balapan_berpasukan'
              ? { '1': 10, '2': 7, '3': 5, '4': 3 }
              : { '1': 7, '2': 5, '3': 3, '4': 1 };

          await sql`
            INSERT INTO acara (
              kejohanan_id, templat_id, no_acara, nama_acara, kategori,
              peringkat_pusingan, enjin_acara, unit, kira_pingat, skema_mata
            ) VALUES (
              ${kejohanan.id},
              ${templatId},
              ${String(noSemasa)},
              ${def.nama_acara},
              ${kat},
              ${peringkatPusingan},
              ${def.enjin_acara},
              ${def.unit},
              true,
              ${JSON.stringify(skemaMata)}::jsonb
            )
          `;

          setSediaAda.add(kunci);
          noSemasa++;
          bilDijana++;
        }
      }

      return NextResponse.json({
        ok: true,
        mesej: `Berjaya menjana ${bilDijana} acara KOM/MSSM! (${bilDilangkau} acara sedia ada dilangkau).`,
      });
    }

    // 4. Tambah Acara Khas / Tradisi Sekolah (Perbarisan, Tarik Tali, Sukantara)
    if (action === 'tambah_acara_khas') {
      const {
        noAcara,
        namaAcara,
        kategori = 'TERBUKA',
        peringkatPusingan = 'Akhir',
        enjinAcara = 'markah_juri',
        unit = 'mata',
        kiraPingat = false,
      } = body;

      if (!noAcara?.trim() || !namaAcara?.trim()) {
        return NextResponse.json({ error: 'No. Acara dan Nama Acara wajib diisi.' }, { status: 400 });
      }

      await sql`
        INSERT INTO acara (
          kejohanan_id, no_acara, nama_acara, kategori,
          peringkat_pusingan, enjin_acara, unit, kira_pingat
        ) VALUES (
          ${kejohanan.id},
          ${noAcara.trim()},
          ${namaAcara.trim()},
          ${kategori},
          ${peringkatPusingan},
          ${enjinAcara},
          ${unit},
          ${Boolean(kiraPingat)}
        )
      `;

      return NextResponse.json({ ok: true, mesej: `Acara khas "${namaAcara}" berjaya ditambah.` });
    }

    // 5. Kemas kini Rekod Kejohanan Lama pada acara
    if (action === 'kemaskini_rekod') {
      const { acaraId, noAcara, rekodNilai, rekodPemegang, rekodTahun } = body;
      await sql`
        UPDATE acara
        SET
          no_acara = ${noAcara},
          rekod_nilai = ${rekodNilai !== '' && rekodNilai !== null ? Number(rekodNilai) : null},
          rekod_pemegang = ${rekodPemegang?.trim() || null},
          rekod_tahun = ${rekodTahun ? Number(rekodTahun) : null}
        WHERE id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Rekod kejohanan bagi acara dikemas kini.' });
    }

    // 6. Padam Acara
    if (action === 'padam_acara') {
      const { acaraId } = body;
      await sql`
        DELETE FROM acara
        WHERE id = ${acaraId} AND kejohanan_id = ${kejohanan.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Acara dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak sah.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/acara] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses pengurusan acara.' }, { status: 500 });
  }
}