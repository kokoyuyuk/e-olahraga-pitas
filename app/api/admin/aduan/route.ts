import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

function janaNoResitBantahan(urutan: number) {
  const tahun = new Date().getFullYear();
  const rawak = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `RES-BTH-${tahun}-${String(urutan).padStart(4, '0')}-${rawak}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, pin_admin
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

    // 1. Muat semua tiket SOS, Bantahan & Logistik + statistik SLA & Resit
    if (action === 'muat_data') {
      const aduanList = await sql`
        SELECT
          ab.id, ab.jenis, ab.keutamaan, ab.acara_id, ab.kontinjen_id,
          ab.nama_pelapor, ab.peranan_pelapor, ab.no_telefon, ab.lokasi_stesen,
          ab.tajuk, ab.butiran, ab.dalam_tempoh_30m, ab.wang_pertaruhan_status,
          ab.no_resit, ab.jumlah_pertaruhan, ab.kaedah_bayaran,
          ab.masa_bayaran, ab.diterima_oleh, ab.masa_pulangan, ab.catatan_kewangan,
          ab.status_tiket, ab.keputusan_rasmi, ab.tindakan_oleh,
          ab.created_at, ab.selesai_pada,
          a.no_acara, a.nama_acara, a.kategori,
          k.nama AS nama_kontinjen, k.kod_kontinjen
        FROM aduan_bantahan ab
        LEFT JOIN acara a ON a.id = ab.acara_id
        LEFT JOIN kontinjen k ON k.id = ab.kontinjen_id
        WHERE ab.kejohanan_id = ${kj.id}
        ORDER BY
          CASE WHEN ab.jenis = 'sos_perubatan' AND ab.status_tiket IN ('baharu', 'dalam_tindakan') THEN 0 ELSE 1 END,
          CASE ab.status_tiket WHEN 'baharu' THEN 1 WHEN 'dalam_tindakan' THEN 2 ELSE 3 END,
          ab.created_at DESC
      `;

      const sosAktif = aduanList.filter(
        (a) =>
          a.jenis === 'sos_perubatan' &&
          (a.status_tiket === 'baharu' || a.status_tiket === 'dalam_tindakan')
      ).length;
      const bantahanAktif = aduanList.filter(
        (a) =>
          a.jenis === 'bantahan_teknikal' &&
          (a.status_tiket === 'baharu' || a.status_tiket === 'dalam_tindakan')
      ).length;
      const logistikAktif = aduanList.filter(
        (a) =>
          a.jenis === 'aduan_logistik' &&
          (a.status_tiket === 'baharu' || a.status_tiket === 'dalam_tindakan')
      ).length;
      const jumlahSelesai = aduanList.filter(
        (a) => a.status_tiket === 'selesai' || a.status_tiket === 'ditolak'
      ).length;

      return NextResponse.json({
        kejohanan: { id: kj.id, nama_kejohanan: kj.nama_kejohanan, kod_url: kj.kod_url },
        aduanList,
        ringkasan: {
          jumlahSemua: aduanList.length,
          sosAktif,
          bantahanAktif,
          logistikAktif,
          jumlahSelesai,
        },
      });
    }

    // 2. Kemas kini status tiket, bayaran pertaruhan (Auto-Jana No. Resit) & keputusan Juri Rayuan
    if (action === 'kemaskini_tiket') {
      const {
        tiketId,
        statusTiket,
        wangPertaruhanStatus = 'tidak_berkaitan',
        jumlahPertaruhan = 200,
        kaedahBayaran = 'Tunai',
        diterimaOleh = '',
        catatanKewangan = '',
        keputusanRasmi = '',
        tindakanOleh = 'Urus Setia / Juri Rayuan',
      } = body;

      const sediaRows = await sql`
        SELECT id, jenis, no_resit, masa_bayaran, masa_pulangan
        FROM aduan_bantahan
        WHERE id = ${tiketId} AND kejohanan_id = ${kj.id}
        LIMIT 1
      `;

      if (sediaRows.length === 0) {
        return NextResponse.json({ error: 'Tiket tidak ditemui.' }, { status: 404 });
      }

      const sedia = sediaRows[0];
      const sudahBayar = ['diterima', 'dipulangkan', 'dilucuthak'].includes(wangPertaruhanStatus);

      let noResitFinal: string | null = sedia.no_resit;
      let masaBayaranFinal: string | null = sedia.masa_bayaran;
      let masaPulanganFinal: string | null = sedia.masa_pulangan;

      if (sedia.jenis === 'bantahan_teknikal' && sudahBayar) {
        if (!noResitFinal) {
          const bilResitRows = await sql`
            SELECT COUNT(*)::int AS jumlah
            FROM aduan_bantahan
            WHERE kejohanan_id = ${kj.id} AND no_resit IS NOT NULL
          `;
          noResitFinal = janaNoResitBantahan((bilResitRows[0]?.jumlah || 0) + 1);
        }
        if (!masaBayaranFinal) {
          masaBayaranFinal = new Date().toISOString();
        }
        if (wangPertaruhanStatus === 'dipulangkan' && !masaPulanganFinal) {
          masaPulanganFinal = new Date().toISOString();
        } else if (wangPertaruhanStatus !== 'dipulangkan') {
          masaPulanganFinal = null;
        }
      }

      const penerimaFinal =
        diterimaOleh.trim() || tindakanOleh.trim() || 'Bendahari / Urus Setia Kejohanan';

      await sql`
        UPDATE aduan_bantahan
        SET
          status_tiket = ${statusTiket},
          wang_pertaruhan_status = ${wangPertaruhanStatus},
          no_resit = ${noResitFinal},
          jumlah_pertaruhan = ${Number(jumlahPertaruhan) || 200},
          kaedah_bayaran = ${kaedahBayaran || 'Tunai'},
          masa_bayaran = ${masaBayaranFinal},
          diterima_oleh = ${sudahBayar ? penerimaFinal : null},
          masa_pulangan = ${masaPulanganFinal},
          catatan_kewangan = ${catatanKewangan.trim() || null},
          keputusan_rasmi = ${keputusanRasmi.trim() || null},
          tindakan_oleh = ${tindakanOleh.trim() || 'Urus Setia'},
          selesai_pada = CASE
            WHEN ${statusTiket} IN ('selesai', 'ditolak') THEN COALESCE(selesai_pada, now())
            ELSE NULL
          END
        WHERE id = ${tiketId} AND kejohanan_id = ${kj.id}
      `;

      return NextResponse.json({
        ok: true,
        noResit: noResitFinal,
        mesej: noResitFinal
          ? `Tindakan disimpan & Resit Rasmi (${noResitFinal}) sedia untuk dicetak!`
          : 'Status tiket dan catatan tindakan rasmi dikemas kini.',
      });
    }

    // 3. Siarkan Amaran Kecemasan terus ke TV Screen
    if (action === 'siar_amaran_tv') {
      const { tajuk, mesej } = body;
      if (!tajuk?.trim() || !mesej?.trim()) {
        return NextResponse.json({ error: 'Tajuk dan mesej diperlukan.' }, { status: 400 });
      }

      await sql`
        INSERT INTO pengumuman (
          kejohanan_id, tajuk, mesej, jenis, papar_di_ticker, papar_skrin_penuh, aktif
        ) VALUES (
          ${kj.id},
          ${tajuk.trim()},
          ${mesej.trim()},
          'kecemasan',
          true,
          true,
          true
        )
      `;

      return NextResponse.json({
        ok: true,
        mesej: 'Breaking Alert Kecemasan telah disiarkan terus ke Skrin Besar (/skrin) & Portal Live!',
      });
    }

    // 4. Padam tiket
    if (action === 'padam_tiket') {
      const { tiketId } = body;
      await sql`
        DELETE FROM aduan_bantahan
        WHERE id = ${tiketId} AND kejohanan_id = ${kj.id}
      `;
      return NextResponse.json({ ok: true, mesej: 'Rekod tiket dipadam.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/admin/aduan] Ralat:', err);
    return NextResponse.json({ error: 'Gagal memproses kawalan aduan.' }, { status: 500 });
  }
}