'use client';

import { useState, useMemo, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ClipboardCheck,
  Lock,
  Save,
  Printer,
  Flame,
  Trophy,
  UserPlus,
  Users,
  ArrowDownUp,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Trash2,
  Ruler,
  ShieldCheck,
  TrendingUp,
  Wind,
} from 'lucide-react';
import LogoMssdPitas from '@/components/LogoMssdPitas';
import PanelStartListHakim, { PenapisStartList } from '@/components/PanelStartListHakim';
import KawalanStatusWA from '@/components/KawalanStatusWA';
import ModalSemakPenghakiman from '@/components/ModalSemakPenghakiman';
import {
  FormatPadangJarak,
  InputBarisPadang,
  SENARAI_FORMAT_PADANG,
  kiraKedudukanPadangJarak,
  rujukanSpesifikasiPadang,
} from '@/lib/enjinPadangJarak';
import {
  HasilSemakTypo,
  ItemSemakPenghakiman,
  StatusKehadiranCallRoom,
  StatusKeputusanWA,
  kesanGiliranAktifPadang,
  semakTypoCatatan,
} from '@/lib/penghakimanFasaA';
import { analisisBacaanAngin, isAcaraKenaAngin } from '@/lib/penghakimanFasaB';

interface AcaraPadang {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  status: string;
  rekod_nilai: string | null;
  format_padang: FormatPadangJarak;
  had_kelayakan_ukuran: string | null;
  bil_peserta: number;
}

interface AtletKategori {
  atlet_id: string;
  kontinjen_id: string;
  nama_penuh: string;
  no_bib: string | null;
  kategori: string;
  nama_kontinjen: string;
  kod_kontinjen: string;
}

const SIMBOL_PADANG_SAH = new Set(['X', 'x', '-', 'r', 'R', '<']);

function kunciStoranPadang(acaraId: string, jenis: 'callroom' | 'koddq' | 'angin') {
  return `eolahraga_pj_${jenis}_${acaraId}`;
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

function semakTypoSatuPetak(namaAcara: string, nilai: string): HasilSemakTypo {
  const v = (nilai || '').trim();
  if (!v || SIMBOL_PADANG_SAH.has(v)) return { tahap: 'ok', mesej: '' };
  return semakTypoCatatan(namaAcara, 'padang_jarak', v);
}

function semakTypoSemuaPercubaan(namaAcara: string, percubaan: string[]): HasilSemakTypo {
  let amaranPertama: HasilSemakTypo = { tahap: 'ok', mesej: '' };
  for (let i = 0; i < percubaan.length; i++) {
    const hasil = semakTypoSatuPetak(namaAcara, percubaan[i] || '');
    if (hasil.tahap === 'ralat') {
      return { tahap: 'ralat', mesej: `P${i + 1}: ${hasil.mesej}` };
    }
    if (hasil.tahap === 'amaran' && amaranPertama.tahap === 'ok') {
      amaranPertama = { tahap: 'amaran', mesej: `P${i + 1}: ${hasil.mesej}` };
    }
  }
  return amaranPertama;
}

function HakimPadangJarakContent() {
  const searchParams = useSearchParams();
  const [kodUrl, setKodUrl] = useState(searchParams.get('kod') || 'demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [penganjur, setPenganjur] = useState('');
  const [acaraList, setAcaraList] = useState<AcaraPadang[]>([]);
  const [acaraDipilihId, setAcaraDipilihId] = useState('');
  const [acaraAktif, setAcaraAktif] = useState<AcaraPadang | null>(null);
  const [atletKategori, setAtletKategori] = useState<AtletKategori[]>([]);

  // Konfigurasi borang semasa
  const [formatPadang, setFormatPadang] = useState<FormatPadangJarak>('kom_3_3');
  const [hadUkuran, setHadUkuran] = useState('');
  const [barisInput, setBarisInput] = useState<InputBarisPadang[]>([]);
  const [paparanPusingan, setPaparanPusingan] = useState<'awal' | 'akhir' | 'semua'>('semua');
  const [atletTambahId, setAtletTambahId] = useState('');

  // Keadaan Fasa A & B (Start List, Bilik Panggilan, Giliran, Kod DQ, Angin WA, Rekod & Semakan)
  const [penapisStartList, setPenapisStartList] = useState<PenapisStartList>('SEMUA');
  const [indeksGiliran, setIndeksGiliran] = useState(0);
  const [callRoomMap, setCallRoomMap] = useState<Record<string, StatusKehadiranCallRoom>>({});
  const [kodDqMap, setKodDqMap] = useState<Record<string, string>>({});
  const [rekodRujukanInput, setRekodRujukanInput] = useState('');
  const [bacaanAngin, setBacaanAngin] = useState('');
  const [bukaModalSemak, setBukaModalSemak] = useState(false);

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatSenaraiAcara = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/hakim/padang-jarak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_acara' }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setPenganjur(json.kejohanan.penganjur);
      setAcaraList(json.acaraList || []);
      return json.acaraList as AcaraPadang[];
    },
    [kodUrl]
  );

  const muatBorangAcara = useCallback(
    async (acaraId: string, pinGuna: string) => {
      if (!acaraId) return;
      setSedangProses(true);
      const res = await fetch('/api/hakim/padang-jarak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_borang', acaraId }),
      });
      setSedangProses(false);
      if (!res.ok) return;
      const json = await res.json();
      const ac: AcaraPadang = json.acara;
      setAcaraAktif(ac);
      setAcaraDipilihId(ac.id);
      setFormatPadang((ac.format_padang as FormatPadangJarak) || 'kom_3_3');
      setHadUkuran(ac.had_kelayakan_ukuran ? String(ac.had_kelayakan_ukuran) : '');
      setRekodRujukanInput(ac.rekod_nilai ? String(ac.rekod_nilai) : '');
      setAtletKategori(json.atletKategori || []);

      const rows: InputBarisPadang[] = (json.pesertaRows || []).map(
        (
          r: {
            atlet_id: string;
            kontinjen_id: string;
            nama_penuh: string;
            no_bib: string | null;
            nama_kontinjen: string;
            kod_kontinjen: string;
            status_atlet: 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
            catatan_nilai: string | null;
            percubaan_json: unknown;
            susunan_giliran: number | null;
          },
          idx: number
        ) => {
          const parsed: string[] = Array.isArray(r.percubaan_json)
            ? r.percubaan_json.map((v) => String(v ?? ''))
            : [];
          const enam = Array.from({ length: 6 }, (_, i) => parsed[i] ?? '');
          if (enam.every((v) => !v) && r.catatan_nilai) {
            enam[0] = Number(r.catatan_nilai).toFixed(2);
          }
          return {
            atlet_id: r.atlet_id,
            kontinjen_id: r.kontinjen_id,
            nama_penuh: r.nama_penuh,
            no_bib: r.no_bib,
            nama_kontinjen: r.nama_kontinjen,
            kod_kontinjen: r.kod_kontinjen,
            status_manual: r.status_atlet || 'OK',
            percubaan: enam,
            susunan_asal: r.susunan_giliran || idx + 1,
          };
        }
      );

      setCallRoomMap(
        bacaObjekTempatan<Record<string, StatusKehadiranCallRoom>>(
          kunciStoranPadang(ac.id, 'callroom')
        )
      );
      setKodDqMap(bacaObjekTempatan<Record<string, string>>(kunciStoranPadang(ac.id, 'koddq')));
      setBacaanAngin(bacaTeksTempatan(kunciStoranPadang(ac.id, 'angin')));
      setPenapisStartList('SEMUA');
      setIndeksGiliran(0);
      setBarisInput(rows);
      setPaparanPusingan('semua');
    },
    [kodUrl]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalatLogin('');
    const list = await muatSenaraiAcara(pin);
    if (list) {
      setSudahLogin(true);
      if (list.length > 0) {
        await muatBorangAcara(list[0].id, pin);
      }
    } else {
      setRalatLogin('PIN Hakim (2027) atau Admin (123456) tidak sah.');
    }
  };

  // Pembantu storan tempatan Bilik Panggilan, Kod DQ & Bacaan Angin
  const statusCallRoomUntuk = useCallback(
    (
      atletId: string,
      statusManual: InputBarisPadang['status_manual'],
      percubaan: string[]
    ): StatusKehadiranCallRoom => {
      if (statusManual === 'DNS') return 'DNS';
      const simpan = callRoomMap[atletId];
      if (simpan) return simpan;
      const sudahCuba = (percubaan || []).some((v) => Boolean(v && v.trim()));
      return sudahCuba ? 'HADIR' : 'BELUM_LAPOR';
    },
    [callRoomMap]
  );

  const kemaskiniCallRoom = useCallback(
    (atletId: string, statusBaru: StatusKehadiranCallRoom) => {
      setCallRoomMap((prev) => {
        const baharu = { ...prev, [atletId]: statusBaru };
        if (typeof window !== 'undefined' && acaraDipilihId) {
          try {
            window.localStorage.setItem(
              kunciStoranPadang(acaraDipilihId, 'callroom'),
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

  const kemaskiniKodDq = useCallback(
    (atletId: string, kodDqBaru: string) => {
      setKodDqMap((prev) => {
        const baharu = { ...prev, [atletId]: kodDqBaru };
        if (typeof window !== 'undefined' && acaraDipilihId) {
          try {
            window.localStorage.setItem(
              kunciStoranPadang(acaraDipilihId, 'koddq'),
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
        window.localStorage.setItem(kunciStoranPadang(acaraDipilihId, 'angin'), nilaiBaru);
      } catch {
        // Abaikan jika storan penuh
      }
    }
  };

  // Kira kedudukan, saringan Top-8, susunan terbalik & tie-breaker secara masa nyata
  const hasilLangsung = useMemo(() => {
    const teksRekod = rekodRujukanInput.trim().replace(',', '.');
    const numRekod = teksRekod ? Number(teksRekod) : null;
    const rekodLama =
      numRekod !== null && Number.isFinite(numRekod) && numRekod > 0
        ? numRekod
        : acaraAktif?.rekod_nilai
          ? Number(acaraAktif.rekod_nilai)
          : null;
    return kiraKedudukanPadangJarak(barisInput, formatPadang, rekodLama);
  }, [barisInput, formatPadang, acaraAktif, rekodRujukanInput]);

  const konfigFormat = SENARAI_FORMAT_PADANG[formatPadang];
  const namaAcaraSemasa = acaraAktif?.nama_acara || 'Acara Padang';
  const namaAcaraPenuh = acaraAktif
    ? `[${acaraAktif.no_acara}] ${acaraAktif.nama_acara} (${acaraAktif.kategori})`
    : 'Acara Padang Jarak';

  // Analisis Bacaan Angin WA TR 29.10 (Lompat Jauh & Lompat Kijang)
  const kenaAngin = useMemo(
    () => isAcaraKenaAngin(namaAcaraSemasa, 'padang_jarak'),
    [namaAcaraSemasa]
  );
  const anginAnalisis = useMemo(() => analisisBacaanAngin(bacaanAngin), [bacaanAngin]);
  const anginBatalRekod = kenaAngin && anginAnalisis.adaBacaan && anginAnalisis.dibantuAngin;

  const susunanAsalMap = useMemo(() => {
    const m = new Map<string, number>();
    barisInput.forEach((b, i) => m.set(b.atlet_id, b.susunan_asal || i + 1));
    return m;
  }, [barisInput]);

  // Semakan Typo setiap atlet (semua cubaan P1-P6)
  const amaranTypoMap = useMemo(() => {
    const m = new Map<string, HasilSemakTypo>();
    hasilLangsung.forEach((row) => {
      const hasil =
        row.status_manual === 'OK'
          ? semakTypoSemuaPercubaan(namaAcaraSemasa, row.percubaan)
          : { tahap: 'ok' as const, mesej: '' };
      m.set(row.atlet_id, hasil);
    });
    return m;
  }, [hasilLangsung, namaAcaraSemasa]);

  // Ringkasan Start List Fasa A
  const ringkasanStartList = useMemo(() => {
    return hasilLangsung.map((row) => {
      const stCall = statusCallRoomUntuk(row.atlet_id, row.status_manual, row.percubaan);
      const amaran = amaranTypoMap.get(row.atlet_id);
      return {
        id: row.atlet_id,
        status_call_room: stCall,
        status_wa: row.status_manual as StatusKeputusanWA,
        ada_amaran_typo: Boolean(amaran && amaran.tahap !== 'ok'),
      };
    });
  }, [hasilLangsung, statusCallRoomUntuk, amaranTypoMap]);

  // Baris mengikut mod tab (Semua / P1-P3 / P4-P6 Susunan Terbalik Top-8)
  const barisIkutPusingan = useMemo(() => {
    if (paparanPusingan === 'akhir') {
      return hasilLangsung
        .filter((h) => h.layak_akhir)
        .sort((a, b) => (a.susunan_akhir ?? 99) - (b.susunan_akhir ?? 99));
    }
    return hasilLangsung;
  }, [hasilLangsung, paparanPusingan]);

  // Giliran Semasa (Active Call) & On Deck — ikut susunan terbalik apabila dalam Mod Akhir!
  const calonGiliranPadang = useMemo(() => {
    const sumber =
      paparanPusingan === 'akhir'
        ? barisIkutPusingan
        : [...hasilLangsung].sort(
            (a, b) => (susunanAsalMap.get(a.atlet_id) ?? 99) - (susunanAsalMap.get(b.atlet_id) ?? 99)
          );

    return sumber.map((row) => ({
      id: row.atlet_id,
      no_bib: row.no_bib || '-',
      nama_atlet: row.nama_penuh,
      kontinjen: row.kod_kontinjen || row.nama_kontinjen,
      status_wa: row.status_manual as StatusKeputusanWA,
      status_call_room: statusCallRoomUntuk(row.atlet_id, row.status_manual, row.percubaan),
      sudah_tersingkir: paparanPusingan === 'akhir' && !row.layak_akhir,
    }));
  }, [paparanPusingan, barisIkutPusingan, hasilLangsung, susunanAsalMap, statusCallRoomUntuk]);

  const giliranPadang = useMemo(
    () => kesanGiliranAktifPadang(calonGiliranPadang, indeksGiliran),
    [calonGiliranPadang, indeksGiliran]
  );

  // Tapis baris jadual mengikut tab Start List (Semua / Hadir / Belum / DNS / Amaran Typo)
  const barisDipaparkan = useMemo(() => {
    return barisIkutPusingan.filter((row) => {
      const stCall = statusCallRoomUntuk(row.atlet_id, row.status_manual, row.percubaan);
      const amaran = amaranTypoMap.get(row.atlet_id);
      if (penapisStartList === 'HADIR') return stCall === 'HADIR' && row.status_manual !== 'DNS';
      if (penapisStartList === 'BELUM_LAPOR')
        return stCall === 'BELUM_LAPOR' && row.status_manual !== 'DNS';
      if (penapisStartList === 'DNS') return stCall === 'DNS' || row.status_manual === 'DNS';
      if (penapisStartList === 'AMARAN') return Boolean(amaran && amaran.tahap !== 'ok');
      return true;
    });
  }, [barisIkutPusingan, penapisStartList, statusCallRoomUntuk, amaranTypoMap]);

  // Senarai Modal Semakan Pra-Simpan
  const senaraiModalSemak: ItemSemakPenghakiman[] = useMemo(() => {
    return hasilLangsung.map((row) => {
      const stCall = statusCallRoomUntuk(row.atlet_id, row.status_manual, row.percubaan);
      const statusEfektif: StatusKeputusanWA =
        row.status_manual !== 'OK'
          ? (row.status_manual as StatusKeputusanWA)
          : row.status_akhir === 'NM'
            ? 'NM'
            : 'OK';
      const catatan = row.terbaik !== null ? `${row.terbaik.toFixed(2)}m` : '';
      const amaran =
        statusEfektif === 'OK'
          ? amaranTypoMap.get(row.atlet_id) || { tahap: 'ok' as const, mesej: '' }
          : { tahap: 'ok' as const, mesej: '' };

      return {
        id: row.atlet_id,
        lorong_atau_giliran: susunanAsalMap.get(row.atlet_id) ?? '-',
        no_bib: row.no_bib || '-',
        nama_atlet: row.nama_penuh,
        kontinjen: row.nama_kontinjen,
        catatan_paparan: catatan,
        status_wa: statusEfektif,
        kod_dq: kodDqMap[row.atlet_id] || '',
        status_call_room: stCall,
        amaran_typo: amaran,
      };
    });
  }, [hasilLangsung, statusCallRoomUntuk, amaranTypoMap, susunanAsalMap, kodDqMap]);

  const kemaskiniPercubaan = (atletId: string, indeks: number, nilaiBaharu: string) => {
    if (nilaiBaharu.trim()) {
      kemaskiniCallRoom(atletId, 'HADIR');
    }
    setBarisInput((prev) =>
      prev.map((row) => {
        if (row.atlet_id !== atletId) return row;
        const salin = [...row.percubaan];
        salin[indeks] = nilaiBaharu;
        return { ...row, percubaan: salin };
      })
    );
  };

  const kemaskiniStatusManual = (
    atletId: string,
    statusBaharu: InputBarisPadang['status_manual'],
    kodDqBaru?: string
  ) => {
    if (statusBaharu === 'DNS') {
      kemaskiniCallRoom(atletId, 'DNS');
    } else if (callRoomMap[atletId] === 'DNS') {
      kemaskiniCallRoom(atletId, 'HADIR');
    }
    if (kodDqBaru !== undefined) {
      kemaskiniKodDq(atletId, statusBaharu === 'DQ' ? kodDqBaru : '');
    }
    setBarisInput((prev) =>
      prev.map((row) => (row.atlet_id === atletId ? { ...row, status_manual: statusBaharu } : row))
    );
  };

  const handleTukarCallRoom = (
    atletId: string,
    statusManualSemasa: InputBarisPadang['status_manual'],
    statusBaru: StatusKehadiranCallRoom
  ) => {
    kemaskiniCallRoom(atletId, statusBaru);
    if (statusBaru === 'DNS') {
      kemaskiniStatusManual(atletId, 'DNS', '');
    } else if (statusManualSemasa === 'DNS') {
      kemaskiniStatusManual(atletId, 'OK', '');
    }
  };

  const handleTambahAtlet = async (ids: string[]) => {
    if (!acaraDipilihId || ids.length === 0) return;
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/hakim/padang-jarak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tambah_atlet_borang',
        acaraId: acaraDipilihId,
        atletIds: ids,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setAtletTambahId('');
      await muatBorangAcara(acaraDipilihId, pin);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menambah atlet.' });
    }
  };

  const handleBuangAtlet = async (atletId: string, nama: string) => {
    if (!confirm(`Keluarkan ${nama} daripada borang acara ini?`)) return;
    await fetch('/api/hakim/padang-jarak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'buang_atlet_borang',
        acaraId: acaraDipilihId,
        atletId,
      }),
    });
    await muatBorangAcara(acaraDipilihId, pin);
  };

  const handleSimpan = async (tandakanTamat: boolean) => {
    if (!acaraDipilihId) return;
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/hakim/padang-jarak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'simpan_skor',
        acaraId: acaraDipilihId,
        formatPadang,
        hadKelayakanUkuran: hadUkuran ? Number(hadUkuran) : null,
        baris: barisInput,
        tandakanTamat,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setBukaModalSemak(false);
      setNotis({ ok: true, teks: json.mesej });
      await muatSenaraiAcara(pin);
      await muatBorangAcara(acaraDipilihId, pin);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menyimpan skor.' });
    }
  };

  const atletBelumMasuk = useMemo(() => {
    const setAda = new Set(barisInput.map((b) => b.atlet_id));
    return atletKategori.filter((a) => !setAda.has(a.atlet_id));
  }, [atletKategori, barisInput]);

  const bilLayakAkhir = useMemo(
    () => hasilLangsung.filter((h) => h.layak_akhir).length,
    [hasilLangsung]
  );

  // Senarai indeks kolum percubaan mengikut tab aktif
  const kolumPusingan = useMemo(() => {
    if (paparanPusingan === 'awal') {
      return Array.from({ length: konfigFormat.pusinganAwal }, (_, i) => i);
    }
    if (paparanPusingan === 'akhir' && konfigFormat.pusinganAkhir > 0) {
      return Array.from(
        { length: konfigFormat.pusinganAkhir },
        (_, i) => konfigFormat.pusinganAwal + i
      );
    }
    return Array.from({ length: konfigFormat.jumlahPusingan }, (_, i) => i);
  }, [paparanPusingan, konfigFormat]);

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mx-auto mb-3">
              <Ruler className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-xl font-black">Hakim Padang Jarak &amp; Balingan</h1>
            <p className="text-xs text-slate-400 mt-1">
              Format 3+3 Top-8 KOM / MSSM &amp; Kelonggaran MSSN Sabah (PIN Hakim:{' '}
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                PIN Hakim / Admin
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="2027"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm tracking-widest"
                required
              />
            </div>
          </div>
          {ralatLogin && (
            <div className="rounded-lg bg-red-500/15 border border-red-500/40 px-3 py-2 text-xs text-red-300">
              {ralatLogin}
            </div>
          )}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Kad Skor Padang (WA TR 25)
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-32 print:bg-white print:text-black print:pb-0">
      {/* HEADER */}
      <header className="bg-gradient-to-r from-slate-900 via-emerald-950/60 to-slate-900 border-b border-emerald-500/30 px-4 py-4 print:bg-white print:border-b-4 print:border-slate-900">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-400 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <Ruler className="w-4 h-4" /> Kad Skor Hakim Padang Jarak &amp; Balingan (KOM / MSSM /
              MSSN Sabah)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" kod={kodUrl} />
              <h1 className="text-lg sm:text-xl font-black text-white print:text-black">
                {namaKejohanan}
              </h1>
            </div>
            {acaraAktif && (
              <p className="text-xs text-amber-300 print:text-black font-bold">
                [{acaraAktif.no_acara}] {acaraAktif.nama_acara} ({acaraAktif.kategori}) —{' '}
                {acaraAktif.peringkat_pusingan}
                {rekodRujukanInput
                  ? ` • Rekod Semasa: ${Number(rekodRujukanInput).toFixed(2)}m`
                  : ''}
                {kenaAngin && anginAnalisis.adaBacaan && !anginAnalisis.ralatFormat
                  ? ` • Angin: ${anginAnalisis.paparan}${anginBatalRekod ? ' (Tidak Sah RB)' : ''}`
                  : ''}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Link
              href="/hakim/lompat-tinggi"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <TrendingUp className="w-3.5 h-3.5" /> Lompat Tinggi
            </Link>
            <Link
              href="/hakim"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <ClipboardCheck className="w-3.5 h-3.5" /> Panel Hakim Balapan
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak Kad Skor A4
            </button>
            <button
              type="button"
              disabled={sedangProses || !acaraDipilihId}
              onClick={() => handleSimpan(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black text-xs"
            >
              <Save className="w-4 h-4" /> Simpan Kemajuan
            </button>
            <button
              type="button"
              disabled={sedangProses || !acaraDipilihId || barisInput.length === 0}
              onClick={() => setBukaModalSemak(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs"
            >
              <ShieldCheck className="w-4 h-4" /> Semak &amp; Hantar Admin
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-5 space-y-5">
        {/* PILIH ACARA, FORMAT WA / MSSM / MSSN SABAH, REKOD & BACAAN ANGIN */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4 print:hidden">
          <div className="grid lg:grid-cols-12 gap-3">
            <div className="lg:col-span-4">
              <label className="block text-[11px] font-black text-amber-300 uppercase mb-1">
                1. Pilih Acara Padang (Jarak / Balingan)
              </label>
              <select
                value={acaraDipilihId}
                onChange={(e) => muatBorangAcara(e.target.value, pin)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm font-bold text-white"
              >
                {acaraList.length === 0 ? (
                  <option value="">Tiada acara padang jarak ditemui — jana di /admin/acara</option>
                ) : (
                  acaraList.map((ac) => (
                    <option key={ac.id} value={ac.id}>
                      [{ac.no_acara}] {ac.nama_acara} ({ac.kategori}) — {ac.bil_peserta} atlet [
                      {ac.status.toUpperCase()}]
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="lg:col-span-4">
              <label className="block text-[11px] font-black text-emerald-300 uppercase mb-1">
                2. Mod Peraturan Percubaan (KOM / MSSM / MSSN Sabah)
              </label>
              <select
                value={formatPadang}
                onChange={(e) => {
                  setFormatPadang(e.target.value as FormatPadangJarak);
                  setPaparanPusingan('semua');
                  setIndeksGiliran(0);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm font-bold text-emerald-300"
              >
                {Object.values(SENARAI_FORMAT_PADANG).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-black text-amber-300 uppercase mb-1">
                Rekod Semasa (m)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={rekodRujukanInput}
                onChange={(e) => setRekodRujukanInput(e.target.value)}
                placeholder="cth: 4.90"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-amber-500/40 text-xs sm:text-sm font-mono font-black text-amber-300"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-black text-cyan-300 uppercase mb-1">
                Had Ukuran (m)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={hadUkuran}
                onChange={(e) => setHadUkuran(e.target.value)}
                placeholder="cth: 7.00"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm font-mono text-cyan-200"
              />
            </div>
          </div>

          {/* Info Piawaian Alatan & Bar Bacaan Angin WA TR 29.10 (Lompat Jauh / Kijang) */}
          {acaraAktif && (
            <div className="grid lg:grid-cols-12 gap-3">
              <div
                className={`${
                  kenaAngin ? 'lg:col-span-7' : 'lg:col-span-12'
                } rounded-xl bg-blue-950/40 border border-blue-500/30 px-3.5 py-2.5 text-xs text-blue-100 flex items-center gap-2`}
              >
                <Info className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong className="text-amber-300">
                    {rujukanSpesifikasiPadang(acaraAktif.nama_acara, acaraAktif.kategori)}
                  </strong>
                  <span className="text-slate-300 block sm:inline sm:ml-2">
                    — {konfigFormat.perihalan}
                  </span>
                </span>
              </div>

              {kenaAngin && (
                <div
                  className={`lg:col-span-5 rounded-xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 ${
                    anginBatalRekod
                      ? 'bg-amber-950/40 border-amber-400/70'
                      : 'bg-slate-950/80 border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Wind className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span className="text-[11px] font-black uppercase text-emerald-300">
                      Angin (m/s):
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={bacaanAngin}
                      onChange={(e) => kemaskiniBacaanAngin(e.target.value)}
                      placeholder="+1.2"
                      className="w-20 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs font-black text-white focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div className="text-[11px] font-bold">
                    {anginAnalisis.ralatFormat ? (
                      <span className="text-red-300">Format tidak sah</span>
                    ) : !anginAnalisis.adaBacaan ? (
                      <span className="text-slate-400">WA TR 29.10 (&lt;= +2.0 m/s)</span>
                    ) : anginBatalRekod ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5" /> Sah Pingat • Tidak Sah RB
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {anginAnalisis.paparan} (Sah RB)
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bar Tambah Atlet + Penukar Pusingan Awal / Akhir Top-8 Susunan Terbalik */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPaparanPusingan('semua');
                  setIndeksGiliran(0);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-black border ${
                  paparanPusingan === 'semua'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-950 text-slate-300 border-slate-700'
                }`}
              >
                Semua Pusingan (P1–P{konfigFormat.jumlahPusingan})
              </button>

              {konfigFormat.pusinganAkhir > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPaparanPusingan('awal');
                      setIndeksGiliran(0);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-black border ${
                      paparanPusingan === 'awal'
                        ? 'bg-blue-600 text-white border-blue-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700'
                    }`}
                  >
                    Pusingan Awal (P1–P{konfigFormat.pusinganAwal})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaparanPusingan('akhir');
                      setIndeksGiliran(0);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border ${
                      paparanPusingan === 'akhir'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-lg shadow-emerald-500/20'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                    }`}
                  >
                    <ArrowDownUp className="w-3.5 h-3.5" />
                    Pusingan Akhir Top-8 • Susunan Terbalik ({bilLayakAkhir} Layak)
                  </button>
                </>
              )}
            </div>

            {/* Tambah Atlet Kategori ke Borang */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={atletTambahId}
                onChange={(e) => setAtletTambahId(e.target.value)}
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs max-w-[210px]"
              >
                <option value="">
                  + Tambah Atlet {acaraAktif?.kategori} ({atletBelumMasuk.length})
                </option>
                {atletBelumMasuk.map((a) => (
                  <option key={a.atlet_id} value={a.atlet_id}>
                    [{a.no_bib || '-'}] {a.nama_penuh} ({a.kod_kontinjen})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!atletTambahId || sedangProses}
                onClick={() => handleTambahAtlet([atletTambahId])}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold"
              >
                <UserPlus className="w-3.5 h-3.5" /> Tambah
              </button>
              {atletBelumMasuk.length > 0 && (
                <button
                  type="button"
                  disabled={sedangProses}
                  onClick={() => handleTambahAtlet(atletBelumMasuk.map((a) => a.atlet_id))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-purple-600/25 border border-purple-400/40 text-purple-200 hover:bg-purple-600/35 text-xs font-bold"
                >
                  <Users className="w-3.5 h-3.5" /> Muat Semua ({atletBelumMasuk.length})
                </button>
              )}
            </div>
          </div>
        </section>

        {/* PANEL START LIST FASA A + GILIRAN SEMASA (ACTIVE CALL & ON DECK) */}
        {hasilLangsung.length > 0 && (
          <PanelStartListHakim
            senarai={ringkasanStartList}
            penapis={penapisStartList}
            onTukarPenapis={setPenapisStartList}
            atletSemasa={giliranPadang.semasa}
            atletSeterusnya={giliranPadang.seterusnya}
            onLompatGiliranSeterusnya={() =>
              setIndeksGiliran(
                () => (giliranPadang.indeksSebenar + 1) % Math.max(1, calonGiliranPadang.length)
              )
            }
          />
        )}

        {/* NOTIS */}
        {notis && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border print:hidden ${
              notis.ok
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {notis.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notis.teks}</span>
          </div>
        )}

        {/* SEPANDUK SUSUNAN TERBALIK APABILA MOD AKHIR AKTIF */}
        {paparanPusingan === 'akhir' && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2 print:hidden">
            <ArrowDownUp className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>MOD PUSINGAN AKHIR (WA TR 25.6 — SUSUNAN TERBALIK):</strong> Baris di bawah
              disusun automatik mengikut giliran melontar/melompat — atlet tempat ke-8 bermula
              dahulu, dan <strong>pendahulu (tempat ke-1) melontar paling akhir</strong>.
            </span>
          </div>
        )}

        {/* JADUAL KAD SKOR RASMI (6 PERCUBAAN + SIMBOL X / - / r / < + AUTO TIE-BREAKER) */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden print:bg-white print:border-slate-900">
          {barisDipaparkan.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-sm text-slate-400">
              <p>
                {paparanPusingan === 'akhir'
                  ? 'Belum ada catatan sah pada Pusingan 1–3 untuk menyaring 8 atlet terbaik.'
                  : hasilLangsung.length > 0
                    ? 'Tiada atlet bagi penapis Start List dipilih. Klik tab "Semua" di atas.'
                    : 'Tiada atlet dalam borang acara ini. Klik "Muat Semua" di atas untuk memuatkan atlet kategori ini.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950 text-slate-300 print:bg-slate-200 print:text-black border-b border-slate-800 uppercase text-[10px]">
                    <th className="py-3 px-2.5 text-center w-10">
                      {paparanPusingan === 'akhir' ? 'Gil.' : '#'}
                    </th>
                    <th className="py-3 px-2.5 min-w-[200px]">Atlet &amp; Kontinjen</th>
                    {kolumPusingan.map((idx) => (
                      <th
                        key={idx}
                        className={`py-3 px-2 text-center min-w-[104px] ${
                          idx >= konfigFormat.pusinganAwal
                            ? 'bg-emerald-950/40 text-emerald-300 print:bg-slate-100 print:text-black'
                            : ''
                        }`}
                      >
                        P{idx + 1}
                        {idx >= konfigFormat.pusinganAwal ? ' (Akhir)' : ''}
                      </th>
                    ))}
                    <th className="py-3 px-2.5 text-center bg-amber-500/10 text-amber-300 print:text-black min-w-[82px]">
                      Terbaik
                    </th>
                    <th className="py-3 px-2.5 text-center min-w-[60px]">Ked.</th>
                    <th className="py-3 px-2.5 text-left min-w-[190px] print:hidden">
                      Status WA (1-Klik)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 print:divide-slate-400">
                  {barisDipaparkan.map((row, idxBaris) => {
                    const stCall = statusCallRoomUntuk(row.atlet_id, row.status_manual, row.percubaan);
                    const sedangGiliran = giliranPadang.semasa?.id === row.atlet_id;
                    const terkunciAkhir =
                      konfigFormat.pusinganAkhir > 0 && !row.layak_akhir;
                    const dikunciStatus =
                      row.status_manual === 'DNS' ||
                      row.status_manual === 'DQ' ||
                      row.status_manual === 'DNF';
                    const amaranBaris = amaranTypoMap.get(row.atlet_id);

                    return (
                      <tr
                        key={row.atlet_id}
                        className={`${
                          sedangGiliran
                            ? 'bg-amber-500/15 print:bg-white'
                            : row.kedudukan === 1
                              ? 'bg-amber-500/10 print:bg-white'
                              : dikunciStatus
                                ? 'bg-slate-950/60 opacity-75 print:opacity-100 print:bg-white'
                                : row.layak_akhir && konfigFormat.kuotaAkhir > 0
                                  ? 'bg-emerald-500/5 print:bg-white'
                                  : 'hover:bg-slate-800/40'
                        }`}
                      >
                        {/* Giliran */}
                        <td className="py-3 px-2 text-center align-top">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-mono font-black text-xs border print:border-slate-400 print:bg-white print:text-black ${
                              sedangGiliran
                                ? 'bg-amber-400 text-slate-950 border-amber-300'
                                : 'bg-slate-950 text-slate-300 border-slate-700'
                            }`}
                          >
                            {paparanPusingan === 'akhir'
                              ? row.susunan_akhir
                              : susunanAsalMap.get(row.atlet_id) ?? idxBaris + 1}
                          </span>
                        </td>

                        {/* Maklumat Atlet & Status Bilik Panggilan */}
                        <td className="py-3 px-2.5 align-top">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] font-black text-amber-300 print:border print:text-black">
                              {row.no_bib || '-'}
                            </span>
                            {sedangGiliran && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black print:hidden">
                                GILIRAN
                              </span>
                            )}
                            {row.layak_akhir && konfigFormat.kuotaAkhir > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-black print:hidden">
                                TOP-8 {row.kedudukan_p3 ? `(#${row.kedudukan_p3})` : ''}
                              </span>
                            )}
                            {row.is_pecah_rekod && (
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black ${
                                  anginBatalRekod
                                    ? 'bg-amber-500/25 border border-amber-400 text-amber-200 print:text-black'
                                    : 'bg-red-600 text-white'
                                }`}
                              >
                                <Flame className="w-2.5 h-2.5" />
                                {anginBatalRekod ? 'ANGIN > +2.0 (TIDAK SAH RB)' : 'REKOD'}
                              </span>
                            )}
                          </div>
                          <div
                            className={`font-black text-white print:text-black text-xs sm:text-sm mt-0.5 ${
                              row.status_manual === 'DNS' ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {row.nama_penuh}
                          </div>
                          <div className="text-[11px] text-slate-400 print:text-slate-700">
                            [{row.kod_kontinjen}] {row.nama_kontinjen}
                          </div>

                          {/* Kawalan Pantas Bilik Panggilan (Call Room) */}
                          <div className="flex items-center gap-1 mt-1.5 print:hidden">
                            <span className="text-[9px] text-slate-500 mr-0.5">Call Room:</span>
                            {(['HADIR', 'BELUM_LAPOR', 'DNS'] as StatusKehadiranCallRoom[]).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() =>
                                    handleTukarCallRoom(row.atlet_id, row.status_manual, st)
                                  }
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${
                                    stCall === st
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

                          {row.nota_tie_breaker && (
                            <div className="text-[10px] font-bold text-amber-300 print:text-black mt-1">
                              ↳ {row.nota_tie_breaker}
                            </div>
                          )}
                        </td>

                        {/* Petak Percubaan P1–P6 */}
                        {kolumPusingan.map((idxP) => {
                          const isKolumAkhir = idxP >= konfigFormat.pusinganAwal;
                          const dikunci = dikunciStatus || (isKolumAkhir && terkunciAkhir);
                          const val = row.percubaan[idxP] ?? '';
                          const typoSel =
                            !dikunci && val ? semakTypoSatuPetak(namaAcaraSemasa, val) : null;

                          return (
                            <td
                              key={idxP}
                              className={`py-2 px-1.5 align-top text-center ${
                                isKolumAkhir ? 'bg-emerald-950/20 print:bg-white' : ''
                              }`}
                            >
                              {dikunci ? (
                                <div className="py-2 text-[10px] text-slate-500 print:text-slate-400 font-mono inline-flex items-center gap-1">
                                  {isKolumAkhir && terkunciAkhir ? (
                                    '—'
                                  ) : (
                                    <>
                                      <Lock className="w-2.5 h-2.5" /> {row.status_manual}
                                    </>
                                  )}
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={val}
                                    onChange={(e) =>
                                      kemaskiniPercubaan(row.atlet_id, idxP, e.target.value)
                                    }
                                    placeholder="0.00"
                                    title={typoSel && typoSel.tahap !== 'ok' ? typoSel.mesej : undefined}
                                    className={`w-full px-1.5 py-1.5 rounded-lg text-center font-mono font-black text-xs border focus:outline-none print:border-slate-400 print:bg-white print:text-black ${
                                      typoSel?.tahap === 'ralat'
                                        ? 'bg-red-950/50 border-red-500 text-red-200'
                                        : typoSel?.tahap === 'amaran'
                                          ? 'bg-amber-950/50 border-amber-400 text-amber-200'
                                          : val === 'X'
                                            ? 'bg-red-500/20 border-red-500/60 text-red-300'
                                            : val === '-' || val === 'r' || val === '<'
                                              ? 'bg-slate-800 border-slate-600 text-slate-300'
                                              : val
                                                ? 'bg-slate-950 border-emerald-500/50 text-emerald-300'
                                                : 'bg-slate-950 border-slate-700 text-white'
                                    }`}
                                  />
                                  {/* Butang Simbol Pantas Rasmi WA */}
                                  <div className="flex items-center justify-center gap-0.5 print:hidden">
                                    {['X', '-', 'r', ...(hadUkuran ? ['<'] : [])].map((simbol) => (
                                      <button
                                        key={simbol}
                                        type="button"
                                        onClick={() =>
                                          kemaskiniPercubaan(
                                            row.atlet_id,
                                            idxP,
                                            val === simbol ? '' : simbol
                                          )
                                        }
                                        title={
                                          simbol === 'X'
                                            ? 'Batal (Foul)'
                                            : simbol === '-'
                                              ? 'Langkau (Pass)'
                                              : simbol === 'r'
                                                ? 'Tarik Diri (Retired)'
                                                : `Bawah had ukuran (< ${hadUkuran}m)`
                                        }
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-black transition ${
                                          val === simbol
                                            ? simbol === 'X'
                                              ? 'bg-red-600 text-white'
                                              : 'bg-amber-400 text-slate-950'
                                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                        }`}
                                      >
                                        {simbol}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}

                        {/* Terbaik & Ke-2 */}
                        <td className="py-3 px-2 text-center align-top bg-amber-500/5 print:bg-white">
                          <div className="font-mono font-black text-sm sm:text-base text-amber-300 print:text-black">
                            {row.terbaik !== null
                              ? `${row.terbaik.toFixed(2)}m`
                              : row.status_akhir !== 'OK'
                                ? row.status_akhir
                                : '-'}
                          </div>
                          {row.kedua_terbaik !== null && (
                            <div className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                              Ke-2: {row.kedua_terbaik.toFixed(2)}
                            </div>
                          )}
                        </td>

                        {/* Kedudukan */}
                        <td className="py-3 px-2 text-center align-top">
                          {row.kedudukan !== null ? (
                            <span
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-black text-sm ${
                                row.kedudukan === 1
                                  ? 'bg-amber-400 text-slate-950'
                                  : row.kedudukan === 2
                                    ? 'bg-slate-300 text-slate-950'
                                    : row.kedudukan === 3
                                      ? 'bg-amber-700 text-white'
                                      : 'bg-slate-800 text-slate-200 print:text-black'
                              }`}
                            >
                              {row.kedudukan}
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-slate-500">
                              {row.status_akhir !== 'OK' ? row.status_akhir : '-'}
                            </span>
                          )}
                        </td>

                        {/* Kawalan Status WA 1-Klik + Kod DQ + Amaran Typo + Padam */}
                        <td className="py-2.5 px-2 align-top print:hidden">
                          <div className="flex items-start justify-between gap-1.5">
                            <KawalanStatusWA
                              jenis="padang_jarak"
                              statusCallRoom={stCall}
                              statusWA={row.status_manual as StatusKeputusanWA}
                              kodDQ={kodDqMap[row.atlet_id] || ''}
                              amaranTypo={amaranBaris}
                              onTukarStatus={(statusBaru, kodDQBaru) =>
                                kemaskiniStatusManual(row.atlet_id, statusBaru, kodDQBaru)
                              }
                              onBukaKunciDNS={() =>
                                handleTukarCallRoom(row.atlet_id, row.status_manual, 'HADIR')
                              }
                            />
                            <button
                              type="button"
                              onClick={() => handleBuangAtlet(row.atlet_id, row.nama_penuh)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300 shrink-0"
                              title="Buang daripada borang"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* RUANG TANDATANGAN CETAKAN KAD SKOR RASMI A4 */}
          <div className="hidden print:grid grid-cols-3 gap-8 p-6 border-t-2 border-slate-900 text-xs mt-4">
            <div className="space-y-10">
              <div className="font-bold">Disediakan Oleh (Ketua Hakim Stesen):</div>
              <div className="border-t border-slate-900 pt-1">Nama, Tandatangan &amp; Masa</div>
            </div>
            <div className="space-y-10">
              <div className="font-bold">Disemak Oleh (Referi Padang):</div>
              <div className="border-t border-slate-900 pt-1">Nama, Tandatangan &amp; Masa</div>
            </div>
            <div className="space-y-10">
              <div className="font-bold">Disahkan Oleh (Urus Setia / Statistik):</div>
              <div className="border-t border-slate-900 pt-1">{penganjur}</div>
            </div>
          </div>
        </section>

        {/* RINGKASAN PODIUM MASA NYATA */}
        {hasilLangsung.some((h) => h.kedudukan !== null && h.kedudukan <= 3) && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 print:hidden">
            <div className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5 mb-3">
              <Trophy className="w-4 h-4" /> Ringkasan Podium Semasa (Auto WA TR 25.22)
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {[1, 2, 3].map((pos) => {
                const pemenang = hasilLangsung.filter((h) => h.kedudukan === pos);
                return (
                  <div
                    key={pos}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1"
                  >
                    <div className="text-[10px] font-black uppercase text-slate-400">
                      {pos === 1
                        ? '🥇 Pingat Emas'
                        : pos === 2
                          ? '🥈 Pingat Perak'
                          : '🥉 Pingat Gangsa'}
                    </div>
                    {pemenang.length === 0 ? (
                      <div className="text-xs text-slate-600">—</div>
                    ) : (
                      pemenang.map((p) => (
                        <div key={p.atlet_id}>
                          <div className="text-sm font-black text-white">{p.nama_penuh}</div>
                          <div className="text-xs text-amber-300 font-mono font-bold">
                            {p.terbaik?.toFixed(2)}m • {p.nama_kontinjen}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* PETUNJUK SIMBOL RASMI */}
        <footer className="rounded-xl bg-slate-900/60 border border-slate-800 px-4 py-3 text-[11px] text-slate-400 flex flex-wrap gap-x-5 gap-y-1 print:text-black print:bg-white print:border-slate-400">
          <span>
            <strong className="text-red-300 print:text-black">X</strong> = Batal (Foul)
          </span>
          <span>
            <strong className="text-slate-200 print:text-black">-</strong> = Langkau Percubaan (Pass)
          </span>
          <span>
            <strong className="text-slate-200 print:text-black">r</strong> = Tarik Diri (Retired)
          </span>
          <span>
            <strong className="text-cyan-300 print:text-black">&lt;</strong> = Bawah Garisan Had
            Ukuran (Kelonggaran MSSN Sabah/MSSD)
          </span>
          <span>
            <strong className="text-amber-300 print:text-black">NM</strong> = Tiada Catatan Sah (No
            Mark)
          </span>
        </footer>
      </main>

      {/* MODAL SEMAKAN PRA-SIMPAN SEBELUM HANTAR ADMIN */}
      <ModalSemakPenghakiman
        buka={bukaModalSemak}
        namaAcara={namaAcaraPenuh}
        jenis="padang_jarak"
        senarai={senaraiModalSemak}
        sedangSimpan={sedangProses}
        onTutup={() => setBukaModalSemak(false)}
        onSahkanHantar={() => handleSimpan(true)}
      />
    </div>
  );
}

export default function HakimPadangJarakPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan Kad Skor Hakim Padang (WA TR 25)...
        </div>
      }
    >
      <HakimPadangJarakContent />
    </Suspense>
  );
}