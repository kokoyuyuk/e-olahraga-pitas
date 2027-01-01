'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ClipboardCheck,
  BookOpen,
  Lock,
  Flame,
  Trash2,
  Send,
  Radio,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Tv,
  ShieldCheck,
  Ruler,
  TrendingUp,
  Wind,
  Printer,
  FileSpreadsheet,
} from 'lucide-react';
import LogoMssdPitas from '@/components/LogoMssdPitas';
import BukuPoketHakimModal, { RujukanAcara } from '@/components/BukuPoketHakimModal';
import PanelStartListHakim, { PenapisStartList } from '@/components/PanelStartListHakim';
import KawalanStatusWA from '@/components/KawalanStatusWA';
import ModalSemakPenghakiman from '@/components/ModalSemakPenghakiman';
import BorangHakimCetakA4 from '@/components/BorangHakimCetakA4';
import {
  HasilSemakTypo,
  ItemSemakPenghakiman,
  JenisAcaraHakim,
  StatusKehadiranCallRoom,
  StatusKeputusanWA,
  parseMasaKepadaSaat,
  semakTypoCatatan,
} from '@/lib/penghakimanFasaA';
import {
  CalonRankingRasmi,
  MetaTeknikalFasaB,
  analisisBacaanAngin,
  isAcaraKenaAngin,
  semakPecahRekod,
} from '@/lib/penghakimanFasaB';

interface AcaraItem extends RujukanAcara {
  id: string;
  no_acara: string;
  peringkat_pusingan: string;
  enjin_acara: string;
  unit: string;
  status: string;
  rekod_nilai: string | null;
  rekod_pemegang: string | null;
  rekod_tahun: number | null;
}

interface KontinjenItem {
  id: string;
  kod_kontinjen: string;
  nama: string;
  warna_hex: string;
}

interface AtletItem {
  id: string;
  kontinjen_id: string;
  nama_penuh: string;
  kategori: string;
  no_bib: string | null;
  nama_kontinjen: string;
  warna_hex: string;
}

interface KeputusanItem {
  id: string;
  acara_id: string;
  atlet_id: string | null;
  kontinjen_id: string;
  kedudukan: number | null;
  catatan_nilai: string | null;
  butiran_percubaan: string[] | null;
  status_atlet: string;
  kod_dq: string | null;
  mata_diperoleh: number;
  is_pecah_rekod: boolean;
  disahkan: boolean;
  nama_atlet: string | null;
  no_bib: string | null;
  nama_kontinjen: string;
  warna_hex: string;
}

interface DrafBarisHakim {
  catatan: string;
  statusWA: StatusKeputusanWA;
  kodDQ: string;
}

interface BarisStartListBalapan {
  kunci: string;
  lorong: number;
  atletId: string | null;
  kontinjenId: string;
  noBib: string;
  namaPaparan: string;
  namaKontinjen: string;
  keputusanDb: KeputusanItem | null;
  disahkanAdmin: boolean;
  catatan: string;
  statusWA: StatusKeputusanWA;
  kodDQ: string;
  statusCallRoom: StatusKehadiranCallRoom;
  amaran: HasilSemakTypo;
  rekod: { melepasi: boolean; sahRekod: boolean; label: string };
}

function kunciStoranBalapan(acaraId: string, jenis: 'callroom' | 'angin') {
  return `eolahraga_blp_${jenis}_${acaraId}`;
}

function bacaObjekTempatan<T extends Record<string, string>>(kunci: string): T {
  if (typeof window === 'undefined') return {} as T;
  try {
    const mentah = window.localStorage.getItem(kunci);
    return mentah ? (JSON.parse(mentah) as T) : ({} as T);
  } catch {
    return {} as T;
  }
}

function bacaTeksTempatan(kunci: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(kunci) || '';
  } catch {
    return '';
  }
}

function tukarJenisAcaraHakim(acara: AcaraItem | null): JenisAcaraHakim {
  if (!acara) return 'balapan';
  const enjin = (acara.enjin_acara || '').toLowerCase();
  const nama = (acara.nama_acara || '').toLowerCase();
  if (enjin === 'lompat_tinggi' || enjin === 'padang_tinggi' || nama.includes('tinggi') || nama.includes('bergalah')) {
    return 'lompat_tinggi';
  }
  if (enjin === 'padang_jarak') return 'padang_jarak';
  return 'balapan';
}

function normalisasiStatusWA(st: string | null | undefined): StatusKeputusanWA {
  const atas = (st || 'OK').toUpperCase();
  if (atas === 'DNS' || atas === 'DNF' || atas === 'DQ' || atas === 'NM') return atas;
  return 'OK';
}

export default function PanelHakimPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [disahkanLogin, setDisahkanLogin] = useState(false);
  const [loginRalat, setLoginRalat] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [acaraList, setAcaraList] = useState<AcaraItem[]>([]);
  const [kontinjenList, setKontinjenList] = useState<KontinjenItem[]>([]);
  const [atletList, setAtletList] = useState<AtletItem[]>([]);
  const [keputusanList, setKeputusanList] = useState<KeputusanItem[]>([]);
  const [acaraDipilihId, setAcaraDipilihId] = useState('');

  // Keadaan Fasa A & B (Start List Penuh, Draf Inline, Call Room, Angin WA & Cetak A4)
  const [tunjukSemuaAtlet, setTunjukSemuaAtlet] = useState(false);
  const [penapisStartList, setPenapisStartList] = useState<PenapisStartList>('SEMUA');
  const [drafMap, setDrafMap] = useState<Record<string, DrafBarisHakim>>({});
  const [callRoomMap, setCallRoomMap] = useState<Record<string, StatusKehadiranCallRoom>>({});
  const [bacaanAngin, setBacaanAngin] = useState('');
  const [bukaModalSemak, setBukaModalSemak] = useState(false);
  const [modCetakA4, setModCetakA4] = useState<'kosong' | 'rasmi' | null>(null);

  const [bukaBukuPoket, setBukaBukuPoket] = useState(false);
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [notifikasi, setNotifikasi] = useState<{ jenis: 'ok' | 'ralat'; teks: string } | null>(null);

  const muatData = useCallback(async () => {
    const res = await fetch(`/api/hakim?kod=${encodeURIComponent(kodUrl)}`, { cache: 'no-store' });
    if (!res.ok) return;
    const json = await res.json();
    setNamaKejohanan(json.kejohanan.nama_kejohanan);
    setAcaraList(json.acaraList || []);
    setKontinjenList(json.kontinjenList || []);
    setAtletList(json.atletList || []);
    setKeputusanList(json.keputusanList || []);
    setAcaraDipilihId((prev) => prev || json.acaraList?.[0]?.id || '');
  }, [kodUrl]);

  useEffect(() => {
    if (disahkanLogin) {
      muatData();
    }
  }, [disahkanLogin, muatData]);

  // Pulihkan status Call Room & Bacaan Angin apabila acara bertukar
  useEffect(() => {
    if (!acaraDipilihId) return;
    setDrafMap({});
    setPenapisStartList('SEMUA');
    setCallRoomMap(
      bacaObjekTempatan<Record<string, StatusKehadiranCallRoom>>(
        kunciStoranBalapan(acaraDipilihId, 'callroom')
      )
    );
    setBacaanAngin(bacaTeksTempatan(kunciStoranBalapan(acaraDipilihId, 'angin')));
  }, [acaraDipilihId]);

  const acaraAktif = useMemo(
    () => acaraList.find((a) => a.id === acaraDipilihId) || null,
    [acaraList, acaraDipilihId]
  );

  const jenisHakim: JenisAcaraHakim = useMemo(
    () => tukarJenisAcaraHakim(acaraAktif),
    [acaraAktif]
  );

  const isBerpasukan =
    acaraAktif?.enjin_acara === 'balapan_berpasukan' ||
    acaraAktif?.enjin_acara === 'markah_juri';

  const isPadangJarak = jenisHakim === 'padang_jarak';
  const isLompatTinggi = jenisHakim === 'lompat_tinggi';

  const atletDitapis = useMemo(() => {
    if (!acaraAktif || tunjukSemuaAtlet) return atletList;
    const padan = atletList.filter((a) => a.kategori === acaraAktif.kategori);
    return padan.length > 0 ? padan : atletList;
  }, [atletList, acaraAktif, tunjukSemuaAtlet]);

  const keputusanAcara = useMemo(
    () => keputusanList.filter((k) => k.acara_id === acaraDipilihId),
    [keputusanList, acaraDipilihId]
  );

  // Analisis Bacaan Angin WA TR 17.13 (100m, 200m, Lari Berpagar, Lompat Jauh/Kijang)
  const kenaAngin = useMemo(
    () => isAcaraKenaAngin(acaraAktif?.nama_acara || '', jenisHakim),
    [acaraAktif, jenisHakim]
  );
  const anginAnalisis = useMemo(() => analisisBacaanAngin(bacaanAngin), [bacaanAngin]);
  const anginBatalRekod = kenaAngin && anginAnalisis.adaBacaan && anginAnalisis.dibantuAngin;

  const simpanCallRoomTempatan = useCallback(
    (kunci: string, statusBaru: StatusKehadiranCallRoom) => {
      setCallRoomMap((prev) => {
        const baharu = { ...prev, [kunci]: statusBaru };
        if (typeof window !== 'undefined' && acaraDipilihId) {
          try {
            window.localStorage.setItem(
              kunciStoranBalapan(acaraDipilihId, 'callroom'),
              JSON.stringify(baharu)
            );
          } catch {
            // Abaikan jika storan penuh
          }
        }
        return baharu;
      });
    },
    [acaraDipilihId]
  );

  const kemaskiniBacaanAngin = (nilaiBaru: string) => {
    setBacaanAngin(nilaiBaru);
    if (typeof window !== 'undefined' && acaraDipilihId) {
      try {
        window.localStorage.setItem(kunciStoranBalapan(acaraDipilihId, 'angin'), nilaiBaru);
      } catch {
        // Abaikan jika storan penuh
      }
    }
  };

  // Bina Senarai Penuh Atlet / Pasukan Bertanding (gabung pendaftaran + rekod sedia ada di Neon)
  const barisStartList: BarisStartListBalapan[] = useMemo(() => {
    if (!acaraAktif) return [];

    const rekodAcaraStr = acaraAktif.rekod_nilai ? String(acaraAktif.rekod_nilai) : '';
    const namaAcara = acaraAktif.nama_acara || '';

    const binaSatuBaris = (
      kunci: string,
      lorong: number,
      atletId: string | null,
      kontinjenId: string,
      noBib: string,
      namaPaparan: string,
      namaKontinjen: string,
      kp: KeputusanItem | null
    ): BarisStartListBalapan => {
      const draf = drafMap[kunci];
      const statusDb = normalisasiStatusWA(kp?.status_atlet);
      const catatanDb = kp?.catatan_nilai ? Number(kp.catatan_nilai).toFixed(2) : '';
      const kodDqDb = kp?.kod_dq || '';

      const statusWA: StatusKeputusanWA = draf ? draf.statusWA : statusDb;
      const catatan = draf ? draf.catatan : catatanDb;
      const kodDQ = draf ? draf.kodDQ : kodDqDb;

      const statusCallRoom: StatusKehadiranCallRoom =
        statusWA === 'DNS'
          ? 'DNS'
          : callRoomMap[kunci]
            ? callRoomMap[kunci]
            : Boolean(catatan.trim()) || Boolean(kp)
              ? 'HADIR'
              : 'BELUM_LAPOR';

      const amaran: HasilSemakTypo =
        statusWA === 'OK' && catatan.trim()
          ? semakTypoCatatan(namaAcara, jenisHakim, catatan)
          : { tahap: 'ok', mesej: '' };

      const rekod =
        statusWA === 'OK' && amaran.tahap === 'ok' && catatan.trim() && rekodAcaraStr
          ? semakPecahRekod(jenisHakim, catatan, rekodAcaraStr, bacaanAngin, kenaAngin)
          : { melepasi: false, sahRekod: false, label: '' };

      return {
        kunci,
        lorong,
        atletId,
        kontinjenId,
        noBib,
        namaPaparan,
        namaKontinjen,
        keputusanDb: kp,
        disahkanAdmin: Boolean(kp?.disahkan),
        catatan,
        statusWA,
        kodDQ,
        statusCallRoom,
        amaran,
        rekod,
      };
    };

    if (isBerpasukan) {
      return kontinjenList.map((k, idx) => {
        const kp = keputusanAcara.find((item) => item.kontinjen_id === k.id) || null;
        return binaSatuBaris(
          `team_${k.id}`,
          idx + 1,
          null,
          k.id,
          k.kod_kontinjen,
          k.nama,
          k.kod_kontinjen,
          kp
        );
      });
    }

    return atletDitapis.map((at, idx) => {
      const kp = keputusanAcara.find((item) => item.atlet_id === at.id) || null;
      return binaSatuBaris(
        `atlet_${at.id}`,
        idx + 1,
        at.id,
        at.kontinjen_id,
        at.no_bib || '-',
        at.nama_penuh,
        at.nama_kontinjen,
        kp
      );
    });
  }, [
    acaraAktif,
    isBerpasukan,
    kontinjenList,
    atletDitapis,
    keputusanAcara,
    drafMap,
    callRoomMap,
    jenisHakim,
    bacaanAngin,
    kenaAngin,
  ]);

  const ringkasanStartList = useMemo(
    () =>
      barisStartList.map((b) => ({
        id: b.kunci,
        status_call_room: b.statusCallRoom,
        status_wa: b.statusWA,
        ada_amaran_typo: b.amaran.tahap !== 'ok',
      })),
    [barisStartList]
  );

  const barisDitapis = useMemo(() => {
    return barisStartList.filter((b) => {
      if (penapisStartList === 'HADIR') return b.statusCallRoom === 'HADIR' && b.statusWA !== 'DNS';
      if (penapisStartList === 'BELUM_LAPOR')
        return b.statusCallRoom === 'BELUM_LAPOR' && b.statusWA !== 'DNS';
      if (penapisStartList === 'DNS') return b.statusCallRoom === 'DNS' || b.statusWA === 'DNS';
      if (penapisStartList === 'AMARAN') return b.amaran.tahap !== 'ok';
      return true;
    });
  }, [barisStartList, penapisStartList]);

  const bilPecahRekod = useMemo(
    () => barisStartList.filter((b) => b.rekod.melepasi).length,
    [barisStartList]
  );

  const bilAdaPerubahan = useMemo(() => {
    return barisStartList.filter((b) => {
      if (b.disahkanAdmin) return false;
      const adaIsi = b.statusWA !== 'OK' || Boolean(b.catatan.trim());
      if (!adaIsi) return false;
      if (!b.keputusanDb) return true;
      const catDb = b.keputusanDb.catatan_nilai ? Number(b.keputusanDb.catatan_nilai).toFixed(2) : '';
      const stDb = normalisasiStatusWA(b.keputusanDb.status_atlet);
      const dqDb = b.keputusanDb.kod_dq || '';
      const catInputNum =
        b.statusWA === 'OK' && b.catatan.trim()
          ? jenisHakim === 'balapan'
            ? (parseMasaKepadaSaat(b.catatan)?.toFixed(2) ?? b.catatan.trim())
            : Number(b.catatan.replace(',', '.')).toFixed(2)
          : '';
      return catInputNum !== catDb || b.statusWA !== stDb || (b.statusWA === 'DQ' && b.kodDQ !== dqDb);
    }).length;
  }, [barisStartList, jenisHakim]);

  const senaraiModalSemak: ItemSemakPenghakiman[] = useMemo(
    () =>
      barisStartList.map((b) => ({
        id: b.kunci,
        lorong_atau_giliran: b.lorong,
        no_bib: b.noBib,
        nama_atlet: b.namaPaparan,
        kontinjen: b.namaKontinjen,
        catatan_paparan: b.catatan,
        status_wa: b.statusWA,
        kod_dq: b.kodDQ,
        status_call_room: b.statusCallRoom,
        amaran_typo: b.amaran,
      })),
    [barisStartList]
  );

  const pesertaCetakA4: CalonRankingRasmi[] = useMemo(
    () =>
      barisStartList.map((b) => ({
        id: b.kunci,
        lorong_giliran: b.lorong,
        no_bib: b.noBib,
        nama_atlet: b.namaPaparan,
        kontinjen: b.namaKontinjen,
        status_call_room: b.statusCallRoom,
        status_wa: b.statusWA,
        kod_dq: b.kodDQ,
        catatan: b.catatan,
      })),
    [barisStartList]
  );

  const metaCetakA4: MetaTeknikalFasaB = useMemo(
    () => ({
      rekod_nilai: acaraAktif?.rekod_nilai ? String(acaraAktif.rekod_nilai) : '',
      rekod_pemegang: acaraAktif?.rekod_pemegang
        ? `${acaraAktif.rekod_pemegang}${acaraAktif.rekod_tahun ? ` (${acaraAktif.rekod_tahun})` : ''}`
        : '',
      bacaan_angin: bacaanAngin,
      nama_ketua_hakim: '',
      nama_refri: '',
      lokasi_sektor: acaraAktif?.peringkat_pusingan || 'Balapan Utama',
    }),
    [acaraAktif, bacaanAngin]
  );

  const kemaskiniDrafBaris = (
    baris: BarisStartListBalapan,
    perubahan: Partial<DrafBarisHakim>
  ) => {
    if (baris.disahkanAdmin) return;
    if (perubahan.catatan && perubahan.catatan.trim()) {
      simpanCallRoomTempatan(baris.kunci, 'HADIR');
    }
    if (perubahan.statusWA === 'DNS') {
      simpanCallRoomTempatan(baris.kunci, 'DNS');
    } else if (perubahan.statusWA && baris.statusCallRoom === 'DNS') {
      simpanCallRoomTempatan(baris.kunci, 'HADIR');
    }

    setDrafMap((prev) => ({
      ...prev,
      [baris.kunci]: {
        catatan: perubahan.catatan !== undefined ? perubahan.catatan : baris.catatan,
        statusWA: perubahan.statusWA !== undefined ? perubahan.statusWA : baris.statusWA,
        kodDQ: perubahan.kodDQ !== undefined ? perubahan.kodDQ : baris.kodDQ,
      },
    }));
  };

  const handleTukarCallRoom = (
    baris: BarisStartListBalapan,
    statusBaru: StatusKehadiranCallRoom
  ) => {
    if (baris.disahkanAdmin) return;
    simpanCallRoomTempatan(baris.kunci, statusBaru);
    if (statusBaru === 'DNS') {
      kemaskiniDrafBaris(baris, { statusWA: 'DNS', kodDQ: '', catatan: '' });
    } else if (baris.statusWA === 'DNS') {
      kemaskiniDrafBaris(baris, { statusWA: 'OK', kodDQ: '' });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginRalat('');
    const res = await fetch('/api/hakim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'semak_pin' }),
    });
    if (res.ok) {
      setDisahkanLogin(true);
    } else {
      const err = await res.json();
      setLoginRalat(err.error || 'PIN Hakim tidak sah.');
    }
  };

  const handleTukarStatusAcara = async (statusBaharu: string) => {
    if (!acaraAktif) return;
    setSedangSimpan(true);
    const res = await fetch('/api/hakim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tukar_status_acara',
        acaraId: acaraAktif.id,
        status: statusBaharu,
      }),
    });
    const json = await res.json();
    setSedangSimpan(false);
    if (res.ok) {
      setNotifikasi({
        jenis: 'ok',
        teks: `Status acara ditukar kepada: ${statusBaharu.toUpperCase()}`,
      });
      muatData();
    } else {
      setNotifikasi({ jenis: 'ralat', teks: json.error || 'Gagal tukar status.' });
    }
  };

  // Simpan semua baris yang diisi / diubah ke Neon melalui API sedia ada
  const handleSimpanSemuaStartList = async () => {
    if (!acaraAktif) return;
    setSedangSimpan(true);
    setNotifikasi(null);

    let bilBerjaya = 0;
    let ralatPertama = '';

    try {
      for (const b of barisStartList) {
        if (b.disahkanAdmin) continue;
        const adaIsi = b.statusWA !== 'OK' || Boolean(b.catatan.trim());
        if (!adaIsi) continue;

        // Tukar m:ss.xx kepada saat numerik supaya 100% serasi dengan lajur NUMERIC Neon
        let nilaiHantar: string | null = null;
        if (b.statusWA === 'OK') {
          if (jenisHakim === 'balapan') {
            const saat = parseMasaKepadaSaat(b.catatan);
            if (saat === null || saat <= 0) continue;
            nilaiHantar = saat.toFixed(2);
          } else {
            const num = Number(b.catatan.replace(',', '.'));
            if (Number.isNaN(num) || num <= 0) continue;
            nilaiHantar = num.toFixed(2);
          }
        }

        // Langkau jika rekod sudah wujud dalam Neon dan tiada perubahan
        if (b.keputusanDb) {
          const catDb = b.keputusanDb.catatan_nilai
            ? Number(b.keputusanDb.catatan_nilai).toFixed(2)
            : '';
          const stDb = normalisasiStatusWA(b.keputusanDb.status_atlet);
          const dqDb = b.keputusanDb.kod_dq || '';
          const tiadaUbah =
            (nilaiHantar || '') === catDb &&
            b.statusWA === stDb &&
            (b.statusWA !== 'DQ' || b.kodDQ === dqDb);
          if (tiadaUbah) continue;

          // Padam draf lama dahulu supaya tiada rekod pendua
          await fetch('/api/hakim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              kod: kodUrl,
              pin,
              action: 'padam_keputusan',
              keputusanId: b.keputusanDb.id,
              acaraId: acaraAktif.id,
            }),
          });
        }

        const res = await fetch('/api/hakim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kod: kodUrl,
            pin,
            action: 'simpan_keputusan',
            acaraId: acaraAktif.id,
            atletId: isBerpasukan ? null : b.atletId,
            kontinjenId: b.kontinjenId,
            catatanNilai: nilaiHantar,
            butiranPercubaan: [],
            statusAtlet: b.statusWA,
            kodDq: b.statusWA === 'DQ' ? b.kodDQ || 'TR 16.8' : null,
          }),
        });

        if (res.ok) {
          bilBerjaya++;
        } else if (!ralatPertama) {
          const err = await res.json().catch(() => ({}));
          ralatPertama = err.error || `Gagal menyimpan rekod ${b.namaPaparan}.`;
        }
      }

      setBukaModalSemak(false);
      setDrafMap({});
      await muatData();

      if (ralatPertama) {
        setNotifikasi({
          jenis: 'ralat',
          teks: `${bilBerjaya} rekod disimpan, tetapi ada ralat: ${ralatPertama}`,
        });
      } else if (bilBerjaya > 0) {
        setNotifikasi({
          jenis: 'ok',
          teks: `Berjaya menyimpan & menyusun kedudukan automatik bagi ${bilBerjaya} rekod atlet/pasukan.`,
        });
      } else {
        setNotifikasi({
          jenis: 'ok',
          teks: 'Semua catatan sedia ada sudah selaras dengan pangkalan data.',
        });
      }
    } finally {
      setSedangSimpan(false);
    }
  };

  const handlePadamDraf = async (keputusanId: string) => {
    if (!acaraAktif) return;
    await fetch('/api/hakim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'padam_keputusan',
        keputusanId,
        acaraId: acaraAktif.id,
      }),
    });
    setDrafMap({});
    muatData();
  };

  // SKRIN LOG MASUK PIN HAKIM
  if (!disahkanLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Panel Hakim Balapan &amp; Start List</h1>
            <p className="text-xs text-slate-400 mt-1">
              Masukkan kod kejohanan dan PIN Hakim (Demo:{' '}
              <span className="text-amber-300 font-mono">2027</span>)
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Kod Kejohanan</label>
              <input
                type="text"
                value={kodUrl}
                onChange={(e) => setKodUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:border-amber-400 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">PIN Hakim</label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="cth: 2027"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm tracking-widest focus:border-amber-400 focus:outline-none"
                required
              />
            </div>
          </div>

          {loginRalat && (
            <div className="rounded-lg bg-red-500/15 border border-red-500/40 px-3 py-2 text-xs text-red-300">
              {loginRalat}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
          >
            Buka Meja Hakim
          </button>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
            <Link href={`/live/${kodUrl}`} className="hover:text-amber-300">
              ← Portal Live
            </Link>
            <Link href="/admin" className="hover:text-amber-300">
              Panel Urus Setia →
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-32 print:bg-white print:pb-0">
      {/* Buku Poket Modal */}
      <BukuPoketHakimModal
        terbuka={bukaBukuPoket}
        tutup={() => setBukaBukuPoket(false)}
        acara={acaraAktif}
      />

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" /> Panel Hakim Balapan • Start List &amp; Status WA
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" kod={kodUrl} />
              <h1 className="text-lg font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/hakim/padang-jarak"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-300"
            >
              <Ruler className="w-3.5 h-3.5" /> Padang (P1–P6)
            </Link>
            <Link
              href="/hakim/lompat-tinggi"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-purple-300"
            >
              <TrendingUp className="w-3.5 h-3.5" /> Lompat Tinggi
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Admin
            </Link>
            <Link
              href={`/live/${kodUrl}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold"
            >
              <Tv className="w-3.5 h-3.5" /> Live
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-5 space-y-5 print:hidden">
        {/* Notifikasi */}
        {notifikasi && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border ${
              notifikasi.jenis === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {notifikasi.jenis === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notifikasi.teks}</span>
          </div>
        )}

        {/* 1. Pemilih Acara + Rujukan Teknikal + Angin WA + Cetak A4 */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              1. Pilih Acara Untuk Diadili
            </label>
            {acaraAktif && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModCetakA4('kosong')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-slate-100"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-300" /> Borang Kosong A4
                </button>
                <button
                  type="button"
                  onClick={() => setModCetakA4('rasmi')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                >
                  <Printer className="w-3.5 h-3.5" /> Keputusan Rasmi A4
                </button>
              </div>
            )}
          </div>

          <select
            value={acaraDipilihId}
            onChange={(e) => {
              setAcaraDipilihId(e.target.value);
              setNotifikasi(null);
            }}
            className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
          >
            {acaraList.map((a) => (
              <option key={a.id} value={a.id}>
                [{a.no_acara}] {a.nama_acara} ({a.kategori}) — {a.peringkat_pusingan} [
                {a.status.toUpperCase()}]
              </option>
            ))}
          </select>

          {/* Pintasan terus jika hakim memilih acara Padang di panel Balapan */}
          {(isPadangJarak || isLompatTinggi) && (
            <div className="rounded-xl bg-cyan-950/40 border border-cyan-400/50 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-cyan-100">
                <strong>Tip Hakim Lapangan:</strong> Acara ini ialah acara padang. Untuk merekod
                {isLompatTinggi
                  ? ' setiap ketinggian palang (O / X / -) dan Auto-Countback WA TR 26.8,'
                  : ' 6 percubaan penuh (P1–P6) dan susunan terbalik Top-8 WA TR 25.6,'}{' '}
                buka panel khusus:
              </div>
              <Link
                href={isLompatTinggi ? '/hakim/lompat-tinggi' : '/hakim/padang-jarak'}
                className="px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs shrink-0"
              >
                {isLompatTinggi
                  ? 'Buka Matriks Lompat Tinggi →'
                  : 'Buka Grid P1–P6 Padang Jarak →'}
              </Link>
            </div>
          )}

          {/* Kad Spesifikasi Teknikal + Bacaan Angin WA + Buku Poket */}
          {acaraAktif && (
            <div className="grid lg:grid-cols-12 gap-3">
              <div
                className={`${
                  kenaAngin ? 'lg:col-span-7' : 'lg:col-span-12'
                } rounded-xl bg-blue-950/40 border border-blue-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-amber-300">
                      {acaraAktif.spesifikasi_alatan || 'Piawaian Teknikal KOM / MSSM'}
                    </span>
                    {bilPecahRekod > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black animate-pulse">
                        <Flame className="w-3 h-3" /> {bilPecahRekod} POTENSI REKOD!
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-300">
                    Rekod Kejohanan:{' '}
                    <span className="font-black text-white font-mono">
                      {acaraAktif.rekod_nilai
                        ? `${Number(acaraAktif.rekod_nilai).toFixed(2)}${acaraAktif.unit === 'saat' ? 's' : 'm'}`
                        : 'Tiada Rekod'}
                    </span>{' '}
                    {acaraAktif.rekod_pemegang
                      ? `(${acaraAktif.rekod_pemegang}${acaraAktif.rekod_tahun ? `, ${acaraAktif.rekod_tahun}` : ''})`
                      : ''}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setBukaBukuPoket(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition shrink-0"
                >
                  <BookOpen className="w-4 h-4" />
                  Buku Poket ({acaraAktif.kod_rujukan_wa || 'KOM/WA'})
                </button>
              </div>

              {kenaAngin && (
                <div
                  className={`lg:col-span-5 rounded-xl p-3 border flex flex-col justify-center gap-1.5 ${
                    anginBatalRekod
                      ? 'bg-amber-950/40 border-amber-400/70'
                      : 'bg-slate-950/80 border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase text-emerald-300">
                      <Wind className="w-3.5 h-3.5" /> Bacaan Angin (m/s)
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">WA TR 17.13</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={bacaanAngin}
                      onChange={(e) => kemaskiniBacaanAngin(e.target.value)}
                      placeholder="cth: +1.4"
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs font-black text-white focus:border-emerald-400 focus:outline-none"
                    />
                    <div className="text-[11px] font-bold leading-tight">
                      {anginAnalisis.ralatFormat ? (
                        <span className="text-red-300">Format tidak sah</span>
                      ) : !anginAnalisis.adaBacaan ? (
                        <span className="text-slate-400">Had sah rekod: &lt;= +2.0 m/s</span>
                      ) : anginBatalRekod ? (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Sah Pingat • Tidak Sah RB
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {anginAnalisis.paparan}{' '}
                          (Sah RB)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Kawalan Status Langsung Bilik Panggilan */}
          {acaraAktif && (
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400 font-semibold mr-1 inline-flex items-center gap-1">
                  <Radio className="w-3.5 h-3.5 text-amber-400" /> Status Acara:
                </span>
                {[
                  { val: 'panggilan', label: 'Bilik Panggilan' },
                  { val: 'berjalan', label: 'Sedang Berjalan' },
                  { val: 'semakan', label: 'Sedia Disahkan' },
                ].map((st) => (
                  <button
                    key={st.val}
                    type="button"
                    disabled={sedangSimpan}
                    onClick={() => handleTukarStatusAcara(st.val)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      acaraAktif.status === st.val
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {!isBerpasukan && (
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tunjukSemuaAtlet}
                    onChange={(e) => setTunjukSemuaAtlet(e.target.checked)}
                    className="accent-amber-400 rounded"
                  />
                  Tunjuk semua kategori ({atletList.length} atlet)
                </label>
              )}
            </div>
          )}
        </section>

        {/* Panel Start List Fasa A */}
        {acaraAktif && barisStartList.length > 0 && (
          <PanelStartListHakim
            senarai={ringkasanStartList}
            penapis={penapisStartList}
            onTukarPenapis={setPenapisStartList}
          />
        )}

        {/* 2. Borang Jadual Penuh Start List (Isi Serentak Semua Lorong / Atlet) */}
        {acaraAktif && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  2. Borang Penghakiman Start List Penuh — {acaraAktif.nama_acara} (
                  {acaraAktif.kategori})
                </h2>
                {acaraAktif.unit === 'saat' && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Nota WA TR 19.12: Jam randik manual dibundarkan ke atas pada 0.1s terdekat (cth:
                    11.21s → 11.30). Acara 800m+ boleh taip format m:ss.xx (cth: 2:05.30).
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={sedangSimpan || barisStartList.length === 0}
                onClick={() => setBukaModalSemak(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs shrink-0"
              >
                <Send className="w-4 h-4" />
                {sedangSimpan
                  ? 'Menyimpan...'
                  : bilAdaPerubahan > 0
                    ? `Semak & Simpan (${bilAdaPerubahan} Perubahan)`
                    : 'Semak & Simpan Semua'}
              </button>
            </div>

            {barisDitapis.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                {barisStartList.length === 0
                  ? 'Belum ada atlet/kontinjen berdaftar bagi kategori ini.'
                  : 'Tiada atlet bagi penapis Start List dipilih. Klik tab "Semua" di atas.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-slate-950/90 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="px-3 py-3 w-14 text-center">
                        {isBerpasukan ? 'Lor' : 'Lor/#'}
                      </th>
                      <th className="px-3 py-3">
                        {isBerpasukan ? 'Pasukan / Kontinjen' : 'Atlet & Kontinjen'}
                      </th>
                      <th className="px-3 py-3 w-48">
                        Catatan ({acaraAktif.unit === 'saat' ? 's / m:ss.xx' : acaraAktif.unit})
                      </th>
                      <th className="px-3 py-3">Status Bilik Panggilan &amp; WA (1-Klik)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {barisDitapis.map((b) => {
                      const dikunci = b.disahkanAdmin || b.statusWA !== 'OK';

                      return (
                        <tr
                          key={b.kunci}
                          className={`transition ${
                            b.rekod.melepasi
                              ? 'bg-red-950/25'
                              : dikunci
                                ? 'bg-slate-950/60 opacity-80'
                                : 'hover:bg-slate-800/40'
                          }`}
                        >
                          {/* Lorong */}
                          <td className="px-3 py-3 text-center align-top">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-950 border border-slate-700 font-mono font-black text-xs text-amber-300">
                              {b.lorong}
                            </span>
                          </td>

                          {/* Identiti Atlet / Pasukan + Call Room */}
                          <td className="px-3 py-3 align-top">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-blue-950 border border-blue-500/40 text-amber-300 font-mono text-[11px] font-black">
                                {b.noBib}
                              </span>
                              <span
                                className={`font-black text-sm text-white ${
                                  b.statusWA === 'DNS' ? 'line-through text-slate-400' : ''
                                }`}
                              >
                                {b.namaPaparan}
                              </span>
                              {b.disahkanAdmin && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[9px] font-black">
                                  DISAHKAN ADMIN
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-slate-400 mt-0.5">
                              {b.namaKontinjen}
                              {b.keputusanDb?.kedudukan && b.statusWA === 'OK' ? (
                                <span className="ml-2 text-amber-300 font-bold">
                                  • Ked. Semasa: #{b.keputusanDb.kedudukan}
                                </span>
                              ) : null}
                            </div>

                            {!b.disahkanAdmin && (
                              <div className="flex items-center gap-1 mt-1.5">
                                <span className="text-[10px] text-slate-500 mr-0.5">Call Room:</span>
                                {(['HADIR', 'BELUM_LAPOR', 'DNS'] as StatusKehadiranCallRoom[]).map(
                                  (st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => handleTukarCallRoom(b, st)}
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${
                                        b.statusCallRoom === st
                                          ? st === 'HADIR'
                                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                            : st === 'DNS'
                                              ? 'bg-slate-600 border-slate-400 text-white'
                                              : 'bg-yellow-500/25 border-yellow-400 text-yellow-200'
                                          : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                                      }`}
                                    >
                                      {st === 'BELUM_LAPOR' ? 'BELUM' : st}
                                    </button>
                                  )
                                )}
                              </div>
                            )}
                          </td>

                          {/* Input Catatan + Lencana Pecah Rekod */}
                          <td className="px-3 py-3 align-top space-y-1.5">
                            <div className="relative">
                              <input
                                type="text"
                                inputMode="decimal"
                                disabled={dikunci}
                                value={b.statusWA !== 'OK' ? b.statusWA : b.catatan}
                                onChange={(e) =>
                                  kemaskiniDrafBaris(b, { catatan: e.target.value })
                                }
                                placeholder={acaraAktif.unit === 'saat' ? '11.45' : '5.42'}
                                className={`w-full px-3 py-2 rounded-xl font-mono text-sm font-black border focus:outline-none ${
                                  dikunci
                                    ? 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                                    : b.amaran.tahap === 'ralat'
                                      ? 'bg-red-950/40 border-red-500 text-red-200'
                                      : b.amaran.tahap === 'amaran'
                                        ? 'bg-amber-950/40 border-amber-400 text-amber-200'
                                        : b.rekod.melepasi
                                          ? 'bg-red-950/50 border-red-400 text-amber-200'
                                          : 'bg-slate-950 border-slate-700 text-amber-300 focus:border-emerald-400'
                                }`}
                              />
                              {dikunci && (
                                <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                              )}
                            </div>

                            {b.rekod.melepasi && (
                              <div
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                  b.rekod.sahRekod
                                    ? 'bg-red-600 text-white'
                                    : 'bg-amber-500/20 border border-amber-400 text-amber-200'
                                }`}
                              >
                                <Flame className="w-3 h-3 shrink-0" /> {b.rekod.label}
                              </div>
                            )}
                          </td>

                          {/* Kawalan Status WA 1-Klik */}
                          <td className="px-3 py-3 align-top">
                            {b.disahkanAdmin ? (
                              <div className="text-xs font-bold text-emerald-300">
                                Rekod telah dikunci &amp; disahkan oleh Admin/Refri.
                              </div>
                            ) : (
                              <KawalanStatusWA
                                jenis={jenisHakim}
                                statusCallRoom={b.statusCallRoom}
                                statusWA={b.statusWA}
                                kodDQ={b.kodDQ}
                                amaranTypo={b.amaran}
                                onTukarStatus={(statusBaru, kodDQBaru) =>
                                  kemaskiniDrafBaris(b, {
                                    statusWA: statusBaru,
                                    kodDQ: kodDQBaru ?? '',
                                    catatan: statusBaru === 'OK' ? b.catatan : '',
                                  })
                                }
                                onBukaKunciDNS={() => handleTukarCallRoom(b, 'HADIR')}
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 3. Senarai Keputusan Rasmi Tersimpan Di Neon */}
        {acaraAktif && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              3. Keputusan Tersimpan Di Neon — Acara {acaraAktif.no_acara} ({keputusanAcara.length}{' '}
              Rekod)
            </h2>

            {keputusanAcara.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                Belum ada catatan disimpan ke pangkalan data bagi acara ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {keputusanAcara.map((kp) => (
                  <div
                    key={kp.id}
                    className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                      kp.is_pecah_rekod
                        ? 'bg-amber-500/10 border-amber-400/50'
                        : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-black text-sm shrink-0">
                        {kp.status_atlet === 'OK' ? kp.kedudukan || '-' : kp.status_atlet}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-white truncate">
                          {kp.no_bib ? `[${kp.no_bib}] ` : ''}
                          {kp.nama_atlet || kp.nama_kontinjen}
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                          <span>{kp.nama_kontinjen}</span>
                          <span>• Mata: +{kp.mata_diperoleh}</span>
                          {kp.disahkan ? (
                            <span className="text-emerald-400 font-bold">• DISAHKAN</span>
                          ) : (
                            <span className="text-amber-300 font-bold">• MENUNGGU ADMIN</span>
                          )}
                        </div>
                        {kp.kod_dq && (
                          <div className="text-[11px] text-red-400 font-semibold">{kp.kod_dq}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-black text-base font-mono text-white">
                          {kp.catatan_nilai
                            ? `${Number(kp.catatan_nilai).toFixed(2)}${acaraAktif.unit === 'saat' ? 's' : 'm'}`
                            : kp.status_atlet}
                        </div>
                        {kp.is_pecah_rekod && (
                          <span className="text-[10px] font-black text-amber-300">
                            PECAH REKOD (RB)
                          </span>
                        )}
                      </div>

                      {!kp.disahkan && (
                        <button
                          type="button"
                          onClick={() => handlePadamDraf(kp.id)}
                          className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400"
                          title="Padam draf"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Modal Semakan Pra-Simpan (Fasa A) */}
      <ModalSemakPenghakiman
        buka={bukaModalSemak}
        namaAcara={
          acaraAktif
            ? `[${acaraAktif.no_acara}] ${acaraAktif.nama_acara} (${acaraAktif.kategori})`
            : 'Acara Balapan'
        }
        jenis={jenisHakim}
        senarai={senaraiModalSemak}
        sedangSimpan={sedangSimpan}
        onTutup={() => setBukaModalSemak(false)}
        onSahkanHantar={handleSimpanSemuaStartList}
      />

      {/* Modal Cetak Borang Hakim A4 Rasmi (Fasa B) */}
      <BorangHakimCetakA4
        buka={modCetakA4 !== null}
        mod={modCetakA4 || 'kosong'}
        kodKejohanan={kodUrl}
        kodAcara={acaraAktif?.no_acara || '-'}
        namaAcara={
          acaraAktif
            ? `${acaraAktif.nama_acara} (${acaraAktif.kategori}) — ${acaraAktif.peringkat_pusingan}`
            : 'Acara Olahraga'
        }
        jenis={jenisHakim}
        meta={metaCetakA4}
        peserta={pesertaCetakA4}
        onTukarMod={(modBaru) => setModCetakA4(modBaru)}
        onTutup={() => setModCetakA4(null)}
      />
    </div>
  );
}