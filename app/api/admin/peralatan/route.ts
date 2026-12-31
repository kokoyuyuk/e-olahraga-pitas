import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

interface KeperluanStesen {
  stesen: string;
  acaraBerkaitan: string[];
  peralatanWajib: string[];
}

function binaSenaraiKeperluanStesen(
  acaraList: Array<{ nama_acara: string; enjin_acara: string }>
): KeperluanStesen[] {
  const keperluan: KeperluanStesen[] = [];

  const acaraBalapan = acaraList.filter(
    (a) => a.enjin_acara === 'balapan_individu' || a.enjin_acara === 'balapan_pasukan'
  );
  if (acaraBalapan.length > 0) {
    keperluan.push({
      stesen: 'Balapan, Pelepas & Garisan Penamat',
      acaraBerkaitan: Array.from(new Set(acaraBalapan.map((a) => a.nama_acara))).slice(0, 6),
      peralatanWajib: [
        'Pistol Pelepas / Strobe & Pembesar Suara',
        'Blok Permulaan (8 unit)',
        'Jam Randik Digital / Photo-Finish',
        'Baton Aluminium (4x100m & 4x400m)',
        'Bendera Hakim Merah & Putih + Kon Penanda Zon',
        'Walkie-Talkie UHF (Pelepas ↔ Penamat ↔ Urus Setia)',
      ],
    });
  }

  const adaLompatJauh = acaraList.some((a) =>
    /lompat jauh|lompat kijang/i.test(a.nama_acara)
  );
  if (adaLompatJauh) {
    keperluan.push({
      stesen: 'Stesen Lompat Jauh / Lompat Kijang',
      acaraBerkaitan: Array.from(
        new Set(
          acaraList
            .filter((a) => /lompat jauh|lompat kijang/i.test(a.nama_acara))
            .map((a) => a.nama_acara)
        )
      ),
      peralatanWajib: [
        'Pita Ukur Gentian Kaca 30m',
        'Papan Lonjakan & Plastisin Pengesan Batal',
        'Pencakar & Penyapu Pasir',
        'Penanda Jarak Rekod & Bendera Merah/Putih',
      ],
    });
  }

  const adaLompatTinggi = acaraList.some((a) => /lompat tinggi/i.test(a.nama_acara));
  if (adaLompatTinggi) {
    keperluan.push({
      stesen: 'Stesen Lompat Tinggi',
      acaraBerkaitan: ['Lompat Tinggi'],
      peralatanWajib: [
        'Tilam Pendaratan Keselamatan & Palang Gentian Kaca (2 unit)',
        'Tiang Lompat Tinggi Bertanda Ukuran',
        'Batang Pengukur Ketinggian (Measuring Stick)',
        'Bendera Merah & Putih + Papan Skor Ketinggian',
      ],
    });
  }

  const acaraBalingan = acaraList.filter((a) =>
    /peluru|cakera|lembing/i.test(a.nama_acara)
  );
  if (acaraBalingan.length > 0) {
    keperluan.push({
      stesen: 'Stesen Balingan (Peluru / Cakera / Lembing)',
      acaraBerkaitan: Array.from(new Set(acaraBalingan.map((a) => a.nama_acara))),
      peralatanWajib: [
        'Peluru Rasmi MSSM (5.0kg L18, 4.0kg L15/P18, 3.0kg P15, 2.72kg U12)',
        'Cakera Rasmi (1.5kg L18, 1.0kg L15/P18/P15) & Lembing (700g/600g/500g)',
        'Pita Ukur Gentian Kaca 50m / 100m',
        'Penimbang Digital (Semakan Berat Sebelum Pertandingan)',
        'Pancang Penanda Jarak, Tuala Pengering & Bendera Keselamatan',
      ],
    });
  }

  keperluan.push({
    stesen: 'Bilik Panggilan, Urus Setia & Pertolongan Cemas',
    acaraBerkaitan: ['Operasi Induk Kejohanan'],
    peralatanWajib: [
      'Gelang QR Tyvek / Pin Keselamatan & Nombor Bib',
      'Tablet / Laptop Urus Setia & Sambungan Kabel TV LED',
      'Peti Pertolongan Cemas, Beg Ais & Pengusung (Stretcher)',
      'Bekalan Air Minuman Pegawai & Khemah Stesen',
    ],
  });

  return keperluan;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, penganjur, pin_admin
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

    // 1. Muat inventori aset, log keluar-masuk & senarai semak keperluan stesen
    if (action === 'muat_data') {
      const [asetList, pinjamanList, acaraList] = await Promise.all([
        sql`
          SELECT
            id, kod_aset, nama_peralatan, kategori_alat, spesifikasi,
            pemilik_sumber, kuantiti_jumlah, kuantiti_keluar, kuantiti_rosak,
            status_semakan_teknikal, catatan, created_at
          FROM peralatan_aset
          WHERE kejohanan_id = ${kj.id}
          ORDER BY kategori_alat ASC, kod_aset ASC, nama_peralatan ASC
        `,
        sql`
          SELECT
            pp.id, pp.aset_id, pp.nama_peminjam, pp.stesen_lokasi,
            pp.kuantiti_ambil, pp.kuantiti_pulang, pp.kuantiti_hilang_rosak,
            pp.status_pinjaman, pp.masa_keluar, pp.masa_pulang, pp.catatan_pulangan,
            pa.kod_aset, pa.nama_peralatan, pa.spesifikasi, pa.pemilik_sumber
          FROM peralatan_pinjaman pp
          JOIN peralatan_aset pa ON pa.id = pp.aset_id
          WHERE pp.kejohanan_id = ${kj.id}
          ORDER BY
            CASE pp.status_pinjaman WHEN 'keluar' THEN 0 WHEN 'dipulangkan_defisit' THEN 1 ELSE 2 END,
            pp.masa_keluar DESC
        `,
        sql`
          SELECT nama_acara, enjin_acara
          FROM acara
          WHERE kejohanan_id = ${kj.id}
        `,
      ]);

      const jumlahUnit = asetList.reduce((acc, a) => acc + Number(a.kuantiti_jumlah || 0), 0);
      const unitKeluar = asetList.reduce((acc, a) => acc + Number(a.kuantiti_keluar || 0), 0);
      const unitRosak = asetList.reduce((acc, a) => acc + Number(a.kuantiti_rosak || 0), 0);
      const pinjamanBelumPulang = pinjamanList.filter(
        (p) => p.status_pinjaman === 'keluar'
      ).length;
      const pinjamanDefisit = pinjamanList.filter(
        (p) => p.status_pinjaman === 'dipulangkan_defisit'
      ).length;

      const keperluanStesen = binaSenaraiKeperluanStesen(
        acaraList as Array<{ nama_acara: string; enjin_acara: string }>
      );

      return NextResponse.json({
        kejohanan: {
          id: kj.id,
          nama_kejohanan: kj.nama_kejohanan,
          kod_url: kj.kod_url,
          penganjur: kj.penganjur,
        },
        asetList,
        pinjamanList,
        keperluanStesen,
        statistik: {
          jumlahJenisAset: asetList.length,
          jumlahUnit,
          unitKeluar,
          unitRosak,
          unitTersedia: Math.max(0, jumlahUnit - unitKeluar - unitRosak),
          pinjamanBelumPulang,
          pinjamanDefisit,
        },
      });
    }

    // 2. Tambah aset peralatan baharu ke inventori
    if (action === 'tambah_aset') {
      const {
        kodAset = '',
        namaPeralatan,
        kategoriAlat = 'Umum',
        spesifikasi = '',
        pemilikSumber = 'Stor Penganjur',
        kuantitiJumlah = 1,
        statusSemakanTeknikal = 'lulus',
        catatan = '',
      } = body;

      if (!namaPeralatan?.trim()) {
        return NextResponse.json({ error: 'Nama peralatan wajib diisi.' }, { status: 400 });
      }

      const bilRows = await sql`
        SELECT COUNT(*)::int AS bil FROM peralatan_aset WHERE kejohanan_id = ${kj.id}
      `;
      const kodFinal =
        kodAset.trim().toUpperCase() ||
        `ALT-${String((bilRows[0]?.bil || 0) + 1).padStart(3, '0')}`;

      await sql`
        INSERT INTO peralatan_aset (
          kejohanan_id, kod_aset, nama_peralatan, kategori_alat, spesifikasi,
          pemilik_sumber, kuantiti_jumlah, status_semakan_teknikal, catatan
        ) VALUES (
          ${kj.id},
          ${kodFinal},
          ${namaPeralatan.trim()},
          ${kategoriAlat.trim() || 'Umum'},
          ${spesifikasi.trim() || null},
          ${pemilikSumber.trim() || 'Stor Penganjur'},
          ${Math.max(1, Number(kuantitiJumlah) || 1)},
          ${statusSemakanTeknikal},
          ${catatan.trim() || null}
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: `Aset "${namaPeralatan.trim()}" (${kodFinal}) berjaya ditambah ke inventori.`,
      });
    }

    // 3. Muat 12 aset peralatan piawai olahraga MSSM (1-Klik Demo)
    if (action === 'muat_contoh_demo') {
      const contoh = [
        {
          kod: 'BAL-001',
          nama: 'Blok Permulaan Aluminium (Starting Block)',
          kat: 'Balapan',
          spek: 'Piawai WA — 8 lorong penuh',
          pemilik: 'Stor Kompleks Sukan Pitas',
          qty: 8,
          semak: 'lulus',
        },
        {
          kod: 'BAL-002',
          nama: 'Baton Lari Berganti-ganti Aluminium',
          kat: 'Balapan',
          spek: 'Panjang 30cm (Set 8 warna)',
          pemilik: 'Stor PPD Pitas',
          qty: 16,
          semak: 'lulus',
        },
        {
          kod: 'BAL-003',
          nama: 'Set Pistol Pelepas & Strobe LED',
          kat: 'Balapan',
          spek: 'Unit utama + 1 unit sandaran',
          pemilik: 'Pinjaman SMK Pinggan-Pinggan',
          qty: 2,
          semak: 'lulus',
        },
        {
          kod: 'BLG-001',
          nama: 'Peluru Lontar 5.00kg (L18)',
          kat: 'Balingan',
          spek: 'Besi tuang — disahkan timbangan 5.00kg',
          pemilik: 'Stor PPD Pitas',
          qty: 4,
          semak: 'lulus',
        },
        {
          kod: 'BLG-002',
          nama: 'Peluru Lontar 4.00kg (L15 / P18)',
          kat: 'Balingan',
          spek: 'Besi tuang — perlu semak timbangan pagi',
          pemilik: 'Pinjaman SMK Pitas',
          qty: 4,
          semak: 'perlu_semak',
        },
        {
          kod: 'BLG-003',
          nama: 'Cakera 1.50kg & 1.00kg (L18/L15/P)',
          kat: 'Balingan',
          spek: 'Rim besi getah piawai MSSM',
          pemilik: 'Pinjaman SMK Kanibongan',
          qty: 6,
          semak: 'lulus',
        },
        {
          kod: 'BLG-004',
          nama: 'Lembing Aluminium 700g & 600g',
          kat: 'Balingan',
          spek: 'Semak ketajaman hujung & balutan pemegang',
          pemilik: 'Stor Kompleks Sukan Pitas',
          qty: 6,
          semak: 'lulus',
        },
        {
          kod: 'LMP-001',
          nama: 'Palang Lompat Tinggi Gentian Kaca (4m)',
          kat: 'Lompatan',
          spek: '1 unit aktif + 2 unit gantian kecemasan',
          pemilik: 'Stor Kompleks Sukan Pitas',
          qty: 3,
          semak: 'lulus',
        },
        {
          kod: 'LMP-002',
          nama: 'Pencakar Pasir & Set Plastisin Lompat Jauh',
          kat: 'Lompatan',
          spek: 'Lengkap dengan papan perata pasir',
          pemilik: 'Stor Kompleks Sukan Pitas',
          qty: 2,
          semak: 'lulus',
        },
        {
          kod: 'TEK-001',
          nama: 'Pita Ukur Gentian Kaca 50 Meter',
          kat: 'Teknikal & Masa',
          spek: 'Tahan air — stesen lompat & balingan',
          pemilik: 'Stor PPD Pitas',
          qty: 6,
          semak: 'lulus',
        },
        {
          kod: 'TEK-002',
          nama: 'Jam Randik Digital (100-Lap Memory)',
          kat: 'Teknikal & Masa',
          spek: 'Bateri baharu dipasang — Hakim Penamat',
          pemilik: 'Pinjaman SMK Pinggan-Pinggan',
          qty: 12,
          semak: 'lulus',
        },
        {
          kod: 'KOM-001',
          nama: 'Walkie-Talkie UHF + Pengecas Meja',
          kat: 'Keselamatan & Am',
          spek: 'Saluran 1: Urus Setia | Saluran 2: Teknikal',
          pemilik: 'Stor PPD Pitas',
          qty: 10,
          semak: 'lulus',
        },
      ];

      let ditambah = 0;
      for (const c of contoh) {
        const wujud = await sql`
          SELECT id FROM peralatan_aset
          WHERE kejohanan_id = ${kj.id} AND kod_aset = ${c.kod}
          LIMIT 1
        `;
        if (wujud.length > 0) continue;

        await sql`
          INSERT INTO peralatan_aset (
            kejohanan_id, kod_aset, nama_peralatan, kategori_alat, spesifikasi,
            pemilik_sumber, kuantiti_jumlah, status_semakan_teknikal
          ) VALUES (
            ${kj.id}, ${c.kod}, ${c.nama}, ${c.kat}, ${c.spek},
            ${c.pemilik}, ${c.qty}, ${c.semak}
          )
        `;
        ditambah++;
      }

      return NextResponse.json({
        ok: true,
        mesej:
          ditambah > 0
            ? `${ditambah} peralatan piawai olahraga MSSM berjaya dimuatkan!`
            : 'Semua peralatan contoh sudah wujud dalam inventori.',
      });
    }

    // 4. Kemas kini status semakan teknikal (Lulus / Perlu Semak / Rosak)
    if (action === 'kemaskini_semakan') {
      const { asetId, statusSemakanTeknikal, catatan = '' } = body;
      await sql`
        UPDATE peralatan_aset
        SET
          status_semakan_teknikal = ${statusSemakanTeknikal},
          catatan = ${catatan.trim() || null}
        WHERE id = ${asetId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Status semakan teknikal dikemas kini.' });
    }

    // 5. KELUARKAN PERALATAN KE PADANG (Check-Out)
    if (action === 'keluar_alat') {
      const { asetId, namaPeminjam, stesenLokasi, kuantitiAmbil = 1 } = body;
      const qtyAmbil = Math.max(1, Number(kuantitiAmbil) || 1);

      if (!asetId || !namaPeminjam?.trim() || !stesenLokasi?.trim()) {
        return NextResponse.json(
          { error: 'Pilih peralatan, nama pegawai peminjam, dan stesen lokasi.' },
          { status: 400 }
        );
      }

      const asetRows = await sql`
        SELECT id, nama_peralatan, kuantiti_jumlah, kuantiti_keluar, kuantiti_rosak
        FROM peralatan_aset
        WHERE id = ${asetId} AND kejohanan_id = ${kj.id}
        LIMIT 1
      `;

      if (asetRows.length === 0) {
        return NextResponse.json({ error: 'Aset tidak ditemui.' }, { status: 404 });
      }

      const aset = asetRows[0];
      const bakiStor =
        Number(aset.kuantiti_jumlah) - Number(aset.kuantiti_keluar) - Number(aset.kuantiti_rosak);

      if (qtyAmbil > bakiStor) {
        return NextResponse.json(
          {
            error: `Baki stor tidak mencukupi! Hanya ${Math.max(0, bakiStor)} unit "${aset.nama_peralatan}" tersedia di stor sekarang.`,
          },
          { status: 400 }
        );
      }

      await sql`
        INSERT INTO peralatan_pinjaman (
          kejohanan_id, aset_id, nama_peminjam, stesen_lokasi, kuantiti_ambil, status_pinjaman
        ) VALUES (
          ${kj.id}, ${asetId}, ${namaPeminjam.trim()}, ${stesenLokasi.trim()}, ${qtyAmbil}, 'keluar'
        )
      `;

      await sql`
        UPDATE peralatan_aset
        SET kuantiti_keluar = kuantiti_keluar + ${qtyAmbil}
        WHERE id = ${asetId} AND kejohanan_id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        mesej: `${qtyAmbil} unit "${aset.nama_peralatan}" direkodkan KELUAR kepada ${namaPeminjam.trim()} (${stesenLokasi.trim()}).`,
      });
    }

    // 6. PULANGKAN PERALATAN KE STOR (Check-In — Lengkap atau Defisit Rosak/Hilang)
    if (action === 'pulang_alat') {
      const { pinjamanId, kuantitiPulang, kuantitiHilangRosak = 0, catatanPulangan = '' } = body;

      const pinjRows = await sql`
        SELECT id, aset_id, kuantiti_ambil, status_pinjaman
        FROM peralatan_pinjaman
        WHERE id = ${pinjamanId} AND kejohanan_id = ${kj.id}
        LIMIT 1
      `;

      if (pinjRows.length === 0) {
        return NextResponse.json({ error: 'Rekod pinjaman tidak ditemui.' }, { status: 404 });
      }

      const pinj = pinjRows[0];
      if (pinj.status_pinjaman !== 'keluar') {
        return NextResponse.json({ error: 'Rekod ini telah pun dipulangkan.' }, { status: 400 });
      }

      const ambil = Number(pinj.kuantiti_ambil);
      const rosakHilang = Math.max(0, Math.min(ambil, Number(kuantitiHilangRosak) || 0));
      const pulangBaik =
        kuantitiPulang !== undefined
          ? Math.max(0, Math.min(ambil, Number(kuantitiPulang)))
          : ambil - rosakHilang;

      if (pulangBaik + rosakHilang !== ambil) {
        return NextResponse.json(
          {
            error: `Jumlah pulang baik (${pulangBaik}) + rosak/hilang (${rosakHilang}) mesti sama dengan kuantiti diambil (${ambil}).`,
          },
          { status: 400 }
        );
      }

      const statusFinal = rosakHilang > 0 ? 'dipulangkan_defisit' : 'dipulangkan_lengkap';

      await sql`
        UPDATE peralatan_pinjaman
        SET
          kuantiti_pulang = ${pulangBaik},
          kuantiti_hilang_rosak = ${rosakHilang},
          status_pinjaman = ${statusFinal},
          masa_pulang = now(),
          catatan_pulangan = ${catatanPulangan.trim() || null}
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
            ? `Pemulangan direkodkan dengan DEFISIT (${rosakHilang} rosak/hilang). Akan dimasukkan ke Laporan Postmortem.`
            : 'Pemulangan peralatan disahkan LENGKAP dan baki stor dikemas kini!',
      });
    }

    // 7. Padam aset
    if (action === 'padam_aset') {
      const { asetId } = body;
      await sql`
        DELETE FROM peralatan_aset
        WHERE id = ${asetId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Rekod aset peralatan dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/peralatan] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses rekod peralatan.' }, { status: 500 });
  }
}