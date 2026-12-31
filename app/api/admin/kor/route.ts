import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { dapatkanTarikhMalaysia, janaPinHarian } from '@/lib/pinHarian';

function janaNoSiriKor(awalan: string, urutan: number) {
  const bersih = (awalan || 'OLH-2027')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const rawak = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${bersih}-KOR-${String(urutan).padStart(4, '0')}-${rawak}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, penganjur, pin_admin, pin_hakim, no_rujukan_sijil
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

    // 1. Muat senarai KOR, papan tugasan (dispatch), pinjaman alatan oleh KOR & PIN Harian
    if (action === 'muat_data') {
      const [korList, tugasanList, pinjamanKorAktif] = await Promise.all([
        sql`
          SELECT
            id, kod_kor, nama_penuh, no_kp, sekolah_kelas, unit_beruniform,
            no_telefon, unit_tugas, stesen_tetap, hadir_checkin, masa_checkin,
            jam_khidmat, catatan, created_at
          FROM kor_sukarelawan
          WHERE kejohanan_id = ${kj.id}
          ORDER BY unit_tugas ASC, kod_kor ASC, nama_penuh ASC
        `,
        sql`
          SELECT
            id, tajuk_tugas, lokasi_stesen, diarahkan_oleh, keutamaan,
            status_tugas, diambil_oleh_kor_id, diambil_oleh_nama, created_at, selesai_pada
          FROM tugasan_kor
          WHERE kejohanan_id = ${kj.id}
          ORDER BY
            CASE status_tugas WHEN 'menunggu' THEN 0 WHEN 'sedang_jalan' THEN 1 ELSE 2 END,
            CASE keutamaan WHEN 'segera' THEN 0 ELSE 1 END,
            created_at DESC
          LIMIT 60
        `,
        sql`
          SELECT
            pp.id, pp.nama_kor_pengambil, pp.diarahkan_oleh_pegawai, pp.stesen_lokasi,
            pp.kuantiti_ambil, pp.status_pinjaman, pp.masa_keluar,
            pa.kod_aset, pa.nama_peralatan
          FROM peralatan_pinjaman pp
          JOIN peralatan_aset pa ON pa.id = pp.aset_id
          WHERE pp.kejohanan_id = ${kj.id}
            AND pp.kor_id IS NOT NULL
            AND pp.status_pinjaman = 'keluar'
          ORDER BY pp.masa_keluar DESC
        `,
      ]);

      const tarikhHariIni = dapatkanTarikhMalaysia();
      const pinHarianHariIni = janaPinHarian(
        String(kj.id),
        String(kj.pin_hakim || '2027'),
        tarikhHariIni
      );

      const jumlahHadir = korList.filter((k) => k.hadir_checkin).length;
      const tugasanAktif = tugasanList.filter((t) => t.status_tugas !== 'selesai').length;

      return NextResponse.json({
        kejohanan: {
          id: kj.id,
          nama_kejohanan: kj.nama_kejohanan,
          kod_url: kj.kod_url,
          penganjur: kj.penganjur,
          pin_harian_hari_ini: pinHarianHariIni,
          tarikh_pin_harian: tarikhHariIni,
        },
        korList,
        tugasanList,
        pinjamanKorAktif,
        statistik: {
          jumlahKor: korList.length,
          jumlahHadir,
          tugasanAktif,
          alatanDiTanganKor: pinjamanKorAktif.length,
        },
      });
    }

    // 2. Tambah seorang ahli KOR / Sukarelawan
    if (action === 'tambah_kor') {
      const {
        kodKor = '',
        namaPenuh,
        noKp = '',
        sekolahKelas,
        unitBeruniform = 'KRS / Sukarelawan Sukan',
        noTelefon = '',
        unitTugas = 'Quartermaster & Peralatan',
        stesenTetap = 'Stor Pusat / Bergerak',
        jamKhidmat = 8,
        catatan = '',
      } = body;

      if (!namaPenuh?.trim() || !sekolahKelas?.trim()) {
        return NextResponse.json(
          { error: 'Nama penuh dan sekolah/kelas wajib diisi.' },
          { status: 400 }
        );
      }

      const bilRows = await sql`
        SELECT COUNT(*)::int AS bil FROM kor_sukarelawan WHERE kejohanan_id = ${kj.id}
      `;
      const kodFinal =
        kodKor.trim().toUpperCase() ||
        `KOR-${String((bilRows[0]?.bil || 0) + 1).padStart(3, '0')}`;

      await sql`
        INSERT INTO kor_sukarelawan (
          kejohanan_id, kod_kor, nama_penuh, no_kp, sekolah_kelas,
          unit_beruniform, no_telefon, unit_tugas, stesen_tetap, jam_khidmat, catatan
        ) VALUES (
          ${kj.id},
          ${kodFinal},
          ${namaPenuh.trim()},
          ${noKp.trim() || null},
          ${sekolahKelas.trim()},
          ${unitBeruniform.trim() || 'Sukarelawan Sukan'},
          ${noTelefon.trim() || null},
          ${unitTugas.trim() || 'Quartermaster & Peralatan'},
          ${stesenTetap.trim() || 'Stor Pusat / Bergerak'},
          ${Number(jamKhidmat) || 8},
          ${catatan.trim() || null}
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Ahli KOR "${namaPenuh.trim()}" (${kodFinal}) berjaya didaftarkan!`,
      });
    }

    // 3. Import pukal ahli KOR daripada Excel / APDM
    if (action === 'import_pukal_kor') {
      const {
        teksPukal = '',
        unitTugasLalai = 'Quartermaster & Peralatan',
        jamLalai = 16,
      } = body as { teksPukal: string; unitTugasLalai: string; jamLalai: number };

      const baris = teksPukal
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter((b) => b.length > 0);

      if (baris.length === 0) {
        return NextResponse.json({ error: 'Tiada baris data untuk diimport.' }, { status: 400 });
      }

      const bilRows = await sql`
        SELECT COUNT(*)::int AS bil FROM kor_sukarelawan WHERE kejohanan_id = ${kj.id}
      `;
      let nombor = (bilRows[0]?.bil || 0) + 1;
      let berjaya = 0;

      for (const b of baris) {
        const pemisah = b.includes('\t') ? '\t' : b.includes('|') ? '|' : ',';
        const kolum = b.split(pemisah).map((k) => k.trim());
        const nama = kolum[0];
        if (!nama || nama.toLowerCase() === 'nama' || nama.toLowerCase() === 'nama penuh') continue;

        const noKp = kolum[1] || '';
        const sekolahKelas = kolum[2] || 'Pasukan KOR Kejohanan';
        const uniform = kolum[3] || 'Sukarelawan Sukan';
        const unitTugas = kolum[4] || unitTugasLalai;
        const stesen = kolum[5] || 'Stor Pusat / Bergerak';
        const jam = Number(kolum[6]) || Number(jamLalai) || 16;
        const kodFinal = `KOR-${String(nombor++).padStart(3, '0')}`;

        await sql`
          INSERT INTO kor_sukarelawan (
            kejohanan_id, kod_kor, nama_penuh, no_kp, sekolah_kelas,
            unit_beruniform, unit_tugas, stesen_tetap, jam_khidmat
          ) VALUES (
            ${kj.id}, ${kodFinal}, ${nama}, ${noKp || null}, ${sekolahKelas},
            ${uniform}, ${unitTugas}, ${stesen}, ${jam}
          )
        `;
        berjaya++;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Berjaya mengimport ${berjaya} orang ahli KOR / Sukarelawan!`,
      });
    }

    // 4. Muat 8 ahli KOR contoh (KRS, Pengakap, PBSM, Kadet Polis, Pengawas Sukan)
    if (action === 'muat_contoh_kor') {
      const contoh = [
        {
          kod: 'KOR-001',
          nama: 'Muhammad Syafiq bin Rosli',
          kp: '090415-12-0321',
          kelas: 'SMK Pinggan-Pinggan (5 Sains)',
          uniform: 'Kadet Remaja Sekolah (KRS)',
          unit: 'Quartermaster & Peralatan',
          stesen: 'Stor Pusat & Balapan',
          jam: 24,
        },
        {
          kod: 'KOR-002',
          nama: 'Mohd Farhan bin Jainudin',
          kp: '090822-12-0415',
          kelas: 'SMK Pinggan-Pinggan (5 MPV)',
          uniform: 'Pengakap',
          unit: 'Quartermaster & Peralatan',
          stesen: 'Stesen Balingan (Peluru/Cakera)',
          jam: 24,
        },
        {
          kod: 'KOR-003',
          nama: 'Alvin Anak Jaimon',
          kp: '100211-12-0519',
          kelas: 'SMK Pitas (4 Cekal)',
          uniform: 'Kadet Polis',
          unit: 'Quartermaster & Peralatan',
          stesen: 'Stesen Lompat Jauh & Tinggi',
          jam: 24,
        },
        {
          kod: 'KOR-004',
          nama: 'Nur Aina Syahirah binti Karim',
          kp: '091103-12-0612',
          kelas: 'SMK Pinggan-Pinggan (5 Akaun)',
          uniform: 'PBSM',
          unit: 'Bantu Perubatan & Kebajikan',
          stesen: 'Khemah Pertolongan Cemas',
          jam: 24,
        },
        {
          kod: 'KOR-005',
          nama: 'Dayang Syazwani binti Masri',
          kp: '100618-12-0724',
          kelas: 'SMK Pitas (4 Amanah)',
          uniform: 'Puteri Islam (PPIM)',
          unit: 'Runner Keputusan & Hadiah',
          stesen: 'Garisan Penamat ↔ Urus Setia',
          jam: 24,
        },
        {
          kod: 'KOR-006',
          nama: 'Daniel bin Gimbang',
          kp: '090327-12-0833',
          kelas: 'SMK Kanibongan (5 Sukan)',
          uniform: 'Pengawas Sukan',
          unit: 'Bantu Balapan & Blok Mula',
          stesen: 'Garisan Permulaan 100m/200m',
          jam: 24,
        },
        {
          kod: 'KOR-007',
          nama: 'Siti Nurul Huda binti Awang',
          kp: '100909-12-0948',
          kelas: 'SMK Pinggan-Pinggan (4 Sains)',
          uniform: 'PBSM',
          unit: 'Kebajikan & Agihan Air Hakim',
          stesen: 'Semua Stesen Padang',
          jam: 16,
        },
        {
          kod: 'KOR-008',
          nama: 'Ryan Junior bin Majid',
          kp: '100114-12-0287',
          kelas: 'SMK Pinggan-Pinggan (4 MPV)',
          uniform: 'Pengakap',
          unit: 'Kebersihan & Kawalan Trek',
          stesen: 'Sempadan Balapan & Khemah',
          jam: 16,
        },
      ];

      let ditambah = 0;
      for (const c of contoh) {
        const wujud = await sql`
          SELECT id FROM kor_sukarelawan
          WHERE kejohanan_id = ${kj.id} AND kod_kor = ${c.kod}
          LIMIT 1
        `;
        if (wujud.length > 0) continue;

        await sql`
          INSERT INTO kor_sukarelawan (
            kejohanan_id, kod_kor, nama_penuh, no_kp, sekolah_kelas,
            unit_beruniform, unit_tugas, stesen_tetap, jam_khidmat
          ) VALUES (
            ${kj.id}, ${c.kod}, ${c.nama}, ${c.kp}, ${c.kelas},
            ${c.uniform}, ${c.unit}, ${c.stesen}, ${c.jam}
          )
        `;
        ditambah++;
      }

      return NextResponse.json({
        ok: true,
        mesej:
          ditambah > 0
            ? `${ditambah} orang ahli KOR contoh (KRS, Pengakap, PBSM, Kadet Polis & Pengawas Sukan) berjaya dimuatkan!`
            : 'Semua ahli KOR contoh sudah wujud dalam senarai.',
      });
    }

    // 5. Tukar status hadir manual oleh Guru Penasihat
    if (action === 'toggle_checkin') {
      const { korId, hadir } = body;
      await sql`
        UPDATE kor_sukarelawan
        SET
          hadir_checkin = ${Boolean(hadir)},
          masa_checkin = ${hadir ? new Date().toISOString() : null}
        WHERE id = ${korId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Status kehadiran KOR dikemas kini.' });
    }

    // 6. Hantar Arahan Tugas Pantas ke Pasukan KOR (Dispatch)
    if (action === 'tambah_tugas') {
      const { tajukTugas, lokasiStesen, diarahkanOleh = 'Urus Setia / Ketua Teknikal', keutamaan = 'biasa' } = body;
      if (!tajukTugas?.trim() || !lokasiStesen?.trim()) {
        return NextResponse.json(
          { error: 'Arahan tugas dan lokasi stesen wajib diisi.' },
          { status: 400 }
        );
      }

      await sql`
        INSERT INTO tugasan_kor (
          kejohanan_id, tajuk_tugas, lokasi_stesen, diarahkan_oleh, keutamaan, status_tugas
        ) VALUES (
          ${kj.id},
          ${tajukTugas.trim()},
          ${lokasiStesen.trim()},
          ${diarahkanOleh.trim() || 'Urus Setia'},
          ${keutamaan === 'segera' ? 'segera' : 'biasa'},
          'menunggu'
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Arahan tugas "${tajukTugas.trim()}" telah dihantar ke skrin pasukan KOR!`,
      });
    }

    // 7. Sahkan selesai / padam tugasan
    if (action === 'selesai_tugas') {
      const { tugasId } = body;
      await sql`
        UPDATE tugasan_kor
        SET status_tugas = 'selesai', selesai_pada = now()
        WHERE id = ${tugasId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Tugasan ditandakan selesai.' });
    }

    if (action === 'padam_tugas') {
      const { tugasId } = body;
      await sql`DELETE FROM tugasan_kor WHERE id = ${tugasId} AND kejohanan_id = ${kj.id}`;
      return NextResponse.json({ ok: true, mesej: 'Tugasan dipadam.' });
    }

    // 8. JANA 1-KLIK e-SIJIL KHIDMAT BAKTI KOR (PAJSK) — Terus masuk ke enjin e-Sijil QR!
    if (action === 'jana_sijil_kor') {
      const korRows = await sql`
        SELECT kod_kor, nama_penuh, no_kp, sekolah_kelas, unit_beruniform, unit_tugas, jam_khidmat
        FROM kor_sukarelawan
        WHERE kejohanan_id = ${kj.id}
      `;

      if (korRows.length === 0) {
        return NextResponse.json(
          { error: 'Belum ada ahli KOR berdaftar untuk dijana sijil.' },
          { status: 400 }
        );
      }

      const sediaRows = await sql`
        SELECT LOWER(nama_penerima) AS nama
        FROM sijil_kejohanan
        WHERE kejohanan_id = ${kj.id}
          AND peranan_atau_pencapaian LIKE 'KOR / SUKARELAWAN%'
      `;
      const setSedia = new Set(sediaRows.map((r) => String(r.nama)));

      const countRows = await sql`
        SELECT COUNT(*)::int AS jumlah FROM sijil_kejohanan WHERE kejohanan_id = ${kj.id}
      `;
      let urutan = (countRows[0]?.jumlah || 0) + 1;
      let bil = 0;

      for (const k of korRows) {
        if (setSedia.has(k.nama_penuh.toLowerCase())) continue;

        await sql`
          INSERT INTO sijil_kejohanan (
            kejohanan_id, no_siri, kategori_sijil, nama_penerima, no_kp_atau_kod,
            organisasi_kontinjen, peranan_atau_pencapaian, butiran_tambahan
          ) VALUES (
            ${kj.id},
            ${janaNoSiriKor(kj.no_rujukan_sijil, urutan++)},
            'pegawai_petugas',
            ${k.nama_penuh},
            ${k.no_kp || k.kod_kor},
            ${`${k.sekolah_kelas} (${k.unit_beruniform})`},
            ${`KOR / SUKARELAWAN KEJOHANAN — ${k.unit_tugas.toUpperCase()}`},
            ${`Khidmat Bakti Rasmi: ${k.jam_khidmat || 8} Jam • Kod Tugas: ${k.kod_kor} (Rujukan Markah PAJSK)`}
          )
        `;
        setSedia.add(k.nama_penuh.toLowerCase());
        bil++;
      }

      return NextResponse.json({
        ok: true,
        mesej:
          bil > 0
            ? `Berjaya menjana ${bil} e-Sijil Khidmat Bakti KOR (Berverifikasi QR & Rujukan PAJSK)!`
            : 'Semua ahli KOR sudah mempunyai e-Sijil Khidmat Bakti.',
      });
    }

    // 9. Padam ahli KOR
    if (action === 'padam_kor') {
      const { korId } = body;
      await sql`DELETE FROM kor_sukarelawan WHERE id = ${korId} AND kejohanan_id = ${kj.id}`;
      return NextResponse.json({ ok: true, mesej: 'Ahli KOR dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/kor] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses pengurusan KOR.' }, { status: 500 });
  }
}