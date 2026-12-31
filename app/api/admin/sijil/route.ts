import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

function janaNoSiri(awalan: string, kodJenis: string, urutan: number) {
  const bersih = (awalan || 'OLH-2027')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const rawak = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${bersih}-${kodJenis}-${String(urutan).padStart(4, '0')}-${rawak}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT
        id, nama_kejohanan, kod_url, penganjur, lokasi,
        tarikh_mula, tarikh_tamat, pin_admin,
        nama_penandatangan, jawatan_penandatangan, no_rujukan_sijil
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

    // 1. Muat semua sijil
    if (action === 'muat_data') {
      const sijilList = await sql`
        SELECT
          s.id, s.no_siri, s.kategori_sijil, s.gelaran_protokol,
          s.nama_penerima, s.no_kp_atau_kod, s.organisasi_kontinjen,
          s.peranan_atau_pencapaian, s.butiran_tambahan, s.is_pecah_rekod,
          s.tarikh_dikeluarkan, s.aktif
        FROM sijil_kejohanan s
        WHERE s.kejohanan_id = ${kj.id}
        ORDER BY s.created_at DESC
      `;

      return NextResponse.json({
        kejohanan: {
          id: kj.id,
          nama_kejohanan: kj.nama_kejohanan,
          kod_url: kj.kod_url,
          penganjur: kj.penganjur,
          lokasi: kj.lokasi,
          tarikh_mula: kj.tarikh_mula,
          tarikh_tamat: kj.tarikh_tamat,
          nama_penandatangan: kj.nama_penandatangan,
          jawatan_penandatangan: kj.jawatan_penandatangan,
          no_rujukan_sijil: kj.no_rujukan_sijil,
        },
        sijilList,
      });
    }

    const countRows = await sql`
      SELECT COUNT(*)::int AS jumlah FROM sijil_kejohanan WHERE kejohanan_id = ${kj.id}
    `;
    let nomborSemasa = (countRows[0]?.jumlah || 0) + 1;

    // 2. JANA 1-KLIK ATLET:
    //    - SEMUA peserta berdaftar menerima Sijil Penyertaan
    //    - SEMUA peserta yang mencapai kedudukan peringkat Akhir menerima Sijil Pencapaian
    if (action === 'jana_sijil_atlet') {
      const sediaAda = await sql`
        SELECT atlet_id, kategori_sijil, peranan_atau_pencapaian
        FROM sijil_kejohanan
        WHERE kejohanan_id = ${kj.id} AND atlet_id IS NOT NULL
      `;

      const setPencapaian = new Set(
        sediaAda
          .filter((r) => r.kategori_sijil === 'atlet_pencapaian')
          .map((r) => `${r.atlet_id}|${r.peranan_atau_pencapaian}`)
      );
      const setPenyertaan = new Set(
        sediaAda
          .filter((r) => r.kategori_sijil === 'atlet_penyertaan')
          .map((r) => String(r.atlet_id))
      );

      // A. Sijil Pencapaian — untuk semua atlet yang mencapai kedudukan sah (Akhir)
      const berkedudukanRows = await sql`
        SELECT
          kp.kedudukan, kp.catatan_nilai, kp.is_pecah_rekod,
          a.nama_acara, a.kategori, a.unit,
          at.id AS atlet_id, at.nama_penuh, at.no_kp, at.no_bib,
          k.nama AS nama_kontinjen
        FROM keputusan kp
        JOIN acara a ON a.id = kp.acara_id
        JOIN atlet at ON at.id = kp.atlet_id
        JOIN kontinjen k ON k.id = at.kontinjen_id
        WHERE kp.kejohanan_id = ${kj.id}
          AND kp.disahkan = true
          AND kp.status_atlet = 'OK'
          AND kp.kedudukan IS NOT NULL
          AND kp.kedudukan > 0
          AND a.peringkat_pusingan = 'Akhir'
        ORDER BY a.no_acara ASC, kp.kedudukan ASC
      `;

      let bilPencapaian = 0;
      for (const p of berkedudukanRows) {
        const labelKedudukan =
          p.kedudukan === 1
            ? 'JOHAN (PINGAT EMAS)'
            : p.kedudukan === 2
              ? 'NAIB JOHAN (PINGAT PERAK)'
              : p.kedudukan === 3
                ? 'TEMPAT KETIGA (PINGAT GANGSA)'
                : `TEMPAT KE-${p.kedudukan} (AKHIR)`;

        const peranan = `${labelKedudukan} — ${p.nama_acara} (${p.kategori})`;
        const kunci = `${p.atlet_id}|${peranan}`;
        if (setPencapaian.has(kunci)) continue;

        const unitTeks = p.unit === 'saat' ? 's' : p.unit === 'meter' ? 'm' : ' mata';
        const butiran = p.catatan_nilai
          ? `Catatan Rasmi: ${Number(p.catatan_nilai).toFixed(2)}${unitTeks} • No. Bib: ${p.no_bib || '-'}`
          : `No. Bib: ${p.no_bib || '-'}`;

        await sql`
          INSERT INTO sijil_kejohanan (
            kejohanan_id, no_siri, kategori_sijil, nama_penerima, no_kp_atau_kod,
            organisasi_kontinjen, peranan_atau_pencapaian, butiran_tambahan,
            is_pecah_rekod, atlet_id
          ) VALUES (
            ${kj.id},
            ${janaNoSiri(kj.no_rujukan_sijil, 'WIN', nomborSemasa++)},
            'atlet_pencapaian',
            ${p.nama_penuh},
            ${p.no_kp || p.no_bib || ''},
            ${p.nama_kontinjen},
            ${peranan},
            ${butiran},
            ${Boolean(p.is_pecah_rekod)},
            ${p.atlet_id}
          )
        `;
        setPencapaian.add(kunci);
        bilPencapaian++;
      }

      // B. Sijil Penyertaan — untuk SEMUA atlet berdaftar dalam kejohanan ini
      const atletSemua = await sql`
        SELECT at.id, at.nama_penuh, at.no_kp, at.kategori, at.no_bib, k.nama AS nama_kontinjen
        FROM atlet at
        JOIN kontinjen k ON k.id = at.kontinjen_id
        WHERE at.kejohanan_id = ${kj.id}
        ORDER BY at.kategori ASC, at.no_bib ASC
      `;

      let bilPenyertaan = 0;
      for (const at of atletSemua) {
        const idStr = String(at.id);
        if (setPenyertaan.has(idStr)) continue;

        await sql`
          INSERT INTO sijil_kejohanan (
            kejohanan_id, no_siri, kategori_sijil, nama_penerima, no_kp_atau_kod,
            organisasi_kontinjen, peranan_atau_pencapaian, butiran_tambahan,
            is_pecah_rekod, atlet_id
          ) VALUES (
            ${kj.id},
            ${janaNoSiri(kj.no_rujukan_sijil, 'ATL', nomborSemasa++)},
            'atlet_penyertaan',
            ${at.nama_penuh},
            ${at.no_kp || at.no_bib || ''},
            ${at.nama_kontinjen},
            ${`PESERTA RASMI KATEGORI ${at.kategori}`},
            ${`Mewakili kontinjen rasmi • No. Bib: ${at.no_bib || '-'}`},
            false,
            ${at.id}
          )
        `;
        setPenyertaan.add(idStr);
        bilPenyertaan++;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Sync siap! ${bilPencapaian} Sijil Pencapaian (semua kedudukan Akhir) dan ${bilPenyertaan} Sijil Penyertaan (semua peserta) baharu dijana.`,
      });
    }

    // 3. JANA 1-KLIK: SIJIL PENGHARGAAN PENAJA (Sedut terus dari penaja_kejohanan)
    if (action === 'jana_sijil_penaja') {
      const penajaRows = await sql`
        SELECT nama_penaja, tahap_tajaan, jenis_sumbangan
        FROM penaja_kejohanan
        WHERE kejohanan_id = ${kj.id} AND aktif = true
      `;

      const sedia = await sql`
        SELECT LOWER(nama_penerima) AS nama
        FROM sijil_kejohanan
        WHERE kejohanan_id = ${kj.id} AND kategori_sijil = 'penaja_sponsor'
      `;
      const setSedia = new Set(sedia.map((r) => String(r.nama)));

      let bil = 0;
      for (const p of penajaRows) {
        if (setSedia.has(p.nama_penaja.toLowerCase())) continue;
        const labelTahap =
          p.tahap_tajaan === 'utama'
            ? 'PENAJA UTAMA (PLATINUM)'
            : p.tahap_tajaan === 'rasmi'
              ? 'PENAJA RASMI KEJOHANAN'
              : 'RAKAN STRATEGIK TAJAAN';

        await sql`
          INSERT INTO sijil_kejohanan (
            kejohanan_id, no_siri, kategori_sijil, nama_penerima,
            organisasi_kontinjen, peranan_atau_pencapaian, butiran_tambahan
          ) VALUES (
            ${kj.id},
            ${janaNoSiri(kj.no_rujukan_sijil, 'PNJ', nomborSemasa++)},
            'penaja_sponsor',
            ${p.nama_penaja},
            'Rakan Penaja Rasmi Kejohanan',
            ${labelTahap},
            ${p.jenis_sumbangan || 'Sumbangan & Tajaan Rasmi Kejohanan'}
          )
        `;
        setSedia.add(p.nama_penaja.toLowerCase());
        bil++;
      }

      return NextResponse.json({
        ok: true,
        mesej:
          bil > 0
            ? `Berjaya menjana ${bil} Sijil Penghargaan Penaja terus daripada senarai Penaja TV Screen!`
            : 'Semua penaja aktif sudah mempunyai sijil penghargaan.',
      });
    }

    // 4. JANA 1-KLIK: SIJIL KEHADIRAN PEGAWAI / PETUGAS (Daripada pegawai_bertugas)
    if (action === 'jana_sijil_pegawai') {
      const pegawaiRows = await sql`
        SELECT id, nama_penuh, no_kp, sekolah_organisasi, jawatankuasa_stesen, peranan, hari_bertugas, jam_bertugas
        FROM pegawai_bertugas
        WHERE kejohanan_id = ${kj.id}
      `;

      if (pegawaiRows.length === 0) {
        return NextResponse.json(
          {
            error:
              'Belum ada rekod dalam Jadual Pegawai Bertugas. Anda boleh tambah sijil pegawai secara manual di borang kiri atau jana selepas Fasa 7.',
          },
          { status: 400 }
        );
      }

      const sedia = await sql`
        SELECT pegawai_id FROM sijil_kejohanan
        WHERE kejohanan_id = ${kj.id} AND pegawai_id IS NOT NULL
      `;
      const setSedia = new Set(sedia.map((r) => String(r.pegawai_id)));

      let bil = 0;
      for (const pg of pegawaiRows) {
        if (setSedia.has(String(pg.id))) continue;
        await sql`
          INSERT INTO sijil_kejohanan (
            kejohanan_id, no_siri, kategori_sijil, nama_penerima, no_kp_atau_kod,
            organisasi_kontinjen, peranan_atau_pencapaian, butiran_tambahan, pegawai_id
          ) VALUES (
            ${kj.id},
            ${janaNoSiri(kj.no_rujukan_sijil, 'PGW', nomborSemasa++)},
            'pegawai_petugas',
            ${pg.nama_penuh},
            ${pg.no_kp || ''},
            ${pg.sekolah_organisasi},
            ${`${pg.peranan.toUpperCase()} — ${pg.jawatankuasa_stesen.toUpperCase()}`},
            ${`Tempoh Bertugas: ${pg.hari_bertugas} (${pg.jam_bertugas || 8} jam — Rujukan SPLKPM)`},
            ${pg.id}
          )
        `;
        setSedia.add(String(pg.id));
        bil++;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Berjaya menjana ${bil} Sijil Kehadiran & Lantikan Pegawai.`,
      });
    }

    // 5. TAMBAH SIJIL MANUAL (Perasmi VIP, Polis/APM/Hospital/NGO, Penaja, Pegawai, Atlet)
    if (action === 'tambah_manual') {
      const {
        kategoriSijil,
        gelaranProtokol = '',
        namaPenerima,
        noKpAtauKod = '',
        organisasiKontinjen,
        perananAtauPencapaian,
        butiranTambahan = '',
        isPecahRekod = false,
      } = body;

      if (!namaPenerima?.trim() || !organisasiKontinjen?.trim() || !perananAtauPencapaian?.trim()) {
        return NextResponse.json(
          { error: 'Nama penerima, organisasi, dan peranan/pencapaian wajib diisi.' },
          { status: 400 }
        );
      }

      const petaTag: Record<string, string> = {
        atlet_pencapaian: 'WIN',
        atlet_penyertaan: 'ATL',
        pegawai_petugas: 'PGW',
        perasmi_vip: 'VIP',
        penaja_sponsor: 'PNJ',
        agensi_ngo: 'AGN',
      };

      const noSiri = janaNoSiri(
        kj.no_rujukan_sijil,
        petaTag[kategoriSijil] || 'SJL',
        nomborSemasa
      );

      await sql`
        INSERT INTO sijil_kejohanan (
          kejohanan_id, no_siri, kategori_sijil, gelaran_protokol,
          nama_penerima, no_kp_atau_kod, organisasi_kontinjen,
          peranan_atau_pencapaian, butiran_tambahan, is_pecah_rekod
        ) VALUES (
          ${kj.id},
          ${noSiri},
          ${kategoriSijil},
          ${gelaranProtokol.trim()},
          ${namaPenerima.trim()},
          ${noKpAtauKod.trim()},
          ${organisasiKontinjen.trim()},
          ${perananAtauPencapaian.trim()},
          ${butiranTambahan.trim()},
          ${Boolean(isPecahRekod)}
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: `e-Sijil rasmi (${noSiri}) untuk ${namaPenerima.trim()} berjaya dicipta!`,
      });
    }

    // 6. PADAM SIJIL
    if (action === 'padam_sijil') {
      const { sijilId } = body;
      await sql`
        DELETE FROM sijil_kejohanan
        WHERE id = ${sijilId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Sijil dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/sijil] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses pengurusan e-Sijil.' }, { status: 500 });
  }
}