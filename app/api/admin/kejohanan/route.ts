import { NextRequest, NextResponse , connection } from 'next/server';
import { sql } from '@/lib/db';

function janaKodUrl(teks: string) {
  return teks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function GET() {
  await connection();
  try {
    const senarai = await sql`
      SELECT
        kj.id, kj.nama_kejohanan, kj.kod_url, kj.peringkat,
        kj.penganjur, kj.lokasi, kj.tarikh_mula, kj.tarikh_tamat,
        kj.status_pendaftaran, kj.bonus_pecah_rekod,
        kj.had_acara_individu, kj.had_acara_pasukan,
        kj.nama_penandatangan, kj.jawatan_penandatangan,
        kj.no_rujukan_sijil, kj.dikunci_arkib,
        (SELECT COUNT(*)::int FROM kontinjen k WHERE k.kejohanan_id = kj.id) AS bil_kontinjen,
        (SELECT COUNT(*)::int FROM acara a WHERE a.kejohanan_id = kj.id) AS bil_acara,
        (SELECT COUNT(*)::int FROM atlet at WHERE at.kejohanan_id = kj.id) AS bil_atlet
      FROM kejohanan kj
      ORDER BY kj.created_at DESC
    `;

    return NextResponse.json({ senarai });
  } catch (err) {
    console.error('[API GET /api/admin/kejohanan] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memuatkan senarai kejohanan.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    // 1. CIPTA KEJOHANAN BAHARU (Mod Sekolah / MSSD / MSSN)
    if (action === 'cipta_kejohanan') {
      const {
        namaKejohanan,
        kodUrl,
        peringkat = 'sekolah',
        penganjur,
        lokasi = '',
        tarikhMula,
        tarikhTamat,
        pinAdmin = '123456',
        pinHakim = '2027',
        hadIndividu = 3,
        hadPasukan = 2,
        bonusPecahRekod = 5,
        namaPenandatangan = 'Pegawai Pendidikan Daerah / Pengetua',
        jawatanPenandatangan = 'Pengerusi Jawatankuasa Pengelola',
        noRujukanSijil = 'OLH/2027',
        janaRumahSukan = false,
      } = body;

      if (!namaKejohanan?.trim() || !penganjur?.trim() || !tarikhMula) {
        return NextResponse.json(
          { error: 'Nama kejohanan, penganjur, dan tarikh mula wajib diisi.' },
          { status: 400 }
        );
      }

      const kodBersih = janaKodUrl(kodUrl?.trim() || namaKejohanan);
      if (!kodBersih) {
        return NextResponse.json({ error: 'Kod URL tidak sah.' }, { status: 400 });
      }

      const sedia = await sql`SELECT id FROM kejohanan WHERE kod_url = ${kodBersih} LIMIT 1`;
      if (sedia.length > 0) {
        return NextResponse.json(
          { error: `Kod URL "${kodBersih}" sudah digunakan. Sila pilih kod lain (cth: ${kodBersih}-2027).` },
          { status: 409 }
        );
      }

      const inserted = await sql`
        INSERT INTO kejohanan (
          nama_kejohanan, kod_url, peringkat, penganjur, lokasi,
          tarikh_mula, tarikh_tamat, status_pendaftaran,
          pin_admin, pin_hakim, had_acara_individu, had_acara_pasukan,
          bonus_pecah_rekod, nama_penandatangan, jawatan_penandatangan, no_rujukan_sijil
        ) VALUES (
          ${namaKejohanan.trim()},
          ${kodBersih},
          ${peringkat},
          ${penganjur.trim()},
          ${lokasi.trim() || null},
          ${tarikhMula},
          ${tarikhTamat || tarikhMula},
          'buka',
          ${pinAdmin.trim() || '123456'},
          ${pinHakim.trim() || '2027'},
          ${Number(hadIndividu) || 3},
          ${Number(hadPasukan) || 2},
          ${Number(bonusPecahRekod) || 5},
          ${namaPenandatangan.trim()},
          ${jawatanPenandatangan.trim()},
          ${noRujukanSijil.trim() || 'OLH/2027'}
        ) RETURNING id, kod_url, nama_kejohanan
      `;

      const kejohananId = inserted[0].id;

      // Opsyen 1-klik jana 4 Rumah Sukan lalai bagi Mod Sekolah
      if (janaRumahSukan) {
        const rumahLalai = [
          { kod: 'MRH', nama: 'Rumah Merah (Wira)', warna: '#DC2626', pin: '1001' },
          { kod: 'BRU', nama: 'Rumah Biru (Satria)', warna: '#2563EB', pin: '1002' },
          { kod: 'HJU', nama: 'Rumah Hijau (Perwira)', warna: '#16A34A', pin: '1003' },
          { kod: 'KNG', nama: 'Rumah Kuning (Pahlawan)', warna: '#D97706', pin: '1004' },
        ];
        for (const r of rumahLalai) {
          await sql`
            INSERT INTO kontinjen (kejohanan_id, kod_kontinjen, nama, warna_hex, pin_pengurus)
            VALUES (${kejohananId}, ${r.kod}, ${r.nama}, ${r.warna}, ${r.pin})
          `;
        }
      }

      // Masukkan 1 pengumuman alu-aluan automatik untuk Live Ticker
      await sql`
        INSERT INTO pengumuman (kejohanan_id, tajuk, mesej, jenis, papar_di_ticker, papar_skrin_penuh, aktif)
        VALUES (
          ${kejohananId},
          'SELAMAT DATANG',
          ${`Selamat datang ke ${namaKejohanan.trim()} anjuran ${penganjur.trim()}. Ikuti keputusan rasmi secara langsung di sini.`},
          'info_umum',
          true,
          false,
          true
        )
      `;

      return NextResponse.json({
        ok: true,
        kodUrl: kodBersih,
        mesej: `Kejohanan "${namaKejohanan.trim()}" berjaya dicipta dengan kod URL: ${kodBersih}`,
      });
    }

    // Semua tindakan di bawah memerlukan pengesahan PIN Admin bagi kejohanan berkenaan
    const { kod, pin } = body;
    const kjRows = await sql`
      SELECT
        id, nama_kejohanan, kod_url, peringkat, penganjur, lokasi,
        pin_admin, pin_hakim, status_pendaftaran, bonus_pecah_rekod,
        had_acara_individu, had_acara_pasukan,
        nama_penandatangan, jawatan_penandatangan, no_rujukan_sijil, dikunci_arkib
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    if (pin !== kj.pin_admin) {
      return NextResponse.json({ error: 'PIN Admin kejohanan ini tidak sah.' }, { status: 401 });
    }

    // 2. MUAT KONTINJEN & TETAPAN PENUH KEJOHANAN
    if (action === 'muat_butiran') {
      const kontinjenList = await sql`
        SELECT
          id, kod_kontinjen, nama, warna_hex, pin_pengurus,
          mata_sukantara, emas, perak, gangsa, jumlah_mata
        FROM kontinjen
        WHERE kejohanan_id = ${kj.id}
        ORDER BY kod_kontinjen ASC
      `;
      return NextResponse.json({ kejohanan: kj, kontinjenList });
    }

    // 3. TAMBAH KONTINJEN (Sekolah / Rumah Sukan)
    if (action === 'tambah_kontinjen') {
      const { kodKontinjen, nama, warnaHex = '#2563EB', pinPengurus, mataSukantara = 0 } = body;
      if (!kodKontinjen?.trim() || !nama?.trim() || !pinPengurus?.trim()) {
        return NextResponse.json(
          { error: 'Kod kontinjen, nama, dan PIN pengurus wajib diisi.' },
          { status: 400 }
        );
      }

      await sql`
        INSERT INTO kontinjen (kejohanan_id, kod_kontinjen, nama, warna_hex, pin_pengurus, mata_sukantara)
        VALUES (
          ${kj.id},
          ${kodKontinjen.trim().toUpperCase()},
          ${nama.trim()},
          ${warnaHex},
          ${pinPengurus.trim()},
          ${Number(mataSukantara) || 0}
        )
      `;

      return NextResponse.json({ ok: true, mesej: `Kontinjen "${nama.trim()}" berjaya ditambah.` });
    }

    // 4. KEMAS KINI KONTINJEN (Nama, PIN Pengurus & Mata Sukantara)
    if (action === 'kemaskini_kontinjen') {
      const { kontinjenId, nama, warnaHex, pinPengurus, mataSukantara } = body;
      await sql`
        UPDATE kontinjen
        SET
          nama = ${nama.trim()},
          warna_hex = ${warnaHex},
          pin_pengurus = ${pinPengurus.trim()},
          mata_sukantara = ${Number(mataSukantara) || 0},
          jumlah_mata = (COALESCE(mata_acara, 0) + COALESCE(mata_bonus, 0) + ${Number(mataSukantara) || 0})
        WHERE id = ${kontinjenId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Maklumat kontinjen & mata sukantara dikemas kini.' });
    }

    // 5. PADAM KONTINJEN
    if (action === 'padam_kontinjen') {
      const { kontinjenId } = body;
      await sql`
        DELETE FROM kontinjen
        WHERE id = ${kontinjenId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Kontinjen dipadam.' });
    }

    // 6. KEMAS KINI TETAPAN PENANDATANGAN SIJIL & KUNCI ARKIB
    if (action === 'kemaskini_tetapan') {
      const {
        namaPenandatangan,
        jawatanPenandatangan,
        noRujukanSijil,
        dikunciArkib,
        pinHakim,
        bonusPecahRekod,
      } = body;

      await sql`
        UPDATE kejohanan
        SET
          nama_penandatangan = ${namaPenandatangan?.trim() || kj.nama_penandatangan},
          jawatan_penandatangan = ${jawatanPenandatangan?.trim() || kj.jawatan_penandatangan},
          no_rujukan_sijil = ${noRujukanSijil?.trim() || kj.no_rujukan_sijil},
          dikunci_arkib = ${Boolean(dikunciArkib)},
          pin_hakim = ${pinHakim?.trim() || kj.pin_hakim},
          bonus_pecah_rekod = ${Number(bonusPecahRekod ?? kj.bonus_pecah_rekod)}
        WHERE id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        mesej: 'Tetapan penandatangan e-Sijil, PIN dan arkib berjaya disimpan.',
      });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API POST /api/admin/kejohanan] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses pengurusan kejohanan.' }, { status: 500 });
  }
}