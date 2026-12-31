import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT
        id, nama_kejohanan, kod_url, peringkat, penganjur, lokasi,
        tarikh_mula, tarikh_tamat, pin_admin, dikunci_arkib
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

    // 1. MUAT SEMUA DATA ANALITIK POSTMORTEM, PAJSK, SWOT & REKOD INDUK
    if (action === 'muat_data') {
      const [
        ringkasanKontinjen,
        statAcara,
        statAtlet,
        pecahanStatusAtlet,
        pecahanKodDq,
        senaraiPecahRekod,
        ketepatanJadual,
        statAduan,
        statPegawai,
        statKor,
        statPeralatan,
        defisitPeralatan,
        statSijil,
        statPenaja,
        notaRows,
        rekodIndukList,
        pajskPencapaian,
        pajskAtletSemua,
      ] = await Promise.all([
        sql`
          SELECT
            k.id, k.kod_kontinjen, k.nama, k.warna_hex,
            k.emas, k.perak, k.gangsa, k.jumlah_mata,
            (SELECT COUNT(*)::int FROM atlet at WHERE at.kontinjen_id = k.id) AS bil_atlet
          FROM kontinjen k
          WHERE k.kejohanan_id = ${kj.id}
          ORDER BY k.emas DESC, k.perak DESC, k.gangsa DESC, k.jumlah_mata DESC, k.nama ASC
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_acara,
            COUNT(*) FILTER (WHERE status = 'tamat')::int AS acara_tamat,
            COUNT(*) FILTER (WHERE status IN ('berjalan', 'panggilan'))::int AS acara_aktif
          FROM acara
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_atlet,
            COUNT(*) FILTER (WHERE jantina = 'L')::int AS atlet_lelaki,
            COUNT(*) FILTER (WHERE jantina = 'P')::int AS atlet_perempuan
          FROM atlet
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_rekod_keputusan,
            COUNT(*) FILTER (WHERE status_atlet = 'OK')::int AS status_ok,
            COUNT(*) FILTER (WHERE status_atlet = 'DNS')::int AS status_dns,
            COUNT(*) FILTER (WHERE status_atlet = 'DNF')::int AS status_dnf,
            COUNT(*) FILTER (WHERE status_atlet = 'DQ')::int AS status_dq,
            COUNT(*) FILTER (WHERE is_pecah_rekod = true AND disahkan = true)::int AS jumlah_pecah_rekod
          FROM keputusan
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT COALESCE(NULLIF(TRIM(kod_dq), ''), 'DQ Umum') AS kod, COUNT(*)::int AS bil
          FROM keputusan
          WHERE kejohanan_id = ${kj.id} AND status_atlet = 'DQ'
          GROUP BY COALESCE(NULLIF(TRIM(kod_dq), ''), 'DQ Umum')
          ORDER BY bil DESC
        `,
        sql`
          SELECT
            kp.id, kp.catatan_nilai, kp.disahkan_pada,
            a.no_acara, a.nama_acara, a.kategori, a.enjin_acara, a.unit,
            a.rekod_nilai AS rekod_lama,
            COALESCE(at.nama_penuh, k.nama) AS nama_pemegang,
            k.nama AS nama_kontinjen
          FROM keputusan kp
          JOIN acara a ON a.id = kp.acara_id
          JOIN kontinjen k ON k.id = kp.kontinjen_id
          LEFT JOIN atlet at ON at.id = kp.atlet_id
          WHERE kp.kejohanan_id = ${kj.id}
            AND kp.disahkan = true
            AND kp.is_pecah_rekod = true
          ORDER BY a.no_acara ASC
        `,
        sql`
          SELECT
            a.no_acara, a.nama_acara, a.kategori, a.masa_jadual,
            MAX(kp.disahkan_pada) AS masa_selesai,
            ROUND(EXTRACT(EPOCH FROM (MAX(kp.disahkan_pada) - a.masa_jadual)) / 60.0)::int AS beza_minit
          FROM acara a
          JOIN keputusan kp ON kp.acara_id = a.id AND kp.disahkan = true
          WHERE a.kejohanan_id = ${kj.id}
            AND a.masa_jadual IS NOT NULL
            AND kp.disahkan_pada IS NOT NULL
          GROUP BY a.id, a.no_acara, a.nama_acara, a.kategori, a.masa_jadual
          ORDER BY beza_minit DESC
          LIMIT 8
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_tiket,
            COUNT(*) FILTER (WHERE jenis = 'sos_perubatan')::int AS bil_sos,
            COUNT(*) FILTER (WHERE jenis = 'bantahan_teknikal')::int AS bil_bantahan,
            COUNT(*) FILTER (WHERE jenis = 'aduan_logistik')::int AS bil_logistik,
            COUNT(*) FILTER (WHERE status_tiket IN ('selesai', 'ditolak'))::int AS bil_selesai,
            COALESCE(SUM(jumlah_pertaruhan) FILTER (WHERE wang_pertaruhan_status IN ('diterima', 'dilucuthak')), 0)::numeric(10,2) AS kutipan_pertaruhan,
            COALESCE(SUM(jumlah_pertaruhan) FILTER (WHERE wang_pertaruhan_status = 'dipulangkan'), 0)::numeric(10,2) AS pulangan_pertaruhan
          FROM aduan_bantahan
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_pegawai,
            COUNT(*) FILTER (WHERE hadir_checkin = true)::int AS pegawai_hadir,
            COUNT(*) FILTER (WHERE diganti_oleh IS NOT NULL AND diganti_oleh <> '')::int AS pegawai_diganti
          FROM pegawai_bertugas
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_kor,
            COUNT(*) FILTER (WHERE hadir_checkin = true)::int AS kor_hadir,
            COALESCE(SUM(jam_khidmat) FILTER (WHERE hadir_checkin = true), 0)::numeric(10,1) AS jumlah_jam_kor
          FROM kor_sukarelawan
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT
            COUNT(*)::int AS jenis_aset,
            COALESCE(SUM(kuantiti_jumlah), 0)::int AS jumlah_unit,
            COALESCE(SUM(kuantiti_keluar), 0)::int AS unit_belum_pulang,
            COALESCE(SUM(kuantiti_rosak), 0)::int AS unit_rosak_hilang
          FROM peralatan_aset
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT
            pp.id, pp.nama_peminjam, pp.stesen_lokasi, pp.kuantiti_ambil,
            pp.kuantiti_hilang_rosak, pp.status_pinjaman, pp.catatan_pulangan,
            pa.kod_aset, pa.nama_peralatan, pa.pemilik_sumber
          FROM peralatan_pinjaman pp
          JOIN peralatan_aset pa ON pa.id = pp.aset_id
          WHERE pp.kejohanan_id = ${kj.id}
            AND pp.status_pinjaman IN ('keluar', 'dipulangkan_defisit')
          ORDER BY pp.masa_keluar DESC
        `,
        sql`
          SELECT
            COUNT(*)::int AS jumlah_sijil,
            COUNT(*) FILTER (WHERE kategori_sijil = 'atlet_pencapaian')::int AS sijil_pencapaian,
            COUNT(*) FILTER (WHERE kategori_sijil = 'atlet_penyertaan')::int AS sijil_penyertaan,
            COUNT(*) FILTER (WHERE kategori_sijil = 'pegawai_petugas')::int AS sijil_pegawai_kor,
            COUNT(*) FILTER (WHERE kategori_sijil IN ('perasmi_vip', 'penaja_sponsor', 'agensi_ngo'))::int AS sijil_penghargaan
          FROM sijil_kejohanan
          WHERE kejohanan_id = ${kj.id}
        `,
        sql`
          SELECT COUNT(*)::int AS jumlah_penaja
          FROM penaja_kejohanan
          WHERE kejohanan_id = ${kj.id} AND aktif = true
        `,
        sql`
          SELECT kekuatan, kelemahan, cadangan_penambahbaikan, rumusan_pengerusi, disediakan_oleh, dikemaskini_pada
          FROM nota_postmortem
          WHERE kejohanan_id = ${kj.id}
          LIMIT 1
        `,
        sql`
          SELECT
            id, peringkat, nama_organisasi, nama_acara, kategori,
            unit, rekod_nilai, pemegang_rekod, kontinjen_pemegang, tahun_dicipta
          FROM rekod_induk
          WHERE peringkat = ${kj.peringkat}
          ORDER BY kategori ASC, nama_acara ASC
        `,
        sql`
          SELECT
            at.id AS atlet_id, at.nama_penuh, at.no_kp, at.kategori, at.no_bib,
            k.nama AS nama_kontinjen,
            a.no_acara, a.nama_acara, a.peringkat_pusingan, a.unit,
            kp.kedudukan, kp.catatan_nilai, kp.is_pecah_rekod
          FROM keputusan kp
          JOIN acara a ON a.id = kp.acara_id
          JOIN atlet at ON at.id = kp.atlet_id
          JOIN kontinjen k ON k.id = at.kontinjen_id
          WHERE kp.kejohanan_id = ${kj.id}
            AND kp.disahkan = true
            AND kp.status_atlet = 'OK'
            AND kp.kedudukan IS NOT NULL
            AND a.peringkat_pusingan = 'Akhir'
          ORDER BY k.nama ASC, at.nama_penuh ASC, kp.kedudukan ASC
        `,
        sql`
          SELECT
            at.id AS atlet_id, at.nama_penuh, at.no_kp, at.kategori, at.no_bib,
            k.nama AS nama_kontinjen
          FROM atlet at
          JOIN kontinjen k ON k.id = at.kontinjen_id
          WHERE at.kejohanan_id = ${kj.id}
          ORDER BY k.nama ASC, at.kategori ASC, at.nama_penuh ASC
        `,
      ]);

      return NextResponse.json({
        kejohanan: {
          id: kj.id,
          nama_kejohanan: kj.nama_kejohanan,
          kod_url: kj.kod_url,
          peringkat: kj.peringkat,
          penganjur: kj.penganjur,
          lokasi: kj.lokasi,
          tarikh_mula: kj.tarikh_mula,
          tarikh_tamat: kj.tarikh_tamat,
          dikunci_arkib: kj.dikunci_arkib,
        },
        ringkasanKontinjen,
        statAcara: statAcara[0],
        statAtlet: statAtlet[0],
        pecahanStatusAtlet: pecahanStatusAtlet[0],
        pecahanKodDq,
        senaraiPecahRekod,
        ketepatanJadual,
        statAduan: statAduan[0],
        statPegawai: statPegawai[0],
        statKor: statKor[0],
        statPeralatan: statPeralatan[0],
        defisitPeralatan,
        statSijil: statSijil[0],
        jumlahPenaja: statPenaja[0]?.jumlah_penaja || 0,
        notaSwot: notaRows[0] || {
          kekuatan: '',
          kelemahan: '',
          cadangan_penambahbaikan: '',
          rumusan_pengerusi: '',
          disediakan_oleh: '',
          dikemaskini_pada: null,
        },
        rekodIndukList,
        pajskPencapaian,
        pajskAtletSemua,
      });
    }

    // 2. SIMPAN REFLEKSI SWOT & RUMUSAN POSTMORTEM
    if (action === 'simpan_swot') {
      const {
        kekuatan = '',
        kelemahan = '',
        cadanganPenambahbaikan = '',
        rumusanPengerusi = '',
        disediakanOleh = '',
      } = body;

      await sql`
        INSERT INTO nota_postmortem (
          kejohanan_id, kekuatan, kelemahan, cadangan_penambahbaikan,
          rumusan_pengerusi, disediakan_oleh, dikemaskini_pada
        ) VALUES (
          ${kj.id},
          ${kekuatan.trim()},
          ${kelemahan.trim()},
          ${cadanganPenambahbaikan.trim()},
          ${rumusanPengerusi.trim()},
          ${disediakanOleh.trim()},
          now()
        )
        ON CONFLICT (kejohanan_id)
        DO UPDATE SET
          kekuatan = EXCLUDED.kekuatan,
          kelemahan = EXCLUDED.kelemahan,
          cadangan_penambahbaikan = EXCLUDED.cadangan_penambahbaikan,
          rumusan_pengerusi = EXCLUDED.rumusan_pengerusi,
          disediakan_oleh = EXCLUDED.disediakan_oleh,
          dikemaskini_pada = now()
      `;

      return NextResponse.json({
        ok: true,
        mesej: 'Nota refleksi SWOT & rumusan Postmortem berjaya disimpan ke Neon!',
      });
    }

    // 3. SYNC 1-KLIK PECAH REKOD KE BUKU REKOD INDUK MERENTAS TAHUN
    if (action === 'sync_rekod_induk') {
      const pecahRows = await sql`
        SELECT
          kp.catatan_nilai,
          a.nama_acara, a.kategori, a.enjin_acara, a.unit,
          COALESCE(at.nama_penuh, k.nama) AS pemegang_rekod,
          k.nama AS kontinjen_pemegang
        FROM keputusan kp
        JOIN acara a ON a.id = kp.acara_id
        JOIN kontinjen k ON k.id = kp.kontinjen_id
        LEFT JOIN atlet at ON at.id = kp.atlet_id
        WHERE kp.kejohanan_id = ${kj.id}
          AND kp.disahkan = true
          AND kp.is_pecah_rekod = true
          AND kp.catatan_nilai IS NOT NULL
      `;

      if (pecahRows.length === 0) {
        return NextResponse.json(
          { error: 'Tiada keputusan pecah rekod yang disahkan untuk disegerakkan.' },
          { status: 400 }
        );
      }

      const tahunKejohanan = kj.tarikh_mula
        ? new Date(kj.tarikh_mula).getFullYear()
        : new Date().getFullYear();

      let bilSync = 0;
      for (const r of pecahRows) {
        await sql`
          INSERT INTO rekod_induk (
            peringkat, nama_organisasi, nama_acara, kategori, enjin_acara, unit,
            rekod_nilai, pemegang_rekod, kontinjen_pemegang, tahun_dicipta, kejohanan_id, dikemaskini_pada
          ) VALUES (
            ${kj.peringkat},
            ${kj.penganjur},
            ${r.nama_acara},
            ${r.kategori},
            ${r.enjin_acara},
            ${r.unit},
            ${Number(r.catatan_nilai)},
            ${r.pemegang_rekod},
            ${r.kontinjen_pemegang},
            ${tahunKejohanan},
            ${kj.id},
            now()
          )
          ON CONFLICT (peringkat, nama_organisasi, nama_acara, kategori)
          DO UPDATE SET
            rekod_nilai = EXCLUDED.rekod_nilai,
            pemegang_rekod = EXCLUDED.pemegang_rekod,
            kontinjen_pemegang = EXCLUDED.kontinjen_pemegang,
            tahun_dicipta = EXCLUDED.tahun_dicipta,
            kejohanan_id = EXCLUDED.kejohanan_id,
            dikemaskini_pada = now()
        `;
        bilSync++;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Berjaya menyegerakkan ${bilSync} rekod baharu ke Buku Rekod Induk (${kj.peringkat.toUpperCase()})!`,
      });
    }

    // 4. TAMBAH REKOD SECARA MANUAL KE BUKU REKOD INDUK
    if (action === 'tambah_rekod_induk') {
      const {
        namaAcara,
        kategori,
        enjinAcara = 'balapan_individu',
        unit = 'saat',
        rekodNilai,
        pemegangRekod,
        kontinjenPemegang,
        tahunDicipta = new Date().getFullYear(),
      } = body;

      if (!namaAcara?.trim() || !kategori?.trim() || !rekodNilai || !pemegangRekod?.trim()) {
        return NextResponse.json(
          { error: 'Nama acara, kategori, catatan rekod, dan pemegang rekod wajib diisi.' },
          { status: 400 }
        );
      }

      await sql`
        INSERT INTO rekod_induk (
          peringkat, nama_organisasi, nama_acara, kategori, enjin_acara, unit,
          rekod_nilai, pemegang_rekod, kontinjen_pemegang, tahun_dicipta, kejohanan_id, dikemaskini_pada
        ) VALUES (
          ${kj.peringkat},
          ${kj.penganjur},
          ${namaAcara.trim()},
          ${kategori.trim().toUpperCase()},
          ${enjinAcara},
          ${unit},
          ${Number(rekodNilai)},
          ${pemegangRekod.trim()},
          ${(kontinjenPemegang || kj.penganjur).trim()},
          ${Number(tahunDicipta) || new Date().getFullYear()},
          ${kj.id},
          now()
        )
        ON CONFLICT (peringkat, nama_organisasi, nama_acara, kategori)
        DO UPDATE SET
          rekod_nilai = EXCLUDED.rekod_nilai,
          pemegang_rekod = EXCLUDED.pemegang_rekod,
          kontinjen_pemegang = EXCLUDED.kontinjen_pemegang,
          tahun_dicipta = EXCLUDED.tahun_dicipta,
          dikemaskini_pada = now()
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Rekod induk ${namaAcara.trim()} (${kategori.toUpperCase()}) berjaya disimpan.`,
      });
    }

    // 5. KUNCI / BUKA ARKIB KEJOHANAN
    if (action === 'toggle_arkib') {
      const { kunci } = body;
      await sql`
        UPDATE kejohanan
        SET dikunci_arkib = ${Boolean(kunci)}
        WHERE id = ${kj.id}
      `;
      return NextResponse.json({
        ok: true,
        mesej: kunci
          ? 'Kejohanan dikunci sebagai Arkib Rasmi kekal.'
          : 'Status kunci arkib kejohanan dibuka semula.',
      });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/postmortem] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses laporan postmortem.' }, { status: 500 });
  }
}