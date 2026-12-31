import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { janaPinHarian } from '@/lib/pinHarian';

export async function GET(req: NextRequest) {
  try {
    const kod = req.nextUrl.searchParams.get('kod') || 'demo-pitas';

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

    const [korList, asetList, pinjamanAktif, tugasanAktif] = await Promise.all([
      sql`
        SELECT
          id, kod_kor, nama_penuh, sekolah_kelas, unit_beruniform,
          unit_tugas, stesen_tetap, hadir_checkin, masa_checkin, jam_khidmat
        FROM kor_sukarelawan
        WHERE kejohanan_id = ${kj.id}
        ORDER BY kod_kor ASC, nama_penuh ASC
      `,
      sql`
        SELECT
          id, kod_aset, nama_peralatan, kategori_alat, spesifikasi,
          pemilik_sumber, kuantiti_jumlah, kuantiti_keluar, kuantiti_rosak,
          status_semakan_teknikal
        FROM peralatan_aset
        WHERE kejohanan_id = ${kj.id}
        ORDER BY kategori_alat ASC, kod_aset ASC
      `,
      sql`
        SELECT
          pp.id, pp.aset_id, pp.kor_id, pp.nama_peminjam, pp.nama_kor_pengambil,
          pp.diarahkan_oleh_pegawai, pp.stesen_lokasi, pp.kuantiti_ambil,
          pp.status_pinjaman, pp.masa_keluar,
          pa.kod_aset, pa.nama_peralatan, pa.pemilik_sumber
        FROM peralatan_pinjaman pp
        JOIN peralatan_aset pa ON pa.id = pp.aset_id
        WHERE pp.kejohanan_id = ${kj.id}
          AND pp.status_pinjaman = 'keluar'
        ORDER BY pp.masa_keluar DESC
      `,
      sql`
        SELECT
          id, tajuk_tugas, lokasi_stesen, diarahkan_oleh, keutamaan,
          status_tugas, diambil_oleh_kor_id, diambil_oleh_nama, created_at
        FROM tugasan_kor
        WHERE kejohanan_id = ${kj.id}
          AND status_tugas IN ('menunggu', 'sedang_jalan')
        ORDER BY
          CASE keutamaan WHEN 'segera' THEN 0 ELSE 1 END,
          created_at DESC
        LIMIT 30
      `,
    ]);

    return NextResponse.json({
      kejohanan: kj,
      korList,
      asetList,
      pinjamanAktif,
      tugasanAktif,
    });
  } catch (err) {
    console.error('[API GET /api/kor] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan portal lapangan KOR.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pinHarian = '', action } = body;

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
            'PIN Harian tidak sah. Sila dapatkan 4-digit PIN hari ini daripada Guru Penasihat KOR atau Urus Setia.',
        },
        { status: 401 }
      );
    }

    // 1. Sahkan Lapor Diri Harian KOR
    if (action === 'lapor_diri') {
      const { korId } = body;
      const updated = await sql`
        UPDATE kor_sukarelawan
        SET hadir_checkin = true, masa_checkin = now()
        WHERE id = ${korId} AND kejohanan_id = ${kj.id}
        RETURNING nama_penuh, kod_kor, unit_tugas
      `;
      if (updated.length === 0) {
        return NextResponse.json({ error: 'Rekod ahli KOR tidak ditemui.' }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        mesej: `Selamat bertugas ${updated[0].nama_penuh} (${updated[0].kod_kor})! Kehadiran & jam PAJSK anda telah direkodkan.`,
      });
    }

    // 2. KOR AMBIL PERALATAN DARI STOR ATAS ARAHAN PEGAWAI (Check-Out)
    if (action === 'kor_keluar_alat') {
      const { korId, asetId, diarahkanOlehPegawai, stesenLokasi, kuantitiAmbil = 1 } = body;
      const qtyAmbil = Math.max(1, Number(kuantitiAmbil) || 1);

      if (!korId || !asetId || !diarahkanOlehPegawai?.trim() || !stesenLokasi?.trim()) {
        return NextResponse.json(
          {
            error:
              'Pilih profil KOR anda, peralatan, nama pegawai yang mengarahkan, dan stesen tujuan.',
          },
          { status: 400 }
        );
      }

      const [korRows, asetRows] = await Promise.all([
        sql`
          SELECT id, kod_kor, nama_penuh
          FROM kor_sukarelawan
          WHERE id = ${korId} AND kejohanan_id = ${kj.id}
          LIMIT 1
        `,
        sql`
          SELECT id, nama_peralatan, kuantiti_jumlah, kuantiti_keluar, kuantiti_rosak
          FROM peralatan_aset
          WHERE id = ${asetId} AND kejohanan_id = ${kj.id}
          LIMIT 1
        `,
      ]);

      if (korRows.length === 0) {
        return NextResponse.json({ error: 'Profil KOR tidak sah.' }, { status: 404 });
      }
      if (asetRows.length === 0) {
        return NextResponse.json({ error: 'Peralatan tidak ditemui.' }, { status: 404 });
      }

      const kor = korRows[0];
      const aset = asetRows[0];
      const bakiStor =
        Number(aset.kuantiti_jumlah) - Number(aset.kuantiti_keluar) - Number(aset.kuantiti_rosak);

      if (qtyAmbil > bakiStor) {
        return NextResponse.json(
          {
            error: `Baki stor tidak cukup! Hanya ${Math.max(0, bakiStor)} unit "${aset.nama_peralatan}" tersedia sekarang.`,
          },
          { status: 400 }
        );
      }

      // Gabungkan nama KOR + Pegawai Pengarah dalam nama_peminjam supaya terus jelas di /admin/peralatan
      const labelPeminjam = `${kor.nama_penuh} [${kor.kod_kor}] • Arahan: ${diarahkanOlehPegawai.trim()}`;

      await sql`
        INSERT INTO peralatan_pinjaman (
          kejohanan_id, aset_id, kor_id, nama_peminjam, nama_kor_pengambil,
          diarahkan_oleh_pegawai, stesen_lokasi, kuantiti_ambil, status_pinjaman
        ) VALUES (
          ${kj.id},
          ${asetId},
          ${kor.id},
          ${labelPeminjam},
          ${`${kor.nama_penuh} (${kor.kod_kor})`},
          ${diarahkanOlehPegawai.trim()},
          ${stesenLokasi.trim()},
          ${qtyAmbil},
          'keluar'
        )
      `;

      await sql`
        UPDATE peralatan_aset
        SET kuantiti_keluar = kuantiti_keluar + ${qtyAmbil}
        WHERE id = ${asetId} AND kejohanan_id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        mesej: `BERJAYA! ${qtyAmbil} unit "${aset.nama_peralatan}" direkod keluar oleh ${kor.nama_penuh} ke ${stesenLokasi.trim()} (Arahan: ${diarahkanOlehPegawai.trim()}).`,
      });
    }

    // 3. KOR PULANGKAN PERALATAN KE STOR (Check-In)
    if (action === 'kor_pulang_alat') {
      const { pinjamanId, korId, kuantitiHilangRosak = 0, catatanPulangan = '' } = body;

      const [pinjRows, korRows] = await Promise.all([
        sql`
          SELECT id, aset_id, kuantiti_ambil, status_pinjaman
          FROM peralatan_pinjaman
          WHERE id = ${pinjamanId} AND kejohanan_id = ${kj.id}
          LIMIT 1
        `,
        sql`
          SELECT nama_penuh, kod_kor
          FROM kor_sukarelawan
          WHERE id = ${korId} AND kejohanan_id = ${kj.id}
          LIMIT 1
        `,
      ]);

      if (pinjRows.length === 0) {
        return NextResponse.json({ error: 'Rekod pinjaman tidak ditemui.' }, { status: 404 });
      }
      const pinj = pinjRows[0];
      if (pinj.status_pinjaman !== 'keluar') {
        return NextResponse.json({ error: 'Peralatan ini sudah pun dipulangkan.' }, { status: 400 });
      }

      const ambil = Number(pinj.kuantiti_ambil);
      const rosakHilang = Math.max(0, Math.min(ambil, Number(kuantitiHilangRosak) || 0));
      const pulangBaik = ambil - rosakHilang;
      const statusFinal = rosakHilang > 0 ? 'dipulangkan_defisit' : 'dipulangkan_lengkap';
      const pemulang = korRows[0] ? `${korRows[0].nama_penuh} (${korRows[0].kod_kor})` : 'KOR';
      const catatanFinal = catatanPulangan.trim()
        ? `Dipulangkan oleh ${pemulang}: ${catatanPulangan.trim()}`
        : `Dipulangkan lengkap ke stor oleh ${pemulang}`;

      await sql`
        UPDATE peralatan_pinjaman
        SET
          kuantiti_pulang = ${pulangBaik},
          kuantiti_hilang_rosak = ${rosakHilang},
          status_pinjaman = ${statusFinal},
          masa_pulang = now(),
          catatan_pulangan = ${catatanFinal}
        WHERE id = ${pinjamanId} AND kejohanan_id = ${kj.id}
      `;

      await sql`
        UPDATE peralatan_aset
        SET
          kuantiti_keluar = GREATEST(0, kuantiti_keluar - ${ambil}),
          kuantiti_rosak = kuantiti_rosak + ${rosakHilang}
        WHERE id = ${pinj.aset_id} AND kejohanan_id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        mesej:
          rosakHilang > 0
            ? `Pemulangan direkodkan oleh ${pemulang} dengan ${rosakHilang} unit rosak/hilang.`
            : `Terima kasih ${pemulang}! Pemulangan lengkap telah dikemas kini ke stor utama.`,
      });
    }

    // 4. KOR SAHUT / SELESAIKAN ARAHAN TUGAS (DISPATCH)
    if (action === 'ambil_tugas') {
      const { tugasId, korId } = body;
      const korRows = await sql`
        SELECT id, kod_kor, nama_penuh
        FROM kor_sukarelawan
        WHERE id = ${korId} AND kejohanan_id = ${kj.id}
        LIMIT 1
      `;
      if (korRows.length === 0) {
        return NextResponse.json({ error: 'Pilih profil KOR anda dahulu.' }, { status: 400 });
      }
      const kor = korRows[0];

      await sql`
        UPDATE tugasan_kor
        SET
          status_tugas = 'sedang_jalan',
          diambil_oleh_kor_id = ${kor.id},
          diambil_oleh_nama = ${`${kor.nama_penuh} (${kor.kod_kor})`}
        WHERE id = ${tugasId} AND kejohanan_id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Tugasan diambil alih oleh ${kor.nama_penuh}. Sila tekan Selesai selepas siap!`,
      });
    }

    if (action === 'selesai_tugas') {
      const { tugasId } = body;
      await sql`
        UPDATE tugasan_kor
        SET status_tugas = 'selesai', selesai_pada = now()
        WHERE id = ${tugasId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Syabas! Tugasan telah disahkan SELESAI.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak sah.' }, { status: 400 });
  } catch (err) {
    console.error('[API POST /api/kor] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses operasi KOR.' }, { status: 500 });
  }
}