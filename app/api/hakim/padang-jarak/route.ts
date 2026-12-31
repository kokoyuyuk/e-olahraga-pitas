import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import {
  FormatPadangJarak,
  InputBarisPadang,
  kiraKedudukanPadangJarak,
} from '@/lib/enjinPadangJarak';

const FORMAT_SAH: FormatPadangJarak[] = ['kom_3_3', 'mssd_3_1', 'penuh_6', 'sekolah_3'];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { kod = 'demo-pitas', pin, action } = body;

    const kjRows = await sql`
      SELECT id, nama_kejohanan, kod_url, penganjur, lokasi, pin_hakim, pin_admin
      FROM kejohanan
      WHERE kod_url = ${kod}
      LIMIT 1
    `;

    if (kjRows.length === 0) {
      return NextResponse.json({ error: 'Kejohanan tidak ditemui.' }, { status: 404 });
    }

    const kj = kjRows[0];
    if (pin !== kj.pin_hakim && pin !== kj.pin_admin) {
      return NextResponse.json(
        { error: 'PIN Hakim atau Urus Setia tidak sah.' },
        { status: 401 }
      );
    }

    // 1. MUAT SENARAI ACARA PADANG JARAK & BALINGAN
    if (action === 'muat_acara') {
      const acaraList = await sql`
        SELECT
          a.id, a.no_acara, a.nama_acara, a.kategori, a.peringkat_pusingan,
          a.enjin_acara, a.unit, a.status, a.rekod_nilai,
          COALESCE(a.format_padang, 'kom_3_3') AS format_padang,
          a.had_kelayakan_ukuran,
          (SELECT COUNT(*)::int FROM keputusan kp WHERE kp.acara_id = a.id) AS bil_peserta
        FROM acara a
        WHERE a.kejohanan_id = ${kj.id}
          AND (
            a.enjin_acara = 'padang_jarak'
            OR a.unit = 'meter'
            OR a.nama_acara ~* '(peluru|cakera|lembing|tukul|lompat jauh|lompat kijang)'
          )
          AND a.nama_acara !~* '(lompat tinggi|lompat bergalah)'
        ORDER BY a.no_acara ASC, a.kategori ASC
      `;

      return NextResponse.json({
        kejohanan: {
          id: kj.id,
          nama_kejohanan: kj.nama_kejohanan,
          kod_url: kj.kod_url,
          penganjur: kj.penganjur,
          lokasi: kj.lokasi,
        },
        acaraList,
      });
    }

    // 2. MUAT BORANG SKOR SATU ACARA PADANG + SENARAI ATLET KATEGORI
    if (action === 'muat_borang') {
      const { acaraId } = body;
      if (!acaraId) {
        return NextResponse.json({ error: 'Sila pilih acara terlebih dahulu.' }, { status: 400 });
      }

      const acRows = await sql`
        SELECT
          id, no_acara, nama_acara, kategori, peringkat_pusingan,
          enjin_acara, unit, status, rekod_nilai,
          COALESCE(format_padang, 'kom_3_3') AS format_padang,
          had_kelayakan_ukuran
        FROM acara
        WHERE id = ${acaraId} AND kejohanan_id = ${kj.id}
        LIMIT 1
      `;

      if (acRows.length === 0) {
        return NextResponse.json({ error: 'Acara tidak ditemui.' }, { status: 404 });
      }
      const acara = acRows[0];

      const [pesertaRows, atletKategori] = await Promise.all([
        sql`
          SELECT
            kp.id AS keputusan_id,
            kp.atlet_id,
            kp.kontinjen_id,
            kp.kedudukan,
            kp.catatan_nilai,
            kp.status_atlet,
            kp.is_pecah_rekod,
            kp.disahkan,
            kp.percubaan_json,
            kp.nota_tie_breaker,
            kp.layak_akhir_padang,
            kp.susunan_giliran,
            at.nama_penuh,
            at.no_bib,
            k.nama AS nama_kontinjen,
            k.kod_kontinjen
          FROM keputusan kp
          JOIN atlet at ON at.id = kp.atlet_id
          JOIN kontinjen k ON k.id = kp.kontinjen_id
          WHERE kp.acara_id = ${acara.id} AND kp.kejohanan_id = ${kj.id}
          ORDER BY COALESCE(kp.susunan_giliran, 999) ASC, at.no_bib ASC, at.nama_penuh ASC
        `,
        sql`
          SELECT
            at.id AS atlet_id,
            at.kontinjen_id,
            at.nama_penuh,
            at.no_bib,
            at.kategori,
            k.nama AS nama_kontinjen,
            k.kod_kontinjen
          FROM atlet at
          JOIN kontinjen k ON k.id = at.kontinjen_id
          WHERE at.kejohanan_id = ${kj.id}
            AND UPPER(at.kategori) = UPPER(${acara.kategori})
          ORDER BY at.no_bib ASC, at.nama_penuh ASC
        `,
      ]);

      return NextResponse.json({
        acara,
        pesertaRows,
        atletKategori,
      });
    }

    // 3. TAMBAH ATLET (SEORANG ATAU SEMUA KATEGORI) KE BORANG MULA ACARA PADANG
    if (action === 'tambah_atlet_borang') {
      const { acaraId, atletIds = [] } = body as { acaraId: string; atletIds: string[] };
      if (!acaraId || atletIds.length === 0) {
        return NextResponse.json({ error: 'Tiada atlet dipilih.' }, { status: 400 });
      }

      const sediaRows = await sql`
        SELECT atlet_id FROM keputusan
        WHERE acara_id = ${acaraId} AND kejohanan_id = ${kj.id}
      `;
      const setSedia = new Set(sediaRows.map((r) => String(r.atlet_id)));
      let giliran = sediaRows.length + 1;
      let ditambah = 0;

      for (const aId of atletIds) {
        if (setSedia.has(aId)) continue;
        const atRows = await sql`
          SELECT id, kontinjen_id FROM atlet
          WHERE id = ${aId} AND kejohanan_id = ${kj.id}
          LIMIT 1
        `;
        if (atRows.length === 0) continue;

        await sql`
          INSERT INTO keputusan (
            kejohanan_id, acara_id, atlet_id, kontinjen_id,
            status_atlet, disahkan, percubaan_json, susunan_giliran
          ) VALUES (
            ${kj.id}, ${acaraId}, ${atRows[0].id}, ${atRows[0].kontinjen_id},
            'OK', false, '[]'::jsonb, ${giliran++}
          )
        `;
        setSedia.add(aId);
        ditambah++;
      }

      return NextResponse.json({
        ok: true,
        mesej:
          ditambah > 0
            ? `${ditambah} orang atlet ditambah ke senarai mula borang padang.`
            : 'Semua atlet yang dipilih sudah berada dalam borang.',
      });
    }

    // 4. SIMPAN SEMUA 6 PERCUBAAN, TOP-8, TIE-BREAKER & KEDUDUKAN KE NEON
    if (action === 'simpan_skor') {
      const {
        acaraId,
        formatPadang = 'kom_3_3',
        hadKelayakanUkuran = null,
        baris = [],
        tandakanTamat = false,
      } = body as {
        acaraId: string;
        formatPadang: FormatPadangJarak;
        hadKelayakanUkuran: number | null;
        baris: InputBarisPadang[];
        tandakanTamat: boolean;
      };

      const acRows = await sql`
        SELECT id, rekod_nilai, nama_acara, kategori
        FROM acara
        WHERE id = ${acaraId} AND kejohanan_id = ${kj.id}
        LIMIT 1
      `;

      if (acRows.length === 0) {
        return NextResponse.json({ error: 'Acara tidak ditemui.' }, { status: 404 });
      }

      const formatSah: FormatPadangJarak = FORMAT_SAH.includes(formatPadang)
        ? formatPadang
        : 'kom_3_3';
      const hadUkuranSah =
        hadKelayakanUkuran !== null && Number(hadKelayakanUkuran) > 0
          ? Number(hadKelayakanUkuran)
          : null;

      // Kira semula di sebelah pelayan untuk ketepatan penuh WA TR 25.22
      const rekodLama = acRows[0].rekod_nilai ? Number(acRows[0].rekod_nilai) : null;
      const hasilAkhir = kiraKedudukanPadangJarak(baris, formatSah, rekodLama);

      // Kemas kini konfigurasi format acara & status
      await sql`
        UPDATE acara
        SET
          format_padang = ${formatSah},
          had_kelayakan_ukuran = ${hadUkuranSah},
          status = CASE
            WHEN ${Boolean(tandakanTamat)} THEN 'tamat'
            WHEN status = 'dijadual' THEN 'berjalan'
            ELSE status
          END
        WHERE id = ${acaraId} AND kejohanan_id = ${kj.id}
      `;

      for (const h of hasilAkhir) {
        const wujud = await sql`
          SELECT id, disahkan
          FROM keputusan
          WHERE acara_id = ${acaraId} AND atlet_id = ${h.atlet_id} AND kejohanan_id = ${kj.id}
          LIMIT 1
        `;

        const jsonPercubaan = JSON.stringify(h.percubaan_bersih);

        if (wujud.length > 0) {
          await sql`
            UPDATE keputusan
            SET
              catatan_nilai = ${h.terbaik},
              kedudukan = ${h.kedudukan},
              status_atlet = ${h.status_akhir},
              is_pecah_rekod = ${h.is_pecah_rekod},
              percubaan_json = ${jsonPercubaan}::jsonb,
              nota_tie_breaker = ${h.nota_tie_breaker || null},
              layak_akhir_padang = ${h.layak_akhir},
              susunan_giliran = ${h.susunan_asal}
            WHERE id = ${wujud[0].id}
          `;
        } else {
          await sql`
            INSERT INTO keputusan (
              kejohanan_id, acara_id, atlet_id, kontinjen_id,
              catatan_nilai, kedudukan, status_atlet, is_pecah_rekod,
              disahkan, percubaan_json, nota_tie_breaker,
              layak_akhir_padang, susunan_giliran
            ) VALUES (
              ${kj.id}, ${acaraId}, ${h.atlet_id}, ${h.kontinjen_id},
              ${h.terbaik}, ${h.kedudukan}, ${h.status_akhir}, ${h.is_pecah_rekod},
              false, ${jsonPercubaan}::jsonb, ${h.nota_tie_breaker || null},
              ${h.layak_akhir}, ${h.susunan_asal}
            )
          `;
        }
      }

      const bilPecah = hasilAkhir.filter((h) => h.is_pecah_rekod).length;
      return NextResponse.json({
        ok: true,
        mesej: `Skor ${hasilAkhir.length} atlet (${acRows[0].nama_acara} ${acRows[0].kategori}) berjaya disimpan!${
          bilPecah > 0 ? ` 🔥 ${bilPecah} rekod baharu dikesan!` : ''
        } Urus Setia boleh sahkan keputusan di /admin.`,
      });
    }

    // 5. BUANG ATLET DARI BORANG (JIKA TERSILAP TAMBAH)
    if (action === 'buang_atlet_borang') {
      const { acaraId, atletId } = body;
      await sql`
        DELETE FROM keputusan
        WHERE acara_id = ${acaraId}
          AND atlet_id = ${atletId}
          AND kejohanan_id = ${kj.id}
          AND disahkan = false
      `;
      return NextResponse.json({ ok: true, mesej: 'Atlet dikeluarkan daripada borang acara ini.' });
    }

    return NextResponse.json({ error: 'Tindakan tidak dikenali.' }, { status: 400 });
  } catch (err) {
    console.error('[API /api/hakim/padang-jarak] Ralat:', err);
    return NextResponse.json(
      { error: 'Gagal memproses borang acara padang jarak.' },
      { status: 500 }
    );
  }
}