import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { dapatkanTarikhMalaysia, janaPinHarian } from '@/lib/pinHarian';

const PERANAN_SAH = ['Ketua', 'Penolong Ketua', 'Ahli'] as const;

function sahkanPeranan(teks: string): 'Ketua' | 'Penolong Ketua' | 'Ahli' {
  const bersih = (teks || '').trim().toLowerCase();
  if (bersih.includes('penolong')) return 'Penolong Ketua';
  if (bersih.includes('ketua') || bersih.includes('pengerusi')) return 'Ketua';
  return 'Ahli';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, penganjur, lokasi, pin_admin, pin_hakim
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

    // 1. Muat senarai penuh pegawai, analisis stesen & PIN Harian aktif hari ini
    if (action === 'muat_data') {
      const pegawaiList = await sql`
        SELECT
          id, nama_penuh, no_kp, sekolah_organisasi, no_telefon,
          hari_bertugas, sesi, jawatankuasa_stesen, peranan,
          hadir_checkin, masa_checkin, diganti_oleh, jam_bertugas, catatan, created_at
        FROM pegawai_bertugas
        WHERE kejohanan_id = ${kj.id}
        ORDER BY
          hari_bertugas ASC,
          jawatankuasa_stesen ASC,
          CASE peranan WHEN 'Ketua' THEN 1 WHEN 'Penolong Ketua' THEN 2 ELSE 3 END,
          nama_penuh ASC
      `;

      const stesenMap = new Map<
        string,
        { stesen: string; jumlah: number; hadir: number; diganti: number }
      >();

      for (const p of pegawaiList) {
        const kunci = String(p.jawatankuasa_stesen);
        if (!stesenMap.has(kunci)) {
          stesenMap.set(kunci, { stesen: kunci, jumlah: 0, hadir: 0, diganti: 0 });
        }
        const item = stesenMap.get(kunci)!;
        item.jumlah += 1;
        if (p.hadir_checkin) item.hadir += 1;
        if (p.diganti_oleh) item.diganti += 1;
      }

      const ringkasanStesen = Array.from(stesenMap.values()).sort(
        (a, b) => a.hadir / Math.max(a.jumlah, 1) - b.hadir / Math.max(b.jumlah, 1)
      );

      const jumlahHadir = pegawaiList.filter((p) => p.hadir_checkin).length;
      const jumlahDiganti = pegawaiList.filter((p) => Boolean(p.diganti_oleh)).length;

      const tarikhHariIni = dapatkanTarikhMalaysia();
      const pinHarianHariIni = janaPinHarian(
        String(kj.id),
        String(kj.pin_hakim || '2027'),
        tarikhHariIni
      );

      return NextResponse.json({
        kejohanan: {
          id: kj.id,
          nama_kejohanan: kj.nama_kejohanan,
          kod_url: kj.kod_url,
          penganjur: kj.penganjur,
          lokasi: kj.lokasi,
          pin_hakim: kj.pin_hakim,
          pin_harian_hari_ini: pinHarianHariIni,
          tarikh_pin_harian: tarikhHariIni,
        },
        pegawaiList,
        ringkasanStesen,
        statistik: {
          jumlahPegawai: pegawaiList.length,
          jumlahHadir,
          belumHadir: pegawaiList.length - jumlahHadir,
          jumlahDiganti,
        },
      });
    }

    // 2. Tambah seorang pegawai bertugas
    if (action === 'tambah_pegawai') {
      const {
        namaPenuh,
        noKp = '',
        sekolahOrganisasi,
        noTelefon = '',
        hariBertugas = 'Hari 1',
        sesi = 'Sepanjang Hari',
        jawatankuasaStesen,
        peranan = 'Ahli',
        jamBertugas = 8,
        catatan = '',
      } = body;

      if (!namaPenuh?.trim() || !sekolahOrganisasi?.trim() || !jawatankuasaStesen?.trim()) {
        return NextResponse.json(
          { error: 'Nama penuh, sekolah/organisasi, dan jawatankuasa/stesen wajib diisi.' },
          { status: 400 }
        );
      }

      const perananFinal = PERANAN_SAH.includes(peranan) ? peranan : sahkanPeranan(peranan);

      await sql`
        INSERT INTO pegawai_bertugas (
          kejohanan_id, nama_penuh, no_kp, sekolah_organisasi, no_telefon,
          hari_bertugas, sesi, jawatankuasa_stesen, peranan, jam_bertugas, catatan
        ) VALUES (
          ${kj.id},
          ${namaPenuh.trim()},
          ${noKp.trim() || null},
          ${sekolahOrganisasi.trim()},
          ${noTelefon.trim() || null},
          ${hariBertugas.trim() || 'Hari 1'},
          ${sesi.trim() || 'Sepanjang Hari'},
          ${jawatankuasaStesen.trim()},
          ${perananFinal},
          ${Number(jamBertugas) || 8},
          ${catatan.trim() || null}
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Pegawai "${namaPenuh.trim()}" berjaya didaftarkan ke stesen ${jawatankuasaStesen.trim()}.`,
      });
    }

    // 3. Import pukal daripada salinan Excel / CSV
    if (action === 'import_pukal') {
      const {
        teksPukal = '',
        hariLalai = 'Hari 1',
        sesiLalai = 'Sepanjang Hari',
        jamLalai = 8,
      } = body as {
        teksPukal: string;
        hariLalai: string;
        sesiLalai: string;
        jamLalai: number;
      };

      const baris = teksPukal
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter((b) => b.length > 0);

      if (baris.length === 0) {
        return NextResponse.json({ error: 'Tiada baris data untuk diimport.' }, { status: 400 });
      }

      let berjaya = 0;
      for (const b of baris) {
        const pemisah = b.includes('\t') ? '\t' : b.includes('|') ? '|' : ',';
        const kolum = b.split(pemisah).map((k) => k.trim());
        const nama = kolum[0];
        if (!nama || nama.toLowerCase() === 'nama' || nama.toLowerCase() === 'nama penuh') continue;

        const noKp = kolum[1] || '';
        const sekolah = kolum[2] || kj.penganjur;
        const stesen = kolum[3] || 'Urus Setia / Teknikal';
        const peranan = sahkanPeranan(kolum[4] || 'Ahli');
        const hari = kolum[5] || hariLalai;
        const sesi = kolum[6] || sesiLalai;
        const jam = Number(kolum[7]) || Number(jamLalai) || 8;
        const tel = kolum[8] || '';

        await sql`
          INSERT INTO pegawai_bertugas (
            kejohanan_id, nama_penuh, no_kp, sekolah_organisasi, no_telefon,
            hari_bertugas, sesi, jawatankuasa_stesen, peranan, jam_bertugas
          ) VALUES (
            ${kj.id}, ${nama}, ${noKp || null}, ${sekolah}, ${tel || null},
            ${hari}, ${sesi}, ${stesen}, ${peranan}, ${jam}
          )
        `;
        berjaya++;
      }

      return NextResponse.json({
        ok: true,
        mesej: `Berjaya mengimport ${berjaya} orang pegawai bertugas!`,
      });
    }

    // 4. Muat 8 pegawai contoh
    if (action === 'muat_contoh_demo') {
      const contoh = [
        {
          nama: 'Cikgu Mohd Azlan bin Sulaiman',
          kp: '840512-12-5123',
          sekolah: 'SMK Pinggan-Pinggan',
          tel: '013-8812201',
          stesen: 'Hakim Penamat & Penjaga Masa',
          peranan: 'Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Sepanjang Hari',
          jam: 24,
        },
        {
          nama: 'Cikgu Dayang Norazlina binti Osman',
          kp: '880920-12-5412',
          sekolah: 'SMK Pitas',
          tel: '019-8213302',
          stesen: 'Hakim Penamat & Penjaga Masa',
          peranan: 'Ahli',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Sepanjang Hari',
          jam: 24,
        },
        {
          nama: 'Cikgu Christopher bin Jaimon',
          kp: '850311-12-5311',
          sekolah: 'SMK Pinggan-Pinggan',
          tel: '014-6714403',
          stesen: 'Bilik Panggilan (Call Room)',
          peranan: 'Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Sepanjang Hari',
          jam: 24,
        },
        {
          nama: 'Cikgu Ronalluis bin Gimbang',
          kp: '860718-12-5099',
          sekolah: 'SMK Pinggan-Pinggan',
          tel: '016-8315504',
          stesen: 'Hakim Lompat Jauh & Lompat Tinggi',
          peranan: 'Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Sepanjang Hari',
          jam: 24,
        },
        {
          nama: 'Cikgu Nazilin binti Masri',
          kp: '871104-12-5288',
          sekolah: 'SMK Pinggan-Pinggan',
          tel: '013-5526605',
          stesen: 'Urus Setia, Statistik & e-Sijil',
          peranan: 'Penolong Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Sepanjang Hari',
          jam: 24,
        },
        {
          nama: 'Cikgu Roslan bin Majid',
          kp: '820419-12-5677',
          sekolah: 'SMK Kanibongan',
          tel: '012-8417706',
          stesen: 'Pelepas & Penolong Pelepas',
          peranan: 'Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Pagi',
          jam: 12,
        },
        {
          nama: 'Cikgu Siti Rahmah binti Karim',
          kp: '900125-12-5844',
          sekolah: 'SK Pekan Pitas II',
          tel: '017-8918807',
          stesen: 'Hadiah, Podium & Protokol',
          peranan: 'Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Petang',
          jam: 12,
        },
        {
          nama: 'Encik Hafizuddin bin Salleh',
          kp: '910808-12-5931',
          sekolah: 'PPD Pitas / Teknikal',
          tel: '011-3219908',
          stesen: 'Peralatan, Logistik & Keselamatan',
          peranan: 'Ketua',
          hari: 'Hari 1 - Hari 3',
          sesi: 'Sepanjang Hari',
          jam: 24,
        },
      ];

      let ditambah = 0;
      for (const c of contoh) {
        const wujud = await sql`
          SELECT id FROM pegawai_bertugas
          WHERE kejohanan_id = ${kj.id} AND LOWER(nama_penuh) = LOWER(${c.nama})
          LIMIT 1
        `;
        if (wujud.length > 0) continue;

        await sql`
          INSERT INTO pegawai_bertugas (
            kejohanan_id, nama_penuh, no_kp, sekolah_organisasi, no_telefon,
            hari_bertugas, sesi, jawatankuasa_stesen, peranan, jam_bertugas
          ) VALUES (
            ${kj.id}, ${c.nama}, ${c.kp}, ${c.sekolah}, ${c.tel},
            ${c.hari}, ${c.sesi}, ${c.stesen}, ${c.peranan}, ${c.jam}
          )
        `;
        ditambah++;
      }

      return NextResponse.json({
        ok: true,
        mesej:
          ditambah > 0
            ? `${ditambah} pegawai bertugas contoh berjaya dimasukkan!`
            : 'Semua pegawai contoh sudah ada dalam senarai.',
      });
    }

    // 5. Tukar status Check-In manual
    if (action === 'toggle_checkin') {
      const { pegawaiId, hadir } = body;
      await sql`
        UPDATE pegawai_bertugas
        SET
          hadir_checkin = ${Boolean(hadir)},
          masa_checkin = ${hadir ? new Date().toISOString() : null}
        WHERE id = ${pegawaiId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Status kehadiran pegawai dikemas kini.' });
    }

    // 6. Rekod Pengganti (Relief)
    if (action === 'rekod_ganti') {
      const { pegawaiId, digantiOleh = '', catatan = '', tandaHadir = true } = body;
      await sql`
        UPDATE pegawai_bertugas
        SET
          diganti_oleh = ${digantiOleh.trim() || null},
          catatan = ${catatan.trim() || null},
          hadir_checkin = ${Boolean(digantiOleh.trim() ? tandaHadir : false)},
          masa_checkin = ${digantiOleh.trim() && tandaHadir ? new Date().toISOString() : null}
        WHERE id = ${pegawaiId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({
        ok: true,
        mesej: digantiOleh.trim()
          ? `Pengganti "${digantiOleh.trim()}" berjaya direkodkan.`
          : 'Rekod pengganti dibersihkan.',
      });
    }

    // 7. Padam pegawai
    if (action === 'padam_pegawai') {
      const { pegawaiId } = body;
      await sql`
        DELETE FROM pegawai_bertugas
        WHERE id = ${pegawaiId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Rekod pegawai dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/pegawai] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses jadual pegawai.' }, { status: 500 });
  }
}