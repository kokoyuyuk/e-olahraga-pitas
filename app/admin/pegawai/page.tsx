'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  UserCheck,
  UserPlus,
  Upload,
  Download,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Printer,
  QrCode,
  Award,
  Home,
  Sparkles,
  RefreshCw,
  X,
  UserCog,
  KeyRound,
  Copy,
} from 'lucide-react';

interface PegawaiRow {
  id: string;
  nama_penuh: string;
  no_kp: string | null;
  sekolah_organisasi: string;
  no_telefon: string | null;
  hari_bertugas: string;
  sesi: string;
  jawatankuasa_stesen: string;
  peranan: 'Ketua' | 'Penolong Ketua' | 'Ahli';
  hadir_checkin: boolean;
  masa_checkin: string | null;
  diganti_oleh: string | null;
  jam_bertugas: string | number;
  catatan: string | null;
}

interface RingkasanStesen {
  stesen: string;
  jumlah: number;
  hadir: number;
  diganti: number;
}

const SENARAI_STESEN_LALAI = [
  'Urus Setia, Statistik & e-Sijil',
  'Hakim Penamat & Penjaga Masa',
  'Pelepas & Penolong Pelepas',
  'Bilik Panggilan (Call Room)',
  'Hakim Lompat Jauh & Lompat Tinggi',
  'Hakim Lontar Peluru, Cakera & Rejam Lembing',
  'Pengadil Lorong & Pertukaran Baton',
  'Hadiah, Podium & Protokol',
  'Peralatan, Logistik & Keselamatan',
  'Pertolongan Cemas & Kebajikan',
  'Siaraya, Juruacara & TV Screen',
];

function formatMasa(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleTimeString('ms-MY', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatTarikhPendek(iso: string) {
  if (!iso) return '';
  return new Date(`${iso}T00:00:00+08:00`).toLocaleDateString('ms-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function escapeCsv(val: string | number | null | undefined) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function AdminPegawaiPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [pinHarianHariIni, setPinHarianHariIni] = useState('----');
  const [tarikhPinHarian, setTarikhPinHarian] = useState('');
  const [pegawaiList, setPegawaiList] = useState<PegawaiRow[]>([]);
  const [ringkasanStesen, setRingkasanStesen] = useState<RingkasanStesen[]>([]);
  const [statistik, setStatistik] = useState({
    jumlahPegawai: 0,
    jumlahHadir: 0,
    belumHadir: 0,
    jumlahDiganti: 0,
  });

  const [tab, setTab] = useState<'matriks' | 'tambah' | 'import'>('matriks');
  const [tapisStesen, setTapisStesen] = useState('semua');
  const [tapisStatus, setTapisStatus] = useState<'semua' | 'hadir' | 'belum'>('semua');
  const [paparQrKaunter, setPaparQrKaunter] = useState(false);
  const [origin, setOrigin] = useState('');

  // Borang Tambah Seorang Pegawai
  const [namaPenuh, setNamaPenuh] = useState('');
  const [noKp, setNoKp] = useState('');
  const [sekolahOrganisasi, setSekolahOrganisasi] = useState('');
  const [noTelefon, setNoTelefon] = useState('');
  const [hariBertugas, setHariBertugas] = useState('Hari 1 - Hari 3');
  const [sesi, setSesi] = useState('Sepanjang Hari');
  const [jawatankuasaStesen, setJawatankuasaStesen] = useState(SENARAI_STESEN_LALAI[0]);
  const [peranan, setPeranan] = useState<'Ketua' | 'Penolong Ketua' | 'Ahli'>('Ahli');
  const [jamBertugas, setJamBertugas] = useState(8);
  const [catatan, setCatatan] = useState('');

  // Borang Import Pukal
  const [teksPukal, setTeksPukal] = useState('');
  const [hariLalai, setHariLalai] = useState('Hari 1 - Hari 3');
  const [sesiLalai, setSesiLalai] = useState('Sepanjang Hari');
  const [jamLalai, setJamLalai] = useState(8);

  // Modal Pengganti (Relief)
  const [editGantiId, setEditGantiId] = useState<string | null>(null);
  const [namaPengganti, setNamaPengganti] = useState('');
  const [catatanGanti, setCatatanGanti] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/pegawai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setPinHarianHariIni(json.kejohanan.pin_harian_hari_ini || '----');
      setTarikhPinHarian(json.kejohanan.tarikh_pin_harian || '');
      setPegawaiList(json.pegawaiList || []);
      setRingkasanStesen(json.ringkasanStesen || []);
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

  const salinPinHarian = async () => {
    try {
      await navigator.clipboard.writeText(pinHarianHariIni);
      setNotis({
        ok: true,
        teks: `PIN Harian (${pinHarianHariIni}) berjaya disalin! PIN ini akan bertukar automatik pada jam 12:00 tengah malam.`,
      });
    } catch {
      // Abaikan jika clipboard tidak dibenarkan
    }
  };

  const handleTambahPegawai = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/pegawai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tambah_pegawai',
        namaPenuh,
        noKp,
        sekolahOrganisasi,
        noTelefon,
        hariBertugas,
        sesi,
        jawatankuasaStesen,
        peranan,
        jamBertugas,
        catatan,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setNamaPenuh('');
      setNoKp('');
      setNoTelefon('');
      setCatatan('');
      await muatData(pin);
      setTab('matriks');
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const handleImportPukal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/pegawai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'import_pukal',
        teksPukal,
        hariLalai,
        sesiLalai,
        jamLalai,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setTeksPukal('');
      await muatData(pin);
      setTab('matriks');
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const handleMuatDemo = async () => {
    setSedangProses(true);
    const res = await fetch('/api/admin/pegawai', {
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

  const handleToggleCheckin = async (p: PegawaiRow) => {
    await fetch('/api/admin/pegawai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'toggle_checkin',
        pegawaiId: p.id,
        hadir: !p.hadir_checkin,
      }),
    });
    await muatData(pin);
  };

  const handleSimpanGanti = async (pegawaiId: string) => {
    setSedangProses(true);
    const res = await fetch('/api/admin/pegawai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'rekod_ganti',
        pegawaiId,
        digantiOleh: namaPengganti,
        catatan: catatanGanti,
        tandaHadir: true,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setEditGantiId(null);
      await muatData(pin);
    }
  };

  const handlePadam = async (pegawaiId: string) => {
    if (!confirm('Padam rekod pegawai ini daripada jadual bertugas?')) return;
    await fetch('/api/admin/pegawai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_pegawai', pegawaiId }),
    });
    await muatData(pin);
  };

  const handleEksportSplkpm = () => {
    const header = [
      'Bil',
      'Nama Penuh Pegawai',
      'No. Kad Pengenalan',
      'Sekolah / Organisasi',
      'No. Telefon',
      'Jawatankuasa / Stesen',
      'Peranan',
      'Hari Bertugas',
      'Sesi',
      'Jam Bertugas (SPLKPM)',
      'Status Kehadiran',
      'Masa Lapor Diri',
      'Pegawai Pengganti (Relief)',
      'Catatan',
    ];

    const rows = pegawaiList.map((p, idx) => [
      idx + 1,
      p.nama_penuh,
      p.no_kp ? `'${p.no_kp}` : '',
      p.sekolah_organisasi,
      p.no_telefon || '',
      p.jawatankuasa_stesen,
      p.peranan,
      p.hari_bertugas,
      p.sesi,
      p.jam_bertugas,
      p.hadir_checkin ? 'HADIR' : 'BELUM LAPOR DIRI',
      p.masa_checkin ? new Date(p.masa_checkin).toLocaleString('ms-MY') : '-',
      p.diganti_oleh || '-',
      p.catatan || '',
    ]);

    const csv =
      '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kehadiran_Pegawai_SPLKPM_${kodUrl}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const senaraiDitapis = useMemo(() => {
    return pegawaiList.filter((p) => {
      if (tapisStesen !== 'semua' && p.jawatankuasa_stesen !== tapisStesen) return false;
      if (tapisStatus === 'hadir' && !p.hadir_checkin) return false;
      if (tapisStatus === 'belum' && p.hadir_checkin) return false;
      return true;
    });
  }, [pegawaiList, tapisStesen, tapisStatus]);

  const stesenKritikal = useMemo(
    () => ringkasanStesen.filter((s) => s.hadir === 0),
    [ringkasanStesen]
  );

  const pautanPortalPegawai = `${origin || 'http://localhost:3000'}/pegawai?kod=${encodeURIComponent(
    kodUrl
  )}`;

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-xl font-black">Jadual Bertugas Pegawai & SPLKPM</h1>
            <p className="text-xs text-slate-400 mt-1">
              Log masuk Urus Setia (PIN Demo: <span className="text-amber-300 font-mono">123456</span>)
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
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Jadual Pegawai
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:text-black">
      {/* MODAL KOD QR KAUNTER LAPOR DIRI PEGAWAI (DENGAN PIN HARIAN DINAMIK) */}
      {paparQrKaunter && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 print:static print:bg-white">
          <div className="bg-white text-slate-950 rounded-3xl max-w-md w-full p-8 text-center space-y-5 shadow-2xl border-4 border-[#0B1F3A] relative">
            <button
              type="button"
              onClick={() => setPaparQrKaunter(false)}
              className="absolute right-4 top-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 print:hidden"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs font-black uppercase tracking-widest text-amber-700">
                KAUNTER LAPOR DIRI DIGITAL PEGAWAI
              </div>
              <h2 className="text-lg font-black text-[#0B1F3A] mt-1">{namaKejohanan}</h2>
            </div>
            <div className="inline-block p-4 rounded-2xl border-2 border-slate-300 bg-white">
              <QRCodeSVG value={pautanPortalPegawai} size={220} level="M" />
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-800">
                Imbas Kod QR untuk menyemak stesen tugas & sahkan kehadiran (SPLKPM).
              </p>
              <div className="rounded-xl bg-amber-100 border-2 border-amber-500 p-3">
                <div className="text-[10px] font-black uppercase text-amber-900">
                  PIN HARIAN SAH ({formatTarikhPendek(tarikhPinHarian)})
                </div>
                <div className="font-mono font-black text-3xl tracking-[0.25em] text-[#0B1F3A] mt-0.5">
                  {pinHarianHariIni}
                </div>
                <div className="text-[10px] text-slate-700 mt-0.5">
                  *Bertukar automatik setiap hari jam 12:00 tengah malam
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-xl bg-[#0B1F3A] text-amber-400 font-black text-xs inline-flex items-center justify-center gap-2 print:hidden"
            >
              <Printer className="w-4 h-4" /> Cetak Poster QR Hari Ini A4
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4 print:bg-white print:border-slate-900">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-400 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <Users className="w-4 h-4" /> Jadual Bertugas Pegawai, Kehadiran & SPLKPM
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
              onClick={() => setPaparQrKaunter(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
            >
              <QrCode className="w-4 h-4" /> Poster QR Lapor Diri
            </button>
            <button
              type="button"
              onClick={handleEksportSplkpm}
              disabled={pegawaiList.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black"
            >
              <Download className="w-4 h-4" /> Eksport CSV SPLKPM
            </button>
            <Link
              href="/admin/sijil"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
            >
              <Award className="w-3.5 h-3.5" /> Jana e-Sijil Pegawai
            </Link>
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
        {/* SEPANDUK PIN HARIAN DINAMIK (BERTUKAR AUTOMATIK SETIAP HARI) */}
        <section className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-blue-950/60 border border-amber-400/50 p-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <KeyRound className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                PIN Harian Automatik ({formatTarikhPendek(tarikhPinHarian)})
              </div>
              <p className="text-xs text-slate-300">
                Bertukar secara automatik setiap hari jam 12:00 tengah malam (waktu Malaysia) bagi
                elak lapor diri dari luar padang.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-4 py-2 rounded-xl bg-slate-950 border-2 border-amber-400 font-mono text-2xl font-black tracking-[0.25em] text-amber-300">
              {pinHarianHariIni}
            </div>
            <button
              type="button"
              onClick={salinPinHarian}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
            >
              <Copy className="w-3.5 h-3.5" /> Salin PIN
            </button>
          </div>
        </section>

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

        {/* Kad Statistik Kehadiran */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-slate-400 print:text-black uppercase">
              Jumlah Pegawai Dilantik
            </div>
            <div className="text-3xl font-black text-white print:text-black mt-1">
              {statistik.jumlahPegawai}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-emerald-300 print:text-black uppercase">
              Sudah Lapor Diri
            </div>
            <div className="text-3xl font-black text-emerald-400 print:text-black mt-1">
              {statistik.jumlahHadir}
            </div>
          </div>
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-amber-300 print:text-black uppercase">
              Belum Lapor Diri
            </div>
            <div className="text-3xl font-black text-amber-400 print:text-black mt-1">
              {statistik.belumHadir}
            </div>
          </div>
          <div className="rounded-2xl bg-blue-600/15 border border-blue-500/40 p-4 print:bg-white print:border-slate-400">
            <div className="text-xs font-bold text-blue-300 print:text-black uppercase">
              Pengganti (Relief)
            </div>
            <div className="text-3xl font-black text-blue-400 print:text-black mt-1">
              {statistik.jumlahDiganti}
            </div>
          </div>
        </section>

        {/* Amaran Stesen Kritikal */}
        {stesenKritikal.length > 0 && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/50 p-4 space-y-2 print:hidden">
            <div className="flex items-center gap-2 text-xs font-black text-amber-300 uppercase">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Perhatian: {stesenKritikal.length}{' '}
              Stesen Belum Merekodkan Kehadiran Pegawai
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stesenKritikal.map((s) => (
                <button
                  key={s.stesen}
                  type="button"
                  onClick={() => {
                    setTapisStesen(s.stesen);
                    setTab('matriks');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/40 text-xs font-bold text-amber-200 hover:bg-amber-500/20"
                >
                  {s.stesen} (0/{s.jumlah})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Navigasi Tab */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('matriks')}
              className={`px-3.5 py-2 rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                tab === 'matriks'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <UserCheck className="w-4 h-4" /> Matriks Kehadiran
            </button>
            <button
              onClick={() => setTab('tambah')}
              className={`px-3.5 py-2 rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                tab === 'tambah'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Tambah Pegawai
            </button>
            <button
              onClick={() => setTab('import')}
              className={`px-3.5 py-2 rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                tab === 'import' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Upload className="w-4 h-4" /> Import Excel
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMuatDemo}
              disabled={sedangProses}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 border border-purple-400/40 text-purple-300 hover:bg-purple-600/30 text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Muat 8 Pegawai Contoh
            </button>
            <Link
              href={`/pegawai?kod=${encodeURIComponent(kodUrl)}`}
              target="_blank"
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300"
            >
              Portal /pegawai →
            </Link>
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

        {/* TAB 1: MATRIKS & KEHADIRAN PEGAWAI */}
        {tab === 'matriks' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={tapisStesen}
                  onChange={(e) => setTapisStesen(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold"
                >
                  <option value="semua">Semua Jawatankuasa / Stesen ({pegawaiList.length})</option>
                  {ringkasanStesen.map((s) => (
                    <option key={s.stesen} value={s.stesen}>
                      {s.stesen} ({s.hadir}/{s.jumlah} Hadir)
                    </option>
                  ))}
                </select>
                <select
                  value={tapisStatus}
                  onChange={(e) => setTapisStatus(e.target.value as typeof tapisStatus)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold"
                >
                  <option value="semua">Semua Status</option>
                  <option value="hadir">Sudah Lapor Diri Sahaja</option>
                  <option value="belum">Belum Lapor Diri Sahaja</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" /> Cetak Jadual A4
              </button>
            </div>

            {senaraiDitapis.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center space-y-3">
                <p className="text-sm text-slate-400">
                  Belum ada pegawai bertugas didaftarkan. Klik{' '}
                  <strong className="text-purple-300">Muat 8 Pegawai Contoh</strong> atau{' '}
                  <strong className="text-blue-300">Import Excel</strong> untuk bermula pantas.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {senaraiDitapis.map((p) => {
                  const sedangEditGanti = editGantiId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl border p-4 space-y-3 print:bg-white print:border-slate-400 ${
                        p.hadir_checkin
                          ? 'bg-emerald-500/5 border-emerald-500/35'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-blue-600/25 text-blue-300 print:text-black print:border text-[10px] font-black uppercase">
                              {p.jawatankuasa_stesen}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                p.peranan === 'Ketua'
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 print:text-black'
                              }`}
                            >
                              {p.peranan}
                            </span>
                            <span className="text-[11px] text-slate-400 print:text-slate-700">
                              {p.hari_bertugas} • {p.sesi} ({p.jam_bertugas} jam)
                            </span>
                          </div>
                          <div className="text-sm sm:text-base font-black text-white print:text-black">
                            {p.nama_penuh}
                          </div>
                          <div className="text-xs text-slate-400 print:text-slate-700">
                            {p.sekolah_organisasi}
                            {p.no_kp ? ` • KP: ${p.no_kp}` : ''}
                            {p.no_telefon ? ` • Tel: ${p.no_telefon}` : ''}
                          </div>
                          {p.diganti_oleh && (
                            <div className="text-xs font-bold text-amber-300 print:text-black pt-0.5">
                              ↳ Diganti Oleh (Relief): {p.diganti_oleh}
                              {p.catatan ? ` (${p.catatan})` : ''}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                          <button
                            type="button"
                            onClick={() => handleToggleCheckin(p)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                              p.hadir_checkin
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                            }`}
                          >
                            {p.hadir_checkin
                              ? `HADIR ✓ (${formatMasa(p.masa_checkin)})`
                              : 'Tanda Hadir'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditGantiId(sedangEditGanti ? null : p.id);
                              setNamaPengganti(p.diganti_oleh || '');
                              setCatatanGanti(p.catatan || '');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/35 text-blue-300 text-xs font-bold"
                            title="Rekod Pegawai Pengganti (Relief)"
                          >
                            <UserCog className="w-3.5 h-3.5" /> Relief
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePadam(p.id)}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {sedangEditGanti && (
                        <div className="rounded-xl bg-slate-950 border border-blue-500/40 p-3.5 grid sm:grid-cols-3 gap-2.5 print:hidden">
                          <input
                            type="text"
                            value={namaPengganti}
                            onChange={(e) => setNamaPengganti(e.target.value)}
                            placeholder="Nama Pegawai Pengganti (cth: Cikgu Amin)"
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                          />
                          <input
                            type="text"
                            value={catatanGanti}
                            onChange={(e) => setCatatanGanti(e.target.value)}
                            placeholder="Sebab (cth: MC / CRK / Urusan Rasmi)"
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={sedangProses}
                              onClick={() => handleSimpanGanti(p.id)}
                              className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-black text-xs"
                            >
                              Simpan Pengganti
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditGantiId(null)}
                              className="px-3 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
                            >
                              Tutup
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: TAMBAH SEORANG PEGAWAI */}
        {tab === 'tambah' && (
          <form
            onSubmit={handleTambahPegawai}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 print:hidden"
          >
            <h2 className="text-base font-black text-emerald-400">
              + Daftar Pegawai / Hakim Kejohanan
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Nama Penuh</label>
                <input
                  type="text"
                  value={namaPenuh}
                  onChange={(e) => setNamaPenuh(e.target.value)}
                  placeholder="cth: Cikgu Ahmad bin Ali"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  No. KP (Untuk SPLKPM & e-Sijil)
                </label>
                <input
                  type="text"
                  value={noKp}
                  onChange={(e) => setNoKp(e.target.value)}
                  placeholder="cth: 850412-12-5123"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Sekolah / Jabatan / Agensi
                </label>
                <input
                  type="text"
                  value={sekolahOrganisasi}
                  onChange={(e) => setSekolahOrganisasi(e.target.value)}
                  placeholder="cth: SMK Pinggan-Pinggan / PPD Pitas"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">No. Telefon</label>
                <input
                  type="tel"
                  value={noTelefon}
                  onChange={(e) => setNoTelefon(e.target.value)}
                  placeholder="cth: 013-888XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Jawatankuasa / Stesen Bertugas
                </label>
                <input
                  list="senarai-stesen-olahraga"
                  value={jawatankuasaStesen}
                  onChange={(e) => setJawatankuasaStesen(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
                <datalist id="senarai-stesen-olahraga">
                  {SENARAI_STESEN_LALAI.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Peranan</label>
                  <select
                    value={peranan}
                    onChange={(e) => setPeranan(e.target.value as PegawaiRow['peranan'])}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
                  >
                    <option value="Ketua">Ketua</option>
                    <option value="Penolong Ketua">Penolong Ketua</option>
                    <option value="Ahli">Ahli</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Hari</label>
                  <input
                    type="text"
                    value={hariBertugas}
                    onChange={(e) => setHariBertugas(e.target.value)}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Jam SPLKPM</label>
                  <input
                    type="number"
                    step="0.5"
                    value={jamBertugas}
                    onChange={(e) => setJamBertugas(Number(e.target.value))}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Sesi</label>
                <select
                  value={sesi}
                  onChange={(e) => setSesi(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="Sepanjang Hari">Sepanjang Hari</option>
                  <option value="Pagi">Sesi Pagi</option>
                  <option value="Petang">Sesi Petang</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nota Tugas (Pilihan)
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="cth: Pegang jam randik kedudukan 1 & 2"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sedangProses}
              className="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
            >
              Simpan Pegawai ke Jadual
            </button>
          </form>
        )}

        {/* TAB 3: IMPORT PUKAL DARI EXCEL */}
        {tab === 'import' && (
          <form
            onSubmit={handleImportPukal}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 print:hidden"
          >
            <div>
              <h2 className="text-base font-black text-blue-400">
                Import Pukal Senarai Pegawai daripada Excel / Google Sheets
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Salin terus baris dari Excel mengikut turutan lajur:{' '}
                <span className="font-mono text-amber-300">
                  Nama | No. KP | Sekolah | Jawatankuasa/Stesen | Peranan | Hari | Sesi | Jam | Tel
                </span>{' '}
                (4 lajur pertama sudah memadai).
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Hari Lalai</label>
                <input
                  type="text"
                  value={hariLalai}
                  onChange={(e) => setHariLalai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Sesi Lalai</label>
                <input
                  type="text"
                  value={sesiLalai}
                  onChange={(e) => setSesiLalai(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Jam SPLKPM Lalai
                </label>
                <input
                  type="number"
                  value={jamLalai}
                  onChange={(e) => setJamLalai(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>

            <textarea
              rows={7}
              value={teksPukal}
              onChange={(e) => setTeksPukal(e.target.value)}
              placeholder={`Contoh (pisahkan dengan Tab dari Excel atau koma):\nCikgu Ali bin Abu, 850101-12-5123, SMK Pinggan-Pinggan, Hakim Penamat, Ketua\nCikgu Siti binti Musa, 890202-12-5234, SK Pekan Pitas II, Bilik Panggilan, Ahli`}
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
              required
            />

            <button
              type="submit"
              disabled={sedangProses}
              className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm"
            >
              Import Semua Pegawai Sekarang
            </button>
          </form>
        )}
      </main>
    </div>
  );
}