'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  TrendingUp,
  Lock,
  Save,
  Printer,
  Flame,
  Trophy,
  UserPlus,
  Users,
  Plus,
  X,
  Delete,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Trash2,
  ShieldCheck,
  Ruler,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import {
  InputBarisTinggi,
  cadanganKetinggianAwal,
  kiraKedudukanLompatTinggi,
  rujukanSpesifikasiTinggi,
  susunKetinggian,
} from '@/lib/enjinLompatTinggi';

interface AcaraTinggi {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  status: string;
  rekod_nilai: string | null;
  ketinggian_json: unknown;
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

function HakimLompatTinggiContent() {
  const searchParams = useSearchParams();
  const [kodUrl, setKodUrl] = useState(searchParams.get('kod') || 'demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [penganjur, setPenganjur] = useState('');
  const [acaraList, setAcaraList] = useState<AcaraTinggi[]>([]);
  const [acaraDipilihId, setAcaraDipilihId] = useState('');
  const [acaraAktif, setAcaraAktif] = useState<AcaraTinggi | null>(null);
  const [atletKategori, setAtletKategori] = useState<AtletKategori[]>([]);

  // Senarai ketinggian palang & baris matriks atlet
  const [ketinggianList, setKetinggianList] = useState<string[]>([
    '1.40',
    '1.45',
    '1.50',
    '1.55',
    '1.60',
  ]);
  const [inputPalangBaru, setInputPalangBaru] = useState('');
  const [barisInput, setBarisInput] = useState<InputBarisTinggi[]>([]);
  const [atletTambahId, setAtletTambahId] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatSenaraiAcara = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/hakim/lompat-tinggi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_acara' }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setPenganjur(json.kejohanan.penganjur);
      setAcaraList(json.acaraList || []);
      return json.acaraList as AcaraTinggi[];
    },
    [kodUrl]
  );

  const muatBorangAcara = useCallback(
    async (acaraId: string, pinGuna: string) => {
      if (!acaraId) return;
      setSedangProses(true);
      const res = await fetch('/api/hakim/lompat-tinggi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_borang', acaraId }),
      });
      setSedangProses(false);
      if (!res.ok) return;
      const json = await res.json();
      const ac: AcaraTinggi = json.acara;
      setAcaraAktif(ac);
      setAcaraDipilihId(ac.id);
      setAtletKategori(json.atletKategori || []);

      const palangDb = Array.isArray(ac.ketinggian_json)
        ? susunKetinggian(ac.ketinggian_json as Array<string | number>)
        : [];
      const palangAwal =
        palangDb.length > 0 ? palangDb : cadanganKetinggianAwal(ac.nama_acara, ac.kategori);
      setKetinggianList(palangAwal);

      const rows: InputBarisTinggi[] = (json.pesertaRows || []).map(
        (
          r: {
            atlet_id: string;
            kontinjen_id: string;
            nama_penuh: string;
            no_bib: string | null;
            nama_kontinjen: string;
            kod_kontinjen: string;
            status_atlet: 'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM';
            percubaan_json: unknown;
            susunan_giliran: number | null;
          },
          idx: number
        ) => {
          const matriksAsal: Record<string, string> =
            r.percubaan_json &&
            typeof r.percubaan_json === 'object' &&
            !Array.isArray(r.percubaan_json)
              ? (r.percubaan_json as Record<string, string>)
              : {};
          return {
            atlet_id: r.atlet_id,
            kontinjen_id: r.kontinjen_id,
            nama_penuh: r.nama_penuh,
            no_bib: r.no_bib,
            nama_kontinjen: r.nama_kontinjen,
            kod_kontinjen: r.kod_kontinjen,
            status_manual: r.status_atlet || 'OK',
            matriks: matriksAsal,
            susunan_asal: r.susunan_giliran || idx + 1,
          };
        }
      );

      setBarisInput(rows);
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

  // Kiraan masa nyata WA TR 26.2 (3x X berturut) & WA TR 26.8 (Countback 4 lapis)
  const hasilLangsung = useMemo(() => {
    const rekodLama = acaraAktif?.rekod_nilai ? Number(acaraAktif.rekod_nilai) : null;
    return kiraKedudukanLompatTinggi(barisInput, ketinggianList, rekodLama);
  }, [barisInput, ketinggianList, acaraAktif]);

  const adaJumpOffEmas = useMemo(
    () => hasilLangsung.some((h) => h.perlu_jump_off),
    [hasilLangsung]
  );

  // Pengurusan Ketinggian Palang (+5cm / +4cm / +3cm / +2cm / +1cm / Custom)
  const tambahKenaikanPalang = (cm: number) => {
    const terakhir =
      ketinggianList.length > 0 ? Number(ketinggianList[ketinggianList.length - 1]) : 1.2;
    const baharu = Math.round((terakhir + cm / 100) * 100) / 100;
    if (baharu > 7.0) return;
    setKetinggianList((prev) => susunKetinggian([...prev, baharu.toFixed(2)]));
  };

  const tambahPalangManual = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(inputPalangBaru.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0.4 || n > 7.0) return;
    setKetinggianList((prev) => susunKetinggian([...prev, n.toFixed(2)]));
    setInputPalangBaru('');
  };

  const buangPalang = (hStr: string) => {
    if (ketinggianList.length <= 1) return;
    if (!confirm(`Padam ketinggian palang ${hStr}m daripada matriks?`)) return;
    setKetinggianList((prev) => prev.filter((x) => x !== hStr));
  };

  const gunaPratetapPalang = (senaraiBaru: string[]) => {
    setKetinggianList(susunKetinggian(senaraiBaru));
  };

  // Tap simbol O / X / - / Padam 1 simbol pada petak atlet
  const tekanSimbol = (atletId: string, hStr: string, simbol: 'O' | 'X' | '-' | 'BACK') => {
    setBarisInput((prev) =>
      prev.map((row) => {
        if (row.atlet_id !== atletId) return row;
        const semasa = row.matriks[hStr] || '';
        let baharu = semasa;
        if (simbol === 'BACK') {
          baharu = semasa.slice(0, -1);
        } else {
          if (semasa.includes('O') || semasa.length >= 3) return row;
          baharu = semasa + simbol;
        }
        return {
          ...row,
          matriks: { ...row.matriks, [hStr]: baharu },
        };
      })
    );
  };

  const kemaskiniStatusManual = (
    atletId: string,
    statusBaharu: InputBarisTinggi['status_manual']
  ) => {
    setBarisInput((prev) =>
      prev.map((row) => (row.atlet_id === atletId ? { ...row, status_manual: statusBaharu } : row))
    );
  };

  const handleCiptaAcaraPantas = async (kategori: string) => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/hakim/lompat-tinggi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'cipta_acara_pantas',
        namaAcara: 'Lompat Tinggi',
        kategori,
        rekodNilai: kategori === 'L18' ? 1.78 : kategori === 'P18' ? 1.48 : 1.55,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatSenaraiAcara(pin);
      await muatBorangAcara(json.acaraId, pin);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal mencipta acara.' });
    }
  };

  const handleTambahAtlet = async (ids: string[]) => {
    if (!acaraDipilihId || ids.length === 0) return;
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/hakim/lompat-tinggi', {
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
    await fetch('/api/hakim/lompat-tinggi', {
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
    const res = await fetch('/api/hakim/lompat-tinggi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'simpan_skor',
        acaraId: acaraDipilihId,
        ketinggian: ketinggianList,
        baris: barisInput,
        tandakanTamat,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatSenaraiAcara(pin);
      await muatBorangAcara(acaraDipilihId, pin);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menyimpan matriks.' });
    }
  };

  const atletBelumMasuk = useMemo(() => {
    const setAda = new Set(barisInput.map((b) => b.atlet_id));
    return atletKategori.filter((a) => !setAda.has(a.atlet_id));
  }, [atletKategori, barisInput]);

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-xl font-black">Hakim Lompat Tinggi & Bergalah</h1>
            <p className="text-xs text-slate-400 mt-1">
              Matriks Palang O/X/- & Auto-Countback WA TR 26.8 (PIN Hakim:{' '}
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
            className="w-full py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Matriks Palang (WA TR 26)
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20 print:bg-white print:text-black print:pb-0">
      {/* HEADER */}
      <header className="bg-gradient-to-r from-slate-900 via-purple-950/60 to-slate-900 border-b border-purple-500/30 px-4 py-4 print:bg-white print:border-b-4 print:border-slate-900">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-purple-300 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <TrendingUp className="w-4 h-4" /> Matriks Palang Lompat Tinggi & Bergalah (KOM /
              WA TR 26.8 / MSSM)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white print:text-black">
              {namaKejohanan}
            </h1>
            </div>
            {acaraAktif && (
              <p className="text-xs text-amber-300 print:text-black font-bold">
                [{acaraAktif.no_acara}] {acaraAktif.nama_acara} ({acaraAktif.kategori}) —{' '}
                {acaraAktif.peringkat_pusingan}
                {acaraAktif.rekod_nilai
                  ? ` • Rekod Semasa: ${Number(acaraAktif.rekod_nilai).toFixed(2)}m`
                  : ''}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Link
              href="/hakim/padang-jarak"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Ruler className="w-3.5 h-3.5" /> Padang Jarak (3+3)
            </Link>
            <Link
              href="/hakim"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <ClipboardCheck className="w-3.5 h-3.5" /> Balapan
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak Kad A4
            </button>
            <button
              type="button"
              disabled={sedangProses || !acaraDipilihId}
              onClick={() => handleSimpan(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black text-xs"
            >
              <Save className="w-4 h-4" /> Simpan
            </button>
            <button
              type="button"
              disabled={sedangProses || !acaraDipilihId}
              onClick={() => handleSimpan(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs"
            >
              <ShieldCheck className="w-4 h-4" /> Selesai & Hantar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-5 space-y-5">
        {/* PANEL KAWALAN ACARA & KETINGGIAN PALANG */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4 print:hidden">
          <div className="grid lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-5">
              <label className="block text-[11px] font-black text-amber-300 uppercase mb-1">
                1. Pilih Acara Lompat Tinggi / Bergalah
              </label>
              <select
                value={acaraDipilihId}
                onChange={(e) => muatBorangAcara(e.target.value, pin)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm font-bold text-white"
              >
                {acaraList.length === 0 ? (
                  <option value="">Belum ada acara Lompat Tinggi — klik butang Cipta Pantas →</option>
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

            {/* Tambah Ketinggian Palang Pantas (+5cm / +4cm / +3cm / +2cm / +1cm) */}
            <div className="lg:col-span-7 space-y-1.5">
              <div className="text-[11px] font-black text-purple-300 uppercase">
                2. Naikkan Palang Pantas (WA TR 26.4) atau Tambah Ketinggian Khas
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[5, 4, 3, 2, 1].map((cm) => (
                  <button
                    key={cm}
                    type="button"
                    onClick={() => tambahKenaikanPalang(cm)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-black border transition ${
                      cm === 1
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-300 hover:bg-amber-500/25'
                        : 'bg-purple-600/20 border-purple-400/40 text-purple-200 hover:bg-purple-600/35'
                    }`}
                    title={cm === 1 ? 'Khusus cubaan pecah rekod / pemenang terakhir' : `Tambah ${cm}cm`}
                  >
                    +{cm}cm
                  </button>
                ))}

                <form onSubmit={tambahPalangManual} className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={inputPalangBaru}
                    onChange={(e) => setInputPalangBaru(e.target.value)}
                    placeholder="cth: 1.66"
                    className="w-24 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Palang
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Jika tiada acara Lompat Tinggi dalam kejohanan lagi: Butang Cipta Pantas */}
          {acaraList.length === 0 && (
            <div className="rounded-xl bg-purple-600/15 border border-purple-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-purple-100">
                <strong>Belum ada acara Lompat Tinggi dalam jadual kejohanan ini.</strong> Cipta
                acara Lompat Tinggi dalam 1 klik untuk mula menguji matriks palang:
              </div>
              <div className="flex flex-wrap gap-2">
                {['L18', 'P18', 'L15', 'P15'].map((kat) => (
                  <button
                    key={kat}
                    type="button"
                    disabled={sedangProses}
                    onClick={() => handleCiptaAcaraPantas(kat)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> + Lompat Tinggi ({kat})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Pratetap Ketinggian Permulaan MSSM / MSSN Sabah + Tambah Atlet */}
          {acaraAktif && (
            <>
              <div className="rounded-xl bg-purple-950/35 border border-purple-500/30 px-3.5 py-2.5 text-xs text-purple-100 flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{rujukanSpesifikasiTinggi(acaraAktif.nama_acara, acaraAktif.kategori)}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-400 font-bold">Pratetap Palang:</span>
                  {[
                    { label: 'U12 (0.95m)', arr: ['0.95', '1.00', '1.05', '1.10', '1.13'] },
                    { label: 'P15 (1.10m)', arr: ['1.10', '1.15', '1.20', '1.25', '1.28'] },
                    { label: 'L15/P18 (1.25m)', arr: ['1.25', '1.30', '1.35', '1.40', '1.44'] },
                    { label: 'L18 (1.45m)', arr: ['1.45', '1.50', '1.55', '1.60', '1.64'] },
                    { label: 'Bergalah (2.20m)', arr: ['2.20', '2.40', '2.60', '2.70', '2.80'] },
                  ].map((pr) => (
                    <button
                      key={pr.label}
                      type="button"
                      onClick={() => gunaPratetapPalang(pr.arr)}
                      className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 font-bold text-slate-300"
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>

                {/* Tambah Atlet Kategori */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={atletTambahId}
                    onChange={(e) => setAtletTambahId(e.target.value)}
                    className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs max-w-[210px]"
                  >
                    <option value="">
                      + Tambah Atlet {acaraAktif.kategori} ({atletBelumMasuk.length})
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
            </>
          )}
        </section>

        {/* AMARAN SERI EMAS — JUMP-OFF / KONGSI EMAS (WA TR 26.8.4) */}
        {adaJumpOffEmas && (
          <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-400 px-4 py-3.5 text-xs sm:text-sm font-bold text-amber-100 flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
            <span>
              <strong>PERHATIAN REFERI — SERI MUTLAK PINGAT EMAS (WA TR 26.8.4):</strong> Rekod
              ketinggian terbaik dan semua kiraan <em>countback</em> adalah sama. Referi boleh
              melaksanakan <strong>Jump-Off</strong> (1 percubaan setiap ketinggian) atau membenarkan{' '}
              <strong>Kongsi Pingat Emas</strong> jika atlet bersetuju.
            </span>
          </div>
        )}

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

        {/* JADUAL MATRIKS PALANG (O / X / -) */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden print:bg-white print:border-slate-900">
          {hasilLangsung.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              {acaraAktif
                ? 'Tiada atlet dalam borang ini lagi. Klik "Muat Semua" di atas untuk memuatkan atlet kategori ini.'
                : 'Pilih atau cipta satu acara Lompat Tinggi di bahagian atas untuk bermula.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950 text-slate-300 print:bg-slate-200 print:text-black border-b border-slate-800 uppercase text-[10px]">
                    <th className="py-3 px-2 text-center w-9">#</th>
                    <th className="py-3 px-2.5 min-w-[185px]">Atlet & Kontinjen</th>
                    {ketinggianList.map((hStr) => (
                      <th key={hStr} className="py-2.5 px-1.5 text-center min-w-[104px]">
                        <div className="inline-flex items-center gap-1 font-mono text-xs font-black text-purple-300 print:text-black">
                          <span>{hStr}m</span>
                          <button
                            type="button"
                            onClick={() => buangPalang(hStr)}
                            className="p-0.5 rounded hover:bg-red-500/30 text-slate-500 hover:text-red-300 print:hidden"
                            title={`Padam palang ${hStr}m`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="py-3 px-2 text-center bg-amber-500/10 text-amber-300 print:text-black min-w-[82px]">
                      Terbaik
                    </th>
                    <th className="py-3 px-2 text-center min-w-[68px]">
                      Countback
                      <div className="text-[9px] font-normal text-slate-400">(Akhir / Jml)</div>
                    </th>
                    <th className="py-3 px-2 text-center min-w-[56px]">Ked.</th>
                    <th className="py-3 px-2 text-center w-24 print:hidden">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 print:divide-slate-400">
                  {hasilLangsung.map((row, idx) => (
                    <tr
                      key={row.atlet_id}
                      className={`${
                        row.kedudukan === 1
                          ? 'bg-amber-500/10 print:bg-white'
                          : row.tersingkir
                            ? 'bg-red-950/15 print:bg-white'
                            : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-2 text-center font-mono font-black text-slate-400 print:text-black">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-2.5 align-top">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] font-black text-amber-300 print:border print:text-black">
                            {row.no_bib || '-'}
                          </span>
                          {row.tersingkir && (
                            <span className="px-1.5 py-0.5 rounded bg-red-600/80 text-white text-[9px] font-black">
                              OUT (3x X)
                            </span>
                          )}
                          {row.is_pecah_rekod && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black">
                              <Flame className="w-2.5 h-2.5" /> REKOD
                            </span>
                          )}
                        </div>
                        <div className="font-black text-white print:text-black text-xs sm:text-sm mt-0.5">
                          {row.nama_penuh}
                        </div>
                        <div className="text-[11px] text-slate-400 print:text-slate-700">
                          [{row.kod_kontinjen}] {row.nama_kontinjen}
                        </div>
                        {row.nota_countback && (
                          <div
                            className={`text-[10px] font-bold mt-0.5 ${
                              row.perlu_jump_off
                                ? 'text-amber-300 print:text-black'
                                : 'text-purple-300 print:text-black'
                            }`}
                          >
                            ↳ {row.nota_countback}
                          </div>
                        )}
                      </td>

                      {/* Petak Ketinggian Palang (Tap O / X / - / Backspace) */}
                      {ketinggianList.map((hStr) => {
                        const val = row.matriks[hStr] || '';
                        const dikunci = row.status_manual === 'DNS' || row.status_manual === 'DQ';
                        const penuh = val.includes('O') || val.length >= 3;

                        return (
                          <td key={hStr} className="py-2 px-1.5 align-top text-center">
                            {dikunci ? (
                              <span className="text-[10px] font-mono text-slate-500">
                                {row.status_manual}
                              </span>
                            ) : (
                              <div className="space-y-1">
                                <div
                                  className={`min-h-[30px] flex items-center justify-center rounded-lg border font-mono font-black text-sm tracking-[0.18em] px-1 print:border-slate-400 print:bg-white print:text-black ${
                                    val.includes('O')
                                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                                      : val.includes('XXX')
                                        ? 'bg-red-600/25 border-red-500 text-red-300'
                                        : val
                                          ? 'bg-slate-950 border-slate-600 text-amber-200'
                                          : 'bg-slate-950/60 border-slate-800 text-slate-600'
                                  }`}
                                >
                                  {val || '·'}
                                </div>

                                {/* Butang Tap Pantas Hakim */}
                                <div className="flex items-center justify-center gap-0.5 print:hidden">
                                  <button
                                    type="button"
                                    disabled={penuh}
                                    onClick={() => tekanSimbol(row.atlet_id, hStr, 'O')}
                                    className="px-1.5 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-30 text-emerald-300 font-black text-[10px]"
                                    title="Lepas (Cleared)"
                                  >
                                    O
                                  </button>
                                  <button
                                    type="button"
                                    disabled={penuh}
                                    onClick={() => tekanSimbol(row.atlet_id, hStr, 'X')}
                                    className="px-1.5 py-0.5 rounded bg-red-600/30 hover:bg-red-500 hover:text-white disabled:opacity-30 text-red-300 font-black text-[10px]"
                                    title="Gagal (Failed)"
                                  >
                                    X
                                  </button>
                                  <button
                                    type="button"
                                    disabled={penuh}
                                    onClick={() => tekanSimbol(row.atlet_id, hStr, '-')}
                                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-30 text-slate-300 font-black text-[10px]"
                                    title="Langkau (Pass)"
                                  >
                                    -
                                  </button>
                                  {val.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => tekanSimbol(row.atlet_id, hStr, 'BACK')}
                                      className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                                      title="Padam simbol terakhir"
                                    >
                                      <Delete className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* Ketinggian Terbaik */}
                      <td className="py-3 px-2 text-center bg-amber-500/5 print:bg-white">
                        <div className="font-mono font-black text-sm sm:text-base text-amber-300 print:text-black">
                          {row.terbaik !== null
                            ? `${row.terbaik.toFixed(2)}m`
                            : row.status_akhir !== 'OK'
                              ? row.status_akhir
                              : '-'}
                        </div>
                      </td>

                      {/* Ringkasan Countback (Gagal di Terbaik / Jumlah Gagal Hingga Terbaik) */}
                      <td className="py-3 px-2 text-center font-mono text-xs text-slate-300 print:text-black">
                        {row.terbaik !== null ? (
                          <span>
                            <strong>{row.gagal_pada_terbaik}X</strong> /{' '}
                            {row.jumlah_gagal_hingga_terbaik}X
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>

                      {/* Kedudukan */}
                      <td className="py-3 px-2 text-center">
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

                      {/* Status Manual & Padam */}
                      <td className="py-3 px-2 text-center print:hidden">
                        <div className="flex items-center justify-center gap-1">
                          <select
                            value={row.status_manual}
                            onChange={(e) =>
                              kemaskiniStatusManual(
                                row.atlet_id,
                                e.target.value as InputBarisTinggi['status_manual']
                              )
                            }
                            className="px-1.5 py-1 rounded bg-slate-950 border border-slate-700 text-[10px] font-bold"
                          >
                            <option value="OK">OK</option>
                            <option value="DNS">DNS</option>
                            <option value="DNF">DNF</option>
                            <option value="DQ">DQ</option>
                            <option value="NM">NM</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleBuangAtlet(row.atlet_id, row.nama_penuh)}
                            className="p-1 rounded bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300"
                            title="Buang daripada borang"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* RUANG TANDATANGAN CETAKAN KAD SKOR RASMI A4 */}
          <div className="hidden print:grid grid-cols-3 gap-8 p-6 border-t-2 border-slate-900 text-xs mt-4">
            <div className="space-y-10">
              <div className="font-bold">Ketua Hakim Lompat Tinggi:</div>
              <div className="border-t border-slate-900 pt-1">Nama, Tandatangan & Masa</div>
            </div>
            <div className="space-y-10">
              <div className="font-bold">Referi Acara Padang:</div>
              <div className="border-t border-slate-900 pt-1">Nama, Tandatangan & Masa</div>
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
              <Trophy className="w-4 h-4" /> Ringkasan Podium Semasa (Auto-Countback WA TR 26.8)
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
            <strong className="text-emerald-300 print:text-black">O</strong> = Berjaya Melepasi
            Palang (Cleared)
          </span>
          <span>
            <strong className="text-red-300 print:text-black">X</strong> = Gagal (Failed)
          </span>
          <span>
            <strong className="text-slate-200 print:text-black">-</strong> = Langkau Ketinggian
            (Pass)
          </span>
          <span>
            <strong className="text-red-400 print:text-black">OUT (3x X)</strong> = 3 Kegagalan
            Berturut-turut (WA TR 26.2)
          </span>
          <span>
            <strong className="text-amber-300 print:text-black">NM</strong> = Tiada Ketinggian Sah
            (No Mark)
          </span>
        </footer>
      </main>
    </div>
  );
}

export default function HakimLompatTinggiPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan Matriks Palang Lompat Tinggi (WA TR 26.8)...
        </div>
      }
    >
      <HakimLompatTinggiContent />
    </Suspense>
  );
}