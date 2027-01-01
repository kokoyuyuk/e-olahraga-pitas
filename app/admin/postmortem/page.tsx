'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  Download,
  Printer,
  Save,
  Lock,
  Flame,
  Trophy,
  AlertTriangle,
  Users,
  Shield,
  Package,
  Award,
  CheckCircle2,
  Home,
  Archive,
  RefreshCw,
  Clock,
} from 'lucide-react';

interface DataPostmortem {
  kejohanan: {
    id: string;
    nama_kejohanan: string;
    kod_url: string;
    peringkat: string;
    penganjur: string;
    lokasi: string | null;
    tarikh_mula: string;
    tarikh_tamat: string | null;
    dikunci_arkib: boolean;
  };
  ringkasanKontinjen: Array<{
    id: string;
    kod_kontinjen: string;
    nama: string;
    warna_hex: string;
    emas: number;
    perak: number;
    gangsa: number;
    jumlah_mata: number;
    bil_atlet: number;
  }>;
  statAcara: { jumlah_acara: number; acara_tamat: number; acara_aktif: number };
  statAtlet: { jumlah_atlet: number; atlet_lelaki: number; atlet_perempuan: number };
  pecahanStatusAtlet: {
    jumlah_rekod_keputusan: number;
    status_ok: number;
    status_dns: number;
    status_dnf: number;
    status_dq: number;
    jumlah_pecah_rekod: number;
  };
  pecahanKodDq: Array<{ kod: string; bil: number }>;
  senaraiPecahRekod: Array<{
    id: string;
    catatan_nilai: string;
    no_acara: string;
    nama_acara: string;
    kategori: string;
    unit: string;
    rekod_lama: string | null;
    nama_pemegang: string;
    nama_kontinjen: string;
  }>;
  ketepatanJadual: Array<{
    no_acara: string;
    nama_acara: string;
    kategori: string;
    masa_jadual: string;
    masa_selesai: string;
    beza_minit: number;
  }>;
  statAduan: {
    jumlah_tiket: number;
    bil_sos: number;
    bil_bantahan: number;
    bil_logistik: number;
    bil_selesai: number;
    kutipan_pertaruhan: string | number;
    pulangan_pertaruhan: string | number;
  };
  statPegawai: { jumlah_pegawai: number; pegawai_hadir: number; pegawai_diganti: number };
  statKor: { jumlah_kor: number; kor_hadir: number; jumlah_jam_kor: string | number };
  statPeralatan: {
    jenis_aset: number;
    jumlah_unit: number;
    unit_belum_pulang: number;
    unit_rosak_hilang: number;
  };
  defisitPeralatan: Array<{
    id: string;
    kod_aset: string;
    nama_peralatan: string;
    pemilik_sumber: string;
    nama_peminjam: string;
    stesen_lokasi: string;
    kuantiti_ambil: number;
    kuantiti_hilang_rosak: number;
    status_pinjaman: string;
    catatan_pulangan: string | null;
  }>;
  statSijil: {
    jumlah_sijil: number;
    sijil_pencapaian: number;
    sijil_penyertaan: number;
    sijil_pegawai_kor: number;
    sijil_penghargaan: number;
  };
  jumlahPenaja: number;
  notaSwot: {
    kekuatan: string;
    kelemahan: string;
    cadangan_penambahbaikan: string;
    rumusan_pengerusi: string;
    disediakan_oleh: string;
    dikemaskini_pada: string | null;
  };
  rekodIndukList: Array<{
    id: string;
    peringkat: string;
    nama_organisasi: string;
    nama_acara: string;
    kategori: string;
    unit: string;
    rekod_nilai: string | number;
    pemegang_rekod: string;
    kontinjen_pemegang: string;
    tahun_dicipta: number;
  }>;
  pajskPencapaian: Array<{
    atlet_id: string;
    nama_penuh: string;
    no_kp: string | null;
    kategori: string;
    no_bib: string | null;
    nama_kontinjen: string;
    no_acara: string;
    nama_acara: string;
    unit: string;
    kedudukan: number;
    catatan_nilai: string | null;
    is_pecah_rekod: boolean;
  }>;
  pajskAtletSemua: Array<{
    atlet_id: string;
    nama_penuh: string;
    no_kp: string | null;
    kategori: string;
    no_bib: string | null;
    nama_kontinjen: string;
  }>;
}

function formatCatatan(nilai: string | number | null, unit: string) {
  if (nilai === null || nilai === undefined) return '-';
  const n = Number(nilai);
  if (Number.isNaN(n)) return String(nilai);
  if (unit === 'saat') return `${n.toFixed(2)}s`;
  if (unit === 'meter') return `${n.toFixed(2)}m`;
  return `${n.toFixed(1)}`;
}

function escapeCsv(val: string | number | null | undefined) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function AdminPostmortemPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [data, setData] = useState<DataPostmortem | null>(null);
  const [tab, setTab] = useState<'postmortem' | 'rekod'>('postmortem');

  // Borang Refleksi SWOT
  const [kekuatan, setKekuatan] = useState('');
  const [kelemahan, setKelemahan] = useState('');
  const [cadangan, setCadangan] = useState('');
  const [rumusan, setRumusan] = useState('');
  const [disediakanOleh, setDisediakanOleh] = useState('');

  // Borang Tambah Rekod Induk Manual
  const [rekAcara, setRekAcara] = useState('');
  const [rekKategori, setRekKategori] = useState('L18');
  const [rekUnit, setRekUnit] = useState<'saat' | 'meter'>('saat');
  const [rekNilai, setRekNilai] = useState('');
  const [rekPemegang, setRekPemegang] = useState('');
  const [rekKontinjen, setRekKontinjen] = useState('');
  const [rekTahun, setRekTahun] = useState(2027);

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/postmortem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json: DataPostmortem = await res.json();
      setData(json);
      setKekuatan(json.notaSwot?.kekuatan || '');
      setKelemahan(json.notaSwot?.kelemahan || '');
      setCadangan(json.notaSwot?.cadangan_penambahbaikan || '');
      setRumusan(json.notaSwot?.rumusan_pengerusi || '');
      setDisediakanOleh(json.notaSwot?.disediakan_oleh || '');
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

  const panggilAksi = async (payload: Record<string, unknown>) => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/postmortem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, ...payload }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatData(pin);
      return true;
    } else {
      setNotis({ ok: false, teks: json.error || 'Tindakan gagal.' });
      return false;
    }
  };

  const handleSimpanSwot = async (e: React.FormEvent) => {
    e.preventDefault();
    await panggilAksi({
      action: 'simpan_swot',
      kekuatan,
      kelemahan,
      cadanganPenambahbaikan: cadangan,
      rumusanPengerusi: rumusan,
      disediakanOleh,
    });
  };

  const handleTambahRekodManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await panggilAksi({
      action: 'tambah_rekod_induk',
      namaAcara: rekAcara,
      kategori: rekKategori,
      enjinAcara: rekUnit === 'saat' ? 'balapan_individu' : 'padang_jarak',
      unit: rekUnit,
      rekodNilai: Number(rekNilai),
      pemegangRekod: rekPemegang,
      kontinjenPemegang: rekKontinjen,
      tahunDicipta: rekTahun,
    });
    if (ok) {
      setRekAcara('');
      setRekNilai('');
      setRekPemegang('');
    }
  };

  // Eksport Fail CSV Siap PAJSK Atlet (Pencapaian + Penyertaan)
  const handleEksportPajskAtlet = () => {
    if (!data) return;
    const header = [
      'Bil',
      'Nama Penuh Murid',
      'No. Kad Pengenalan',
      'Sekolah / Kontinjen',
      'No. Bib',
      'Kategori',
      'Peringkat PAJSK',
      'Acara',
      'Pencapaian Rasmi',
      'Catatan',
      'Status Rekod',
    ];

    const peringkatLabel = data.kejohanan.peringkat.toUpperCase();
    const rows: Array<Array<string | number>> = [];
    let bil = 1;

    // 1. Semua pencapaian kedudukan Akhir
    const setAdaPencapaian = new Set<string>();
    for (const p of data.pajskPencapaian) {
      setAdaPencapaian.add(p.atlet_id);
      const label =
        p.kedudukan === 1
          ? 'JOHAN (EMAS)'
          : p.kedudukan === 2
            ? 'NAIB JOHAN (PERAK)'
            : p.kedudukan === 3
              ? 'KETIGA (GANGSA)'
              : `TEMPAT KE-${p.kedudukan} (AKHIR)`;

      rows.push([
        bil++,
        p.nama_penuh,
        p.no_kp ? `'${p.no_kp}` : '',
        p.nama_kontinjen,
        p.no_bib || '-',
        p.kategori,
        peringkatLabel,
        `[${p.no_acara}] ${p.nama_acara}`,
        label,
        formatCatatan(p.catatan_nilai, p.unit),
        p.is_pecah_rekod ? 'PECAH REKOD BAHARU' : '-',
      ]);
    }

    // 2. Semua atlet lain (Penyertaan)
    for (const at of data.pajskAtletSemua) {
      if (setAdaPencapaian.has(at.atlet_id)) continue;
      rows.push([
        bil++,
        at.nama_penuh,
        at.no_kp ? `'${at.no_kp}` : '',
        at.nama_kontinjen,
        at.no_bib || '-',
        at.kategori,
        peringkatLabel,
        'Peserta Rasmi Kejohanan',
        'PENYERTAAN',
        '-',
        '-',
      ]);
    }

    const csv =
      '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekod_PAJSK_Atlet_${kodUrl}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!sudahLogin || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
              <BarChart3 className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Postmortem, OPR & Buku Rekod Induk</h1>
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
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Laporan Postmortem
          </button>
        </form>
      </div>
    );
  }

  const peratusAcara =
    data.statAcara.jumlah_acara > 0
      ? Math.round((data.statAcara.acara_tamat / data.statAcara.jumlah_acara) * 100)
      : 0;
  const peratusPegawai =
    data.statPegawai.jumlah_pegawai > 0
      ? Math.round((data.statPegawai.pegawai_hadir / data.statPegawai.jumlah_pegawai) * 100)
      : 0;
  const peratusKor =
    data.statKor.jumlah_kor > 0
      ? Math.round((data.statKor.kor_hadir / data.statKor.jumlah_kor) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:text-black print:pb-0">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-5 print:bg-white print:border-b-4 print:border-slate-900">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <BarChart3 className="w-4 h-4" /> Laporan Postmortem Rasmi, OPR & Arkib Data
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-xl sm:text-2xl font-black text-white print:text-black mt-0.5">
              {data.kejohanan.nama_kejohanan}
            </h1>
            </div>
            <p className="text-xs text-slate-300 print:text-slate-700">
              {data.kejohanan.penganjur}
              {data.kejohanan.lokasi ? ` • ${data.kejohanan.lokasi}` : ''} • Peringkat:{' '}
              {data.kejohanan.peringkat.toUpperCase()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleEksportPajskAtlet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
            >
              <Download className="w-4 h-4" /> Eksport CSV PAJSK Atlet
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
            >
              <Printer className="w-4 h-4" /> Cetak Laporan Postmortem A4
            </button>
            <button
              type="button"
              onClick={() =>
                panggilAksi({ action: 'toggle_arkib', kunci: !data.kejohanan.dikunci_arkib })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                data.kejohanan.dikunci_arkib
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              {data.kejohanan.dikunci_arkib ? 'Arkib Dikunci' : 'Kunci Arkib'}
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

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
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

        {/* Navigasi 2 Tab Utama */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('postmortem')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black inline-flex items-center gap-2 ${
                tab === 'postmortem'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> Analitik Postmortem & SWOT
            </button>
            <button
              onClick={() => setTab('rekod')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black inline-flex items-center gap-2 ${
                tab === 'rekod'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" /> Buku Rekod Induk ({data.rekodIndukList.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => muatData(pin)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Segar Semula Analitik
          </button>
        </div>

        {/* ============================================================
            TAB 1: PAPAN PEMUKA POSTMORTEM BERSEPADU & REFLEKSI SWOT
           ============================================================ */}
        {tab === 'postmortem' && (
          <div className="space-y-6">
            {/* 1. KAD KPI UTAMA KEJOHANAN */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 print:bg-white print:border-slate-400">
                <div className="text-[11px] font-bold text-slate-400 print:text-black uppercase">
                  Penyertaan Atlet & Kontinjen
                </div>
                <div className="text-3xl font-black text-white print:text-black mt-1">
                  {data.statAtlet.jumlah_atlet}
                </div>
                <div className="text-[11px] text-slate-400 print:text-slate-700 mt-0.5">
                  L: {data.statAtlet.atlet_lelaki} • P: {data.statAtlet.atlet_perempuan} •{' '}
                  {data.ringkasanKontinjen.length} Kontinjen
                </div>
              </div>

              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 print:bg-white print:border-slate-400">
                <div className="text-[11px] font-bold text-emerald-300 print:text-black uppercase">
                  Penyiapan Acara ({peratusAcara}%)
                </div>
                <div className="text-3xl font-black text-emerald-400 print:text-black mt-1">
                  {data.statAcara.acara_tamat}/{data.statAcara.jumlah_acara}
                </div>
                <div className="text-[11px] text-emerald-200/80 print:text-slate-700 mt-0.5">
                  {data.pecahanStatusAtlet.jumlah_pecah_rekod} Rekod Baharu Dicipta
                </div>
              </div>

              <div className="rounded-2xl bg-blue-600/15 border border-blue-500/40 p-4 print:bg-white print:border-slate-400">
                <div className="text-[11px] font-bold text-blue-300 print:text-black uppercase">
                  Kehadiran Pegawai & KOR
                </div>
                <div className="text-2xl font-black text-blue-300 print:text-black mt-1">
                  {peratusPegawai}%{' '}
                  <span className="text-xs font-bold text-slate-300 print:text-black">
                    ({data.statPegawai.pegawai_hadir}/{data.statPegawai.jumlah_pegawai} Peg)
                  </span>
                </div>
                <div className="text-[11px] text-cyan-300 print:text-slate-700 mt-0.5">
                  KOR: {data.statKor.kor_hadir}/{data.statKor.jumlah_kor} ({peratusKor}%) •{' '}
                  {data.statSijil.jumlah_sijil} e-Sijil
                </div>
              </div>

              <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4 print:bg-white print:border-slate-400">
                <div className="text-[11px] font-bold text-amber-300 print:text-black uppercase">
                  Insiden, Bantahan & Stor
                </div>
                <div className="text-2xl font-black text-amber-400 print:text-black mt-1">
                  {data.statAduan.jumlah_tiket} Tiket
                </div>
                <div className="text-[11px] text-amber-200/80 print:text-slate-700 mt-0.5">
                  SOS: {data.statAduan.bil_sos} • Bantahan: {data.statAduan.bil_bantahan} • Defisit
                  Alat: {data.statPeralatan.unit_rosak_hilang}
                </div>
              </div>
            </section>

            {/* 2. KEDUDUKAN AKHIR KONTINJEN & PECAHAN TEKNIKAL */}
            <div className="grid lg:grid-cols-3 gap-5">
              {/* Jadual Pingat Akhir */}
              <section className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 print:bg-white print:border-slate-400">
                <h2 className="text-sm font-black uppercase tracking-wider text-amber-400 print:text-black flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> Kedudukan Akhir Kontinjen & Pungutan Pingat
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 print:text-black uppercase">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">Kontinjen</th>
                        <th className="py-2 px-2 text-center">Atlet</th>
                        <th className="py-2 px-2 text-center text-amber-400 print:text-black">E</th>
                        <th className="py-2 px-2 text-center">P</th>
                        <th className="py-2 px-2 text-center">G</th>
                        <th className="py-2 px-2 text-right">Mata</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 print:divide-slate-300">
                      {data.ringkasanKontinjen.map((k, idx) => (
                        <tr key={k.id}>
                          <td className="py-2 px-2 font-black">{idx + 1}</td>
                          <td className="py-2 px-2 font-bold text-white print:text-black">
                            [{k.kod_kontinjen}] {k.nama}
                          </td>
                          <td className="py-2 px-2 text-center">{k.bil_atlet}</td>
                          <td className="py-2 px-2 text-center font-black text-amber-400 print:text-black">
                            {k.emas}
                          </td>
                          <td className="py-2 px-2 text-center font-bold">{k.perak}</td>
                          <td className="py-2 px-2 text-center font-bold">{k.gangsa}</td>
                          <td className="py-2 px-2 text-right font-black text-emerald-400 print:text-black">
                            {k.jumlah_mata}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Analisis Teknikal: OK / DNS / DNF / DQ */}
              <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 print:bg-white print:border-slate-400">
                <h2 className="text-sm font-black uppercase tracking-wider text-blue-400 print:text-black">
                  Analisis Kualiti Teknikal (WA/KOM)
                </h2>
                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-2.5">
                    <div className="text-slate-300 print:text-black font-bold">TAMAT (OK)</div>
                    <div className="text-xl font-black text-emerald-400 print:text-black">
                      {data.pecahanStatusAtlet.status_ok}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                    <div className="text-slate-300 print:text-black font-bold">DNS (Tak Mula)</div>
                    <div className="text-xl font-black text-slate-200 print:text-black">
                      {data.pecahanStatusAtlet.status_dns}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 p-2.5">
                    <div className="text-slate-300 print:text-black font-bold">DNF (Tak Tamat)</div>
                    <div className="text-xl font-black text-amber-300 print:text-black">
                      {data.pecahanStatusAtlet.status_dnf}
                    </div>
                  </div>
                  <div className="rounded-xl bg-red-500/15 border border-red-500/30 p-2.5">
                    <div className="text-slate-300 print:text-black font-bold">DQ (Batal)</div>
                    <div className="text-xl font-black text-red-400 print:text-black">
                      {data.pecahanStatusAtlet.status_dq}
                    </div>
                  </div>
                </div>

                {data.pecahanKodDq.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                    <div className="font-bold text-red-300 print:text-black">
                      Pecahan Punca Pembatalan (DQ):
                    </div>
                    {data.pecahanKodDq.map((d) => (
                      <div key={d.kod} className="flex justify-between">
                        <span className="font-mono text-slate-300 print:text-black">{d.kod}</span>
                        <span className="font-black text-red-400 print:text-black">{d.bil} kes</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* 3. RUMUSAN OPERASI PADANG: ADUAN/KEWANGAN, PEGAWAI/KOR, STOR & SIJIL */}
            <section className="grid md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2 print:bg-white print:border-slate-400">
                <div className="font-black text-red-400 print:text-black uppercase flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Aduan, SOS & Audit Bantahan
                </div>
                <div className="space-y-1 text-slate-300 print:text-black">
                  <div>• Kes SOS Perubatan: <strong>{data.statAduan.bil_sos}</strong></div>
                  <div>• Bantahan Rasmi WA TR 8: <strong>{data.statAduan.bil_bantahan}</strong></div>
                  <div>• Aduan Logistik Padang: <strong>{data.statAduan.bil_logistik}</strong></div>
                  <div>
                    • Kadar Penyelesaian:{' '}
                    <strong>
                      {data.statAduan.bil_selesai}/{data.statAduan.jumlah_tiket} tiket
                    </strong>
                  </div>
                  <div className="pt-1 border-t border-slate-800 text-amber-300 print:text-black font-bold">
                    Kutipan Pertaruhan: RM {Number(data.statAduan.kutipan_pertaruhan).toFixed(2)} |
                    Pulangan: RM {Number(data.statAduan.pulangan_pertaruhan).toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2 print:bg-white print:border-slate-400">
                <div className="font-black text-cyan-400 print:text-black uppercase flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> Sumber Manusia (Pegawai & KOR)
                </div>
                <div className="space-y-1 text-slate-300 print:text-black">
                  <div>
                    • Pegawai Bertugas Hadir:{' '}
                    <strong>
                      {data.statPegawai.pegawai_hadir}/{data.statPegawai.jumlah_pegawai} ({peratusPegawai}%)
                    </strong>
                  </div>
                  <div>
                    • Penggantian Pegawai (Relief):{' '}
                    <strong>{data.statPegawai.pegawai_diganti} orang</strong>
                  </div>
                  <div>
                    • Pasukan KOR Hadir:{' '}
                    <strong>
                      {data.statKor.kor_hadir}/{data.statKor.jumlah_kor} ({peratusKor}%)
                    </strong>
                  </div>
                  <div>
                    • Jumlah Jam Khidmat KOR (PAJSK):{' '}
                    <strong>{Number(data.statKor.jumlah_jam_kor).toFixed(1)} jam</strong>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2 print:bg-white print:border-slate-400">
                <div className="font-black text-emerald-400 print:text-black uppercase flex items-center gap-1.5">
                  <Package className="w-4 h-4" /> Peralatan, e-Sijil & Penaja
                </div>
                <div className="space-y-1 text-slate-300 print:text-black">
                  <div>
                    • Inventori Stor:{' '}
                    <strong>
                      {data.statPeralatan.jumlah_unit} unit ({data.statPeralatan.jenis_aset} jenis)
                    </strong>
                  </div>
                  <div>
                    • Alatan Belum Pulang / Defisit:{' '}
                    <strong className="text-amber-300 print:text-black">
                      {data.statPeralatan.unit_belum_pulang} belum pulang •{' '}
                      {data.statPeralatan.unit_rosak_hilang} rosak/hilang
                    </strong>
                  </div>
                  <div>
                    • e-Sijil QR Dikeluarkan:{' '}
                    <strong>
                      {data.statSijil.jumlah_sijil} sijil ({data.statSijil.sijil_pencapaian} pencapaian)
                    </strong>
                  </div>
                  <div>
                    • Penaja Aktif TV Screen: <strong>{data.jumlahPenaja} penaja</strong>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. SENARAI PECAH REKOD & KETEPATAN MASA JADUAL */}
            <div className="grid lg:grid-cols-2 gap-5">
              {/* Pecah Rekod + Butang Sync Rekod Induk */}
              <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 print:bg-white print:border-slate-400">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black uppercase tracking-wider text-amber-400 print:text-black flex items-center gap-1.5">
                    <Flame className="w-4 h-4" /> Senarai Pecah Rekod ({data.senaraiPecahRekod.length})
                  </h2>
                  {data.senaraiPecahRekod.length > 0 && (
                    <button
                      type="button"
                      disabled={sedangProses}
                      onClick={() => panggilAksi({ action: 'sync_rekod_induk' })}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] print:hidden"
                    >
                      Sync ke Buku Rekod Induk
                    </button>
                  )}
                </div>

                {data.senaraiPecahRekod.length === 0 ? (
                  <p className="text-xs text-slate-400">Tiada rekod baharu disahkan setakat ini.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {data.senaraiPecahRekod.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 flex items-center justify-between gap-2 print:bg-white print:border-slate-300"
                      >
                        <div>
                          <div className="font-black text-white print:text-black">
                            [{r.no_acara}] {r.nama_acara} ({r.kategori})
                          </div>
                          <div className="text-slate-300 print:text-slate-700">
                            {r.nama_pemegang} ({r.nama_kontinjen})
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-black text-amber-300 print:text-black text-sm">
                            {formatCatatan(r.catatan_nilai, r.unit)}
                          </div>
                          {r.rekod_lama && (
                            <div className="text-[10px] text-slate-400 print:text-slate-600">
                              Lama: {formatCatatan(r.rekod_lama, r.unit)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Analisis Ketepatan Masa / Defisit Stor */}
              <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 print:bg-white print:border-slate-400">
                <h2 className="text-sm font-black uppercase tracking-wider text-purple-400 print:text-black flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> Ketepatan Jadual & Audit Defisit Peralatan
                </h2>

                {data.defisitPeralatan.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-red-300 print:text-black">
                      Rekod Peralatan Belum Pulang / Rosak ({data.defisitPeralatan.length}):
                    </div>
                    {data.defisitPeralatan.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-red-200 print:bg-white print:text-black print:border-slate-300"
                      >
                        <strong>[{d.kod_aset}] {d.nama_peralatan}</strong> ({d.pemilik_sumber}) —{' '}
                        {d.status_pinjaman === 'keluar'
                          ? `Belum pulang (${d.kuantiti_ambil} unit di ${d.stesen_lokasi})`
                          : `${d.kuantiti_hilang_rosak} unit rosak/hilang (${d.catatan_pulangan || '-'})`}
                      </div>
                    ))}
                  </div>
                )}

                {data.ketepatanJadual.length > 0 ? (
                  <div className="space-y-1.5 text-xs pt-1">
                    <div className="font-bold text-slate-300 print:text-black">
                      Semakan Masa Jadual vs Masa Pengesahan Keputusan:
                    </div>
                    {data.ketepatanJadual.map((j) => (
                      <div
                        key={`${j.no_acara}-${j.kategori}`}
                        className="flex items-center justify-between border-b border-slate-800/70 py-1.5"
                      >
                        <span>
                          [{j.no_acara}] {j.nama_acara} ({j.kategori})
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            j.beza_minit > 30
                              ? 'text-red-400 print:text-black'
                              : 'text-emerald-400 print:text-black'
                          }`}
                        >
                          {j.beza_minit >= 0 ? `+${j.beza_minit} min` : `${j.beza_minit} min`}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Tiada data perbandingan masa jadual untuk dipaparkan.
                  </p>
                )}
              </section>
            </div>

            {/* 5. BORANG REFLEKSI SWOT & RUMUSAN RASMI (BOLEH DISIMPAN & DICETAK A4) */}
            <form
              onSubmit={handleSimpanSwot}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 print:bg-white print:border-slate-400"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black text-amber-400 print:text-black flex items-center gap-1.5">
                    <Shield className="w-4 h-4" /> Refleksi SWOT & Rumusan Rasmi Postmortem
                  </h2>
                  <p className="text-xs text-slate-400 print:hidden">
                    Lengkapkan ulasan di bawah, simpan ke Neon, dan tekan Cetak Laporan Postmortem A4.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={sedangProses}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs print:hidden"
                >
                  <Save className="w-4 h-4" /> Simpan Refleksi SWOT
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-emerald-300 print:text-black mb-1">
                    1. Kekuatan & Kejayaan Utama
                  </label>
                  <textarea
                    rows={3}
                    value={kekuatan}
                    onChange={(e) => setKekuatan(e.target.value)}
                    placeholder="cth: Keputusan masa nyata di TV Screen & telefon melancarkan penyampaian hadiah; pengimbasan gelang QR Bilik Panggilan sifar kesilapan kategori..."
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs print:bg-white print:text-black print:border-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-red-300 print:text-black mb-1">
                    2. Kelemahan / Cabaran Lapangan
                  </label>
                  <textarea
                    rows={3}
                    value={kelemahan}
                    onChange={(e) => setKelemahan(e.target.value)}
                    placeholder="cth: Hujan lebat pada petang Hari 1 menangguhkan acara Lompat Tinggi selama 40 minit; 1 unit pita ukur rosak..."
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs print:bg-white print:text-black print:border-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-amber-300 print:text-black mb-1">
                    3. Cadangan Penambahbaikan Musim Hadapan
                  </label>
                  <textarea
                    rows={3}
                    value={cadangan}
                    onChange={(e) => setCadangan(e.target.value)}
                    placeholder="cth: Tambah bengkel teknikal pertukaran baton bagi mengurangkan kes DQ; sediakan khemah tambahan di stesen balingan..."
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs print:bg-white print:text-black print:border-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-300 print:text-black mb-1">
                    4. Rumusan Pengerusi / Setiausaha Kejohanan
                  </label>
                  <textarea
                    rows={3}
                    value={rumusan}
                    onChange={(e) => setRumusan(e.target.value)}
                    placeholder="cth: Keseluruhannya kejohanan berjalan lancar tanpa kecederaan serius dan mencapai objektif pemilihan wakil MSSD..."
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs print:bg-white print:text-black print:border-slate-400"
                  />
                </div>
              </div>

              <div className="max-w-md">
                <label className="block text-xs font-bold text-slate-300 print:text-black mb-1">
                  Disediakan Oleh (Nama & Jawatan)
                </label>
                <input
                  type="text"
                  value={disediakanOleh}
                  onChange={(e) => setDisediakanOleh(e.target.value)}
                  placeholder="cth: Setiausaha Pengelola / Penolong PPD Sektor Perancangan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs print:bg-white print:text-black print:border-slate-400"
                />
              </div>
            </form>
          </div>
        )}

        {/* ============================================================
            TAB 2: BUKU REKOD INDUK MERENTAS TAHUN (ARKIB KEKAL)
           ============================================================ */}
        {tab === 'rekod' && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Borang Tambah Rekod Lama / Manual */}
            <form
              onSubmit={handleTambahRekodManual}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3.5 h-fit print:hidden"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-blue-400 uppercase">
                  + Rekod Induk ({data.kejohanan.peringkat.toUpperCase()})
                </h2>
                {data.senaraiPecahRekod.length > 0 && (
                  <button
                    type="button"
                    disabled={sedangProses}
                    onClick={() => panggilAksi({ action: 'sync_rekod_induk' })}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-[10px]"
                  >
                    Sync 1-Klik ({data.senaraiPecahRekod.length})
                  </button>
                )}
              </div>

              <input
                type="text"
                value={rekAcara}
                onChange={(e) => setRekAcara(e.target.value)}
                placeholder="Nama Acara (cth: 100m / Lompat Jauh)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                required
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={rekKategori}
                  onChange={(e) => setRekKategori(e.target.value)}
                  placeholder="L18"
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold uppercase"
                  required
                />
                <select
                  value={rekUnit}
                  onChange={(e) => setRekUnit(e.target.value as 'saat' | 'meter')}
                  className="px-2 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="saat">Saat (s)</option>
                  <option value="meter">Meter (m)</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={rekNilai}
                  onChange={(e) => setRekNilai(e.target.value)}
                  placeholder="11.20"
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
                  required
                />
              </div>

              <input
                type="text"
                value={rekPemegang}
                onChange={(e) => setRekPemegang(e.target.value)}
                placeholder="Nama Pemegang Rekod"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                required
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={rekKontinjen}
                  onChange={(e) => setRekKontinjen(e.target.value)}
                  placeholder="Sekolah / Rumah"
                  className="col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={rekTahun}
                  onChange={(e) => setRekTahun(Number(e.target.value))}
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={sedangProses}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs"
              >
                Simpan ke Buku Rekod Induk
              </button>
            </form>

            {/* Jadual Buku Rekod Induk */}
            <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 print:bg-white print:border-slate-400">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-white print:text-black flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" /> Buku Rekod Sepanjang Zaman (
                  {data.kejohanan.peringkat.toUpperCase()})
                </h2>
              </div>

              {data.rekodIndukList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Belum ada rekod dalam Buku Rekod Induk. Klik{' '}
                  <strong className="text-amber-300">Sync 1-Klik</strong> untuk menarik rekod
                  baharu kejohanan ini secara automatik!
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 print:text-black uppercase">
                        <th className="py-2 px-2">Kat</th>
                        <th className="py-2 px-2">Acara</th>
                        <th className="py-2 px-2">Catatan</th>
                        <th className="py-2 px-2">Pemegang Rekod & Kontinjen</th>
                        <th className="py-2 px-2 text-center">Tahun</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 print:divide-slate-300">
                      {data.rekodIndukList.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 px-2 font-black text-blue-300 print:text-black">
                            {r.kategori}
                          </td>
                          <td className="py-2.5 px-2 font-bold text-white print:text-black">
                            {r.nama_acara}
                          </td>
                          <td className="py-2.5 px-2 font-mono font-black text-amber-300 print:text-black">
                            {formatCatatan(r.rekod_nilai, r.unit)}
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="font-bold text-white print:text-black">
                              {r.pemegang_rekod}
                            </div>
                            <div className="text-[11px] text-slate-400 print:text-slate-700">
                              {r.kontinjen_pemegang}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold">
                            {r.tahun_dicipta}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}