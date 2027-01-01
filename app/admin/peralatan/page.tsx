'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Package,
  ArrowUpRight,
  ArrowDownLeft,
  ClipboardList,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Download,
  Printer,
  Trash2,
  Lock,
  Home,
  Sparkles,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

interface AsetRow {
  id: string;
  kod_aset: string;
  nama_peralatan: string;
  kategori_alat: string;
  spesifikasi: string | null;
  pemilik_sumber: string;
  kuantiti_jumlah: number;
  kuantiti_keluar: number;
  kuantiti_rosak: number;
  status_semakan_teknikal: 'lulus' | 'perlu_semak' | 'rosak';
  catatan: string | null;
}

interface PinjamanRow {
  id: string;
  aset_id: string;
  kod_aset: string;
  nama_peralatan: string;
  spesifikasi: string | null;
  pemilik_sumber: string;
  nama_peminjam: string;
  stesen_lokasi: string;
  kuantiti_ambil: number;
  kuantiti_pulang: number;
  kuantiti_hilang_rosak: number;
  status_pinjaman: 'keluar' | 'dipulangkan_lengkap' | 'dipulangkan_defisit';
  masa_keluar: string;
  masa_pulang: string | null;
  catatan_pulangan: string | null;
}

interface KeperluanStesen {
  stesen: string;
  acaraBerkaitan: string[];
  peralatanWajib: string[];
}

const KATEGORI_ALAT = [
  'Balapan',
  'Lompatan',
  'Balingan',
  'Teknikal & Masa',
  'Keselamatan & Am',
  'Umum',
];

function formatMasaRingkas(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function escapeCsv(val: string | number | null | undefined) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function AdminPeralatanPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [asetList, setAsetList] = useState<AsetRow[]>([]);
  const [pinjamanList, setPinjamanList] = useState<PinjamanRow[]>([]);
  const [keperluanStesen, setKeperluanStesen] = useState<KeperluanStesen[]>([]);
  const [statistik, setStatistik] = useState({
    jumlahJenisAset: 0,
    jumlahUnit: 0,
    unitKeluar: 0,
    unitRosak: 0,
    unitTersedia: 0,
    pinjamanBelumPulang: 0,
    pinjamanDefisit: 0,
  });

  const [tab, setTab] = useState<'inventori' | 'pinjaman' | 'keperluan' | 'tambah'>('inventori');
  const [tapisKat, setTapisKat] = useState('semua');
  const [tapisPemilik, setTapisPemilik] = useState('semua');

  // Borang Tambah Aset Baharu
  const [kodAset, setKodAset] = useState('');
  const [namaPeralatan, setNamaPeralatan] = useState('');
  const [kategoriAlat, setKategoriAlat] = useState('Balapan');
  const [spesifikasi, setSpesifikasi] = useState('');
  const [pemilikSumber, setPemilikSumber] = useState('Stor PPD Pitas');
  const [kuantitiJumlah, setKuantitiJumlah] = useState(1);
  const [statusSemakanTeknikal, setStatusSemakanTeknikal] =
    useState<'lulus' | 'perlu_semak' | 'rosak'>('lulus');
  const [catatanAset, setCatatanAset] = useState('');

  // Borang Keluar Alat (Check-Out)
  const [asetKeluarId, setAsetKeluarId] = useState('');
  const [namaPeminjam, setNamaPeminjam] = useState('');
  const [stesenLokasi, setStesenLokasi] = useState('');
  const [kuantitiAmbil, setKuantitiAmbil] = useState(1);

  // Panel Pulang Alat (Check-In)
  const [pulangId, setPulangId] = useState<string | null>(null);
  const [qtyPulangBaik, setQtyPulangBaik] = useState(1);
  const [qtyRosakHilang, setQtyRosakHilang] = useState(0);
  const [catatanPulangan, setCatatanPulangan] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/peralatan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setAsetList(json.asetList || []);
      setPinjamanList(json.pinjamanList || []);
      setKeperluanStesen(json.keperluanStesen || []);
      setStatistik(json.statistik);
      return true;
    },
    [kodUrl]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalatLogin('');
    const ok = await muatData(pin);
    if (ok) {
      setSudahLogin(true);
    } else {
      setRalatLogin('PIN Urus Setia tidak sah atau kod kejohanan salah.');
    }
  };

  const handleMuatDemo = async () => {
    setSedangProses(true);
    const res = await fetch('/api/admin/peralatan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'muat_contoh_demo' }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatData(pin);
    }
  };

  const handleTambahAset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/peralatan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tambah_aset',
        kodAset,
        namaPeralatan,
        kategoriAlat,
        spesifikasi,
        pemilikSumber,
        kuantitiJumlah,
        statusSemakanTeknikal,
        catatan: catatanAset,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setKodAset('');
      setNamaPeralatan('');
      setSpesifikasi('');
      setKuantitiJumlah(1);
      setCatatanAset('');
      await muatData(pin);
      setTab('inventori');
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const handleTukarSemakan = async (
    a: AsetRow,
    statusBaharu: 'lulus' | 'perlu_semak' | 'rosak'
  ) => {
    await fetch('/api/admin/peralatan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'kemaskini_semakan',
        asetId: a.id,
        statusSemakanTeknikal: statusBaharu,
        catatan: a.catatan || '',
      }),
    });
    await muatData(pin);
  };

  const handleKeluarAlat = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/peralatan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'keluar_alat',
        asetId: asetKeluarId,
        namaPeminjam,
        stesenLokasi,
        kuantitiAmbil,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setAsetKeluarId('');
      setKuantitiAmbil(1);
      await muatData(pin);
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const bukaPanelPulang = (p: PinjamanRow) => {
    setPulangId(p.id);
    setQtyPulangBaik(p.kuantiti_ambil);
    setQtyRosakHilang(0);
    setCatatanPulangan('');
  };

  const handleSahkanPulang = async (pinjamanId: string) => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/peralatan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'pulang_alat',
        pinjamanId,
        kuantitiPulang: qtyPulangBaik,
        kuantitiHilangRosak: qtyRosakHilang,
        catatanPulangan,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setPulangId(null);
      await muatData(pin);
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const handlePadamAset = async (asetId: string) => {
    if (!confirm('Padam aset ini beserta sejarah pinjamannya?')) return;
    await fetch('/api/admin/peralatan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_aset', asetId }),
    });
    await muatData(pin);
  };

  const handleEksportCsv = () => {
    const header = [
      'Kod Aset',
      'Nama Peralatan',
      'Kategori',
      'Spesifikasi',
      'Pemilik / Sumber Pinjaman',
      'Jumlah Stok',
      'Tersedia di Stor',
      'Sedang Keluar',
      'Rosak / Hilang',
      'Semakan Teknikal',
      'Catatan',
    ];
    const rows = asetList.map((a) => {
      const tersedia = Math.max(0, a.kuantiti_jumlah - a.kuantiti_keluar - a.kuantiti_rosak);
      return [
        a.kod_aset,
        a.nama_peralatan,
        a.kategori_alat,
        a.spesifikasi || '',
        a.pemilik_sumber,
        a.kuantiti_jumlah,
        tersedia,
        a.kuantiti_keluar,
        a.kuantiti_rosak,
        a.status_semakan_teknikal.toUpperCase(),
        a.catatan || '',
      ];
    });
    const csv =
      '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Inventori_Peralatan_${kodUrl}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const senaraiPemilik = useMemo(
    () => Array.from(new Set(asetList.map((a) => a.pemilik_sumber))).sort(),
    [asetList]
  );

  const asetDitapis = useMemo(() => {
    return asetList.filter((a) => {
      if (tapisKat !== 'semua' && a.kategori_alat !== tapisKat) return false;
      if (tapisPemilik !== 'semua' && a.pemilik_sumber !== tapisPemilik) return false;
      return true;
    });
  }, [asetList, tapisKat, tapisPemilik]);

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
              <Package className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Stor & Keluar-Masuk Peralatan</h1>
            <p className="text-xs text-slate-400 mt-1">
              Log masuk AJK Peralatan / Urus Setia (PIN Demo:{' '}
              <span className="text-amber-300 font-mono">123456</span>)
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
              <label className="block text-xs font-bold text-slate-300 mb-1">PIN Urus Setia</label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="123456"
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
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Stor Peralatan
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:text-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4 print:bg-white print:border-slate-900">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <Package className="w-4 h-4" /> Rekod Simpanan, Semakan Teknikal & Keluar-Masuk Alatan
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white print:text-black">
              {namaKejohanan}
            </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleEksportCsv}
              disabled={asetList.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black"
            >
              <Download className="w-4 h-4" /> Eksport CSV Stor
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak A4
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-5 space-y-5">
        {/* Amaran Alatan Belum Pulang / Defisit */}
        {(statistik.pinjamanBelumPulang > 0 || statistik.unitRosak > 0) && (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/60 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-amber-200">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                {statistik.pinjamanBelumPulang > 0 &&
                  `${statistik.pinjamanBelumPulang} rekod pengeluaran (${statistik.unitKeluar} unit) masih di padang dan belum dipulangkan. `}
                {statistik.unitRosak > 0 &&
                  `Terdapat ${statistik.unitRosak} unit defisit (rosak/hilang) direkodkan.`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab('pinjaman')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shrink-0"
            >
              Semak Pemulangan
            </button>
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
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notis.teks}
          </div>
        )}

        {/* Kad Statistik Stor */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-slate-400 print:text-black uppercase">
              Jumlah Inventori
            </div>
            <div className="text-3xl font-black text-white print:text-black mt-1">
              {statistik.jumlahUnit}{' '}
              <span className="text-xs font-semibold text-slate-400">
                ({statistik.jumlahJenisAset} jenis)
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-emerald-300 print:text-black uppercase">
              Tersedia di Stor
            </div>
            <div className="text-3xl font-black text-emerald-400 print:text-black mt-1">
              {statistik.unitTersedia}
            </div>
          </div>
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-amber-300 print:text-black uppercase">
              Sedang di Padang (Keluar)
            </div>
            <div className="text-3xl font-black text-amber-400 print:text-black mt-1">
              {statistik.unitKeluar}
            </div>
          </div>
          <div className="rounded-2xl bg-red-500/15 border border-red-500/40 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-red-300 print:text-black uppercase">
              Rosak / Hilang (Defisit)
            </div>
            <div className="text-3xl font-black text-red-400 print:text-black mt-1">
              {statistik.unitRosak}
            </div>
          </div>
        </section>

        {/* Navigasi Tab */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('inventori')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'inventori'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Package className="w-4 h-4" /> Inventori & Semakan ({asetList.length})
            </button>
            <button
              onClick={() => setTab('pinjaman')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'pinjaman'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" /> Keluar-Masuk ({statistik.pinjamanBelumPulang} Aktif)
            </button>
            <button
              onClick={() => setTab('keperluan')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'keperluan'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="w-4 h-4" /> Semak Stesen Auto
            </button>
            <button
              onClick={() => setTab('tambah')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'tambah'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <PlusCircle className="w-4 h-4" /> Tambah Aset
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMuatDemo}
              disabled={sedangProses}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 border border-purple-400/40 text-purple-300 hover:bg-purple-600/30 text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Muat 12 Alatan MSSM
            </button>
            <button
              type="button"
              onClick={() => muatData(pin)}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600"
              title="Muat semula"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB 1: INVENTORI, SUMBER PINJAMAN & SEMAKAN TEKNIKAL */}
        {tab === 'inventori' && (
          <section className="space-y-4">
            <div className="flex flex-wrap gap-2 print:hidden">
              <select
                value={tapisKat}
                onChange={(e) => setTapisKat(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold"
              >
                <option value="semua">Semua Kategori Alatan</option>
                {KATEGORI_ALAT.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <select
                value={tapisPemilik}
                onChange={(e) => setTapisPemilik(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold"
              >
                <option value="semua">Semua Pemilik / Sumber Pinjaman</option>
                {senaraiPemilik.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {asetDitapis.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
                Belum ada peralatan direkodkan. Klik{' '}
                <strong className="text-purple-300">Muat 12 Alatan MSSM</strong> atau tambah aset
                baharu di tab <strong className="text-emerald-300">Tambah Aset</strong>.
              </div>
            ) : (
              <div className="space-y-2.5">
                {asetDitapis.map((a) => {
                  const bakiStor = Math.max(
                    0,
                    a.kuantiti_jumlah - a.kuantiti_keluar - a.kuantiti_rosak
                  );
                  return (
                    <div
                      key={a.id}
                      className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4 print:bg-white print:border-slate-400"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[10px] font-black text-amber-300 print:text-black print:border">
                            {a.kod_aset}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-600/25 text-blue-300 print:text-black text-[10px] font-black uppercase">
                            {a.kategori_alat}
                          </span>
                          <span className="text-[11px] font-bold text-slate-300 print:text-slate-700">
                            Pemilik: {a.pemilik_sumber}
                          </span>
                        </div>
                        <div className="text-sm sm:text-base font-black text-white print:text-black">
                          {a.nama_peralatan}
                        </div>
                        {a.spesifikasi && (
                          <div className="text-xs text-slate-400 print:text-slate-700">
                            {a.spesifikasi}
                          </div>
                        )}
                      </div>

                      {/* Paparan Kuantiti */}
                      <div className="flex items-center gap-2 text-center shrink-0">
                        <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 min-w-[60px]">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Stor</div>
                          <div className="text-base font-black text-emerald-400 print:text-black">
                            {bakiStor}/{a.kuantiti_jumlah}
                          </div>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 min-w-[58px]">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Keluar</div>
                          <div className="text-base font-black text-amber-400 print:text-black">
                            {a.kuantiti_keluar}
                          </div>
                        </div>
                        {a.kuantiti_rosak > 0 && (
                          <div className="px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/40 min-w-[58px]">
                            <div className="text-[9px] font-bold text-red-300 uppercase">Rosak</div>
                            <div className="text-base font-black text-red-400 print:text-black">
                              {a.kuantiti_rosak}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Tindakan Semakan Teknikal & Keluar Pantas */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                        <select
                          value={a.status_semakan_teknikal}
                          onChange={(e) =>
                            handleTukarSemakan(
                              a,
                              e.target.value as 'lulus' | 'perlu_semak' | 'rosak'
                            )
                          }
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border ${
                            a.status_semakan_teknikal === 'lulus'
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                              : a.status_semakan_teknikal === 'perlu_semak'
                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                : 'bg-red-500/15 border-red-500/50 text-red-300'
                          }`}
                        >
                          <option value="lulus">✓ Lulus Semakan</option>
                          <option value="perlu_semak">⚠ Perlu Semak/Timbang</option>
                          <option value="rosak">✕ Rosak</option>
                        </select>

                        <button
                          type="button"
                          disabled={bakiStor === 0}
                          onClick={() => {
                            setAsetKeluarId(a.id);
                            setKuantitiAmbil(1);
                            setTab('pinjaman');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-black"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" /> Keluar
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePadamAset(a.id)}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: REKOD KELUAR-MASUK PADANG (CHECK-OUT / CHECK-IN) */}
        {tab === 'pinjaman' && (
          <div className="grid lg:grid-cols-5 gap-6">
            {/* Borang Keluar Alat ke Padang */}
            <form
              onSubmit={handleKeluarAlat}
              className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3.5 h-fit print:hidden"
            >
              <div className="flex items-center gap-2 text-blue-400 font-black text-sm">
                <ArrowUpRight className="w-4 h-4" /> Rekod Pengeluaran Alat (Check-Out)
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Pilih Peralatan (Baki Stor)
                </label>
                <select
                  value={asetKeluarId}
                  onChange={(e) => setAsetKeluarId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  required
                >
                  <option value="">-- Pilih Peralatan --</option>
                  {asetList.map((a) => {
                    const baki = Math.max(
                      0,
                      a.kuantiti_jumlah - a.kuantiti_keluar - a.kuantiti_rosak
                    );
                    return (
                      <option key={a.id} value={a.id} disabled={baki === 0}>
                        [{a.kod_aset}] {a.nama_peralatan} — Baki: {baki} unit
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Hakim / AJK Pengambil
                </label>
                <input
                  type="text"
                  value={namaPeminjam}
                  onChange={(e) => setNamaPeminjam(e.target.value)}
                  placeholder="cth: Cikgu Ronalluis / Encik Hafizuddin"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Stesen / Lokasi Padang
                  </label>
                  <input
                    type="text"
                    value={stesenLokasi}
                    onChange={(e) => setStesenLokasi(e.target.value)}
                    placeholder="cth: Bulatan Peluru / Garisan Penamat"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Kuantiti</label>
                  <input
                    type="number"
                    min={1}
                    value={kuantitiAmbil}
                    onChange={(e) => setKuantitiAmbil(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-center"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={sedangProses}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs inline-flex items-center justify-center gap-1.5"
              >
                <ArrowUpRight className="w-4 h-4" /> Sahkan Pengeluaran ke Padang
              </button>
            </form>

            {/* Senarai Log Keluar-Masuk & Pengesahan Pulangan */}
            <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <h2 className="text-base font-black text-white">
                Log Keluar-Masuk Peralatan ({pinjamanList.length})
              </h2>

              {pinjamanList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Belum ada rekod pengeluaran peralatan ke padang.
                </p>
              ) : (
                <div className="space-y-3">
                  {pinjamanList.map((p) => {
                    const sedangPulang = pulangId === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`rounded-xl border p-4 space-y-3 ${
                          p.status_pinjaman === 'keluar'
                            ? 'bg-amber-500/10 border-amber-400/50'
                            : p.status_pinjaman === 'dipulangkan_defisit'
                              ? 'bg-red-500/10 border-red-500/40'
                              : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                  p.status_pinjaman === 'keluar'
                                    ? 'bg-amber-400 text-slate-950'
                                    : p.status_pinjaman === 'dipulangkan_defisit'
                                      ? 'bg-red-600 text-white'
                                      : 'bg-emerald-500/20 text-emerald-300'
                                }`}
                              >
                                {p.status_pinjaman === 'keluar'
                                  ? 'DI PADANG (BELUM PULANG)'
                                  : p.status_pinjaman === 'dipulangkan_defisit'
                                    ? `PULANG DEFISIT (${p.kuantiti_hilang_rosak} ROSAK/HILANG)`
                                    : 'DIPULANGKAN LENGKAP ✓'}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400">
                                [{p.kod_aset}] {p.kuantiti_ambil} unit
                              </span>
                            </div>
                            <div className="text-sm font-black text-white">{p.nama_peralatan}</div>
                            <div className="text-xs text-slate-300">
                              Diambil oleh: <strong>{p.nama_peminjam}</strong> • Stesen:{' '}
                              <strong className="text-amber-300">{p.stesen_lokasi}</strong>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Keluar: {formatMasaRingkas(p.masa_keluar)}
                              {p.masa_pulang ? ` • Pulang: ${formatMasaRingkas(p.masa_pulang)}` : ''}
                              {' • '}Pemilik: {p.pemilik_sumber}
                            </div>
                            {p.catatan_pulangan && (
                              <div className="text-xs text-red-200 italic pt-1">
                                Catatan Pulangan: {p.catatan_pulangan}
                              </div>
                            )}
                          </div>

                          {p.status_pinjaman === 'keluar' && !sedangPulang && (
                            <button
                              type="button"
                              onClick={() => bukaPanelPulang(p)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0"
                            >
                              <ArrowDownLeft className="w-4 h-4" /> Terima Pulangan
                            </button>
                          )}
                        </div>

                        {/* Panel Semakan Pulangan (Check-In) */}
                        {sedangPulang && (
                          <div className="rounded-xl bg-slate-950 border border-emerald-500/50 p-3.5 space-y-3">
                            <div className="text-xs font-black text-emerald-300 uppercase">
                              Semakan Pemulangan ke Stor (Diambil: {p.kuantiti_ambil} unit)
                            </div>
                            <div className="grid sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                                  Pulang Baik
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={p.kuantiti_ambil}
                                  value={qtyPulangBaik}
                                  onChange={(e) => {
                                    const baik = Math.max(
                                      0,
                                      Math.min(p.kuantiti_ambil, Number(e.target.value))
                                    );
                                    setQtyPulangBaik(baik);
                                    setQtyRosakHilang(p.kuantiti_ambil - baik);
                                  }}
                                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-emerald-300"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-red-300 mb-1">
                                  Rosak / Hilang
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={p.kuantiti_ambil}
                                  value={qtyRosakHilang}
                                  onChange={(e) => {
                                    const rosak = Math.max(
                                      0,
                                      Math.min(p.kuantiti_ambil, Number(e.target.value))
                                    );
                                    setQtyRosakHilang(rosak);
                                    setQtyPulangBaik(p.kuantiti_ambil - rosak);
                                  }}
                                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-red-300"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                                  Catatan Kondisi
                                </label>
                                <input
                                  type="text"
                                  value={catatanPulangan}
                                  onChange={(e) => setCatatanPulangan(e.target.value)}
                                  placeholder="cth: Lengkap / 1 pita koyak"
                                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setPulangId(null)}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                disabled={sedangProses}
                                onClick={() => handleSahkanPulang(p.id)}
                                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                              >
                                Sahkan Pemulangan
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SENARAI SEMAK KEPERLUAN STESEN AUTOMATIK */}
        {tab === 'keperluan' && (
          <section className="grid md:grid-cols-2 gap-4">
            {keperluanStesen.map((k) => (
              <div
                key={k.stesen}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 print:bg-white print:border-slate-400"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 text-purple-400 print:text-black text-xs font-black uppercase">
                    <ShieldCheck className="w-4 h-4" /> Keperluan Wajib Stesen
                  </div>
                  <h2 className="text-base font-black text-white print:text-black mt-0.5">
                    {k.stesen}
                  </h2>
                  <div className="text-[11px] text-slate-400 print:text-slate-700">
                    Acara berkaitan: {k.acaraBerkaitan.join(', ')}
                  </div>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200 print:text-black pt-2 border-t border-slate-800">
                  {k.peralatanWajib.map((alat) => (
                    <li key={alat} className="flex items-start gap-2">
                      <Wrench className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{alat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {/* TAB 4: TAMBAH ASET PERALATAN BAHARU */}
        {tab === 'tambah' && (
          <form
            onSubmit={handleTambahAset}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 print:hidden"
          >
            <h2 className="text-base font-black text-emerald-400">
              + Daftar Aset Peralatan ke Stor Kejohanan
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Peralatan
                </label>
                <input
                  type="text"
                  value={namaPeralatan}
                  onChange={(e) => setNamaPeralatan(e.target.value)}
                  placeholder="cth: Peluru 4.00kg / Pita Ukur 50m / Bendera Hakim"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Kod Aset (Kosong = Auto)
                  </label>
                  <input
                    type="text"
                    value={kodAset}
                    onChange={(e) => setKodAset(e.target.value)}
                    placeholder="cth: BLG-005"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Kategori</label>
                  <select
                    value={kategoriAlat}
                    onChange={(e) => setKategoriAlat(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
                  >
                    {KATEGORI_ALAT.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Pemilik Asal / Sumber Pinjaman
                </label>
                <input
                  type="text"
                  value={pemilikSumber}
                  onChange={(e) => setPemilikSumber(e.target.value)}
                  placeholder="cth: Stor PPD Pitas / Pinjaman SMK Pinggan-Pinggan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Jumlah Kuantiti
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={kuantitiJumlah}
                    onChange={(e) => setKuantitiJumlah(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Semakan Teknikal
                  </label>
                  <select
                    value={statusSemakanTeknikal}
                    onChange={(e) =>
                      setStatusSemakanTeknikal(e.target.value as 'lulus' | 'perlu_semak' | 'rosak')
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
                  >
                    <option value="lulus">Lulus Semakan / Timbangan</option>
                    <option value="perlu_semak">Perlu Semak Sebelum Acara</option>
                    <option value="rosak">Rosak / Tidak Boleh Guna</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Spesifikasi / Berat / Ukuran
                </label>
                <input
                  type="text"
                  value={spesifikasi}
                  onChange={(e) => setSpesifikasi(e.target.value)}
                  placeholder="cth: Berat 4.00kg piawai MSSM / Bateri baharu"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Catatan Tambahan (Pilihan)
                </label>
                <input
                  type="text"
                  value={catatanAset}
                  onChange={(e) => setCatatanAset(e.target.value)}
                  placeholder="cth: Pulangkan terus ke stor sukan SMK Pitas selepas majlis"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sedangProses}
              className="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
            >
              Simpan Aset ke Stor
            </button>
          </form>
        )}
      </main>
    </div>
  );
}