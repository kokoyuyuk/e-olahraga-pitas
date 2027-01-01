'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  Shield,
  ClipboardList,
  UserPlus,
  Upload,
  Download,
  Award,
  QrCode,
  KeyRound,
  Copy,
  CheckCircle2,
  Trash2,
  Printer,
  Send,
  Package,
  Lock,
  Home,
  Sparkles,
  RefreshCw,
  X,
  CheckCheck,
} from 'lucide-react';

interface KorRow {
  id: string;
  kod_kor: string;
  nama_penuh: string;
  no_kp: string | null;
  sekolah_kelas: string;
  unit_beruniform: string;
  no_telefon: string | null;
  unit_tugas: string;
  stesen_tetap: string;
  hadir_checkin: boolean;
  masa_checkin: string | null;
  jam_khidmat: string | number;
  catatan: string | null;
}

interface TugasRow {
  id: string;
  tajuk_tugas: string;
  lokasi_stesen: string;
  diarahkan_oleh: string;
  keutamaan: 'segera' | 'biasa';
  status_tugas: 'menunggu' | 'sedang_jalan' | 'selesai';
  diambil_oleh_nama: string | null;
  created_at: string;
  selesai_pada: string | null;
}

interface PinjamanKorRow {
  id: string;
  nama_kor_pengambil: string | null;
  diarahkan_oleh_pegawai: string | null;
  stesen_lokasi: string;
  kuantiti_ambil: number;
  masa_keluar: string;
  kod_aset: string;
  nama_peralatan: string;
}

const UNIT_TUGAS_KOR = [
  'Quartermaster & Peralatan',
  'Bantu Balapan & Blok Mula',
  'Runner Keputusan & Hadiah',
  'Bantu Perubatan & Kebajikan',
  'Kebajikan & Agihan Air Hakim',
  'Kebersihan & Kawalan Trek',
];

const UNIT_BERUNIFORM = [
  'Kadet Remaja Sekolah (KRS)',
  'Pengakap',
  'PBSM',
  'Kadet Polis',
  'Puteri Islam (PPIM)',
  'St. John Ambulans',
  'Pengawas Sukan',
  'Kelab Olahraga / Sukarelawan',
];

const PRATETAP_TUGAS = [
  'Susun 8 Blok Permulaan di Garisan Mula 100m',
  'Hantar 2 Kotak Air Minuman ke Stesen Hakim',
  'Bawa Pita Ukur 50m & Bendera ke Bulatan Peluru',
  'Kutip & Susun Semula Pagar Balapan (Hurdles)',
  'Ratakan Pasir Lompat Jauh Sebelum Pusingan Akhir',
];

function formatMasa(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleTimeString('ms-MY', {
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

export default function AdminKorPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [pinHarian, setPinHarian] = useState('----');
  const [korList, setKorList] = useState<KorRow[]>([]);
  const [tugasanList, setTugasanList] = useState<TugasRow[]>([]);
  const [pinjamanKorAktif, setPinjamanKorAktif] = useState<PinjamanKorRow[]>([]);
  const [statistik, setStatistik] = useState({
    jumlahKor: 0,
    jumlahHadir: 0,
    tugasanAktif: 0,
    alatanDiTanganKor: 0,
  });

  const [tab, setTab] = useState<'senarai' | 'dispatch' | 'tambah' | 'import'>('senarai');
  const [tapisUnit, setTapisUnit] = useState('semua');
  const [paparQr, setPaparQr] = useState(false);
  const [origin, setOrigin] = useState('');

  // Borang Tambah KOR
  const [namaPenuh, setNamaPenuh] = useState('');
  const [noKp, setNoKp] = useState('');
  const [sekolahKelas, setSekolahKelas] = useState('');
  const [unitBeruniform, setUnitBeruniform] = useState(UNIT_BERUNIFORM[0]);
  const [noTelefon, setNoTelefon] = useState('');
  const [unitTugas, setUnitTugas] = useState(UNIT_TUGAS_KOR[0]);
  const [stesenTetap, setStesenTetap] = useState('Stor Pusat / Bergerak');
  const [jamKhidmat, setJamKhidmat] = useState(16);

  // Borang Dispatch Tugasan
  const [tajukTugas, setTajukTugas] = useState('');
  const [lokasiStesen, setLokasiStesen] = useState('');
  const [diarahkanOleh, setDiarahkanOleh] = useState('Ketua Teknikal / AJK Peralatan');
  const [keutamaan, setKeutamaan] = useState<'segera' | 'biasa'>('segera');

  // Borang Import Pukal
  const [teksPukal, setTeksPukal] = useState('');
  const [unitTugasLalai, setUnitTugasLalai] = useState(UNIT_TUGAS_KOR[0]);
  const [jamLalai, setJamLalai] = useState(16);

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/kor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setPinHarian(json.kejohanan.pin_harian_hari_ini || '----');
      setKorList(json.korList || []);
      setTugasanList(json.tugasanList || []);
      setPinjamanKorAktif(json.pinjamanKorAktif || []);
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

  const panggilAksi = async (payload: Record<string, unknown>, tukarTab?: typeof tab) => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/kor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, ...payload }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatData(pin);
      if (tukarTab) setTab(tukarTab);
      return true;
    } else {
      setNotis({ ok: false, teks: json.error || 'Tindakan gagal.' });
      return false;
    }
  };

  const handleTambahKor = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await panggilAksi(
      {
        action: 'tambah_kor',
        namaPenuh,
        noKp,
        sekolahKelas,
        unitBeruniform,
        noTelefon,
        unitTugas,
        stesenTetap,
        jamKhidmat,
      },
      'senarai'
    );
    if (ok) {
      setNamaPenuh('');
      setNoKp('');
      setNoTelefon('');
    }
  };

  const handleHantarTugas = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await panggilAksi({
      action: 'tambah_tugas',
      tajukTugas,
      lokasiStesen,
      diarahkanOleh,
      keutamaan,
    });
    if (ok) {
      setTajukTugas('');
      setLokasiStesen('');
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await panggilAksi(
      { action: 'import_pukal_kor', teksPukal, unitTugasLalai, jamLalai },
      'senarai'
    );
    if (ok) setTeksPukal('');
  };

  const handleEksportPajsk = () => {
    const header = [
      'Kod KOR',
      'Nama Penuh Murid / Sukarelawan',
      'No. Kad Pengenalan',
      'Sekolah & Kelas',
      'Unit Beruniform / Badan',
      'Unit Tugas Kejohanan',
      'Stesen Bertugas',
      'Jam Khidmat (PAJSK)',
      'Status Kehadiran',
      'Masa Lapor Diri',
    ];
    const rows = korList.map((k) => [
      k.kod_kor,
      k.nama_penuh,
      k.no_kp ? `'${k.no_kp}` : '',
      k.sekolah_kelas,
      k.unit_beruniform,
      k.unit_tugas,
      k.stesen_tetap,
      k.jam_khidmat,
      k.hadir_checkin ? 'HADIR' : 'BELUM LAPOR DIRI',
      k.masa_checkin ? new Date(k.masa_checkin).toLocaleString('ms-MY') : '-',
    ]);
    const csv =
      '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekod_KOR_PAJSK_${kodUrl}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const korDitapis = useMemo(() => {
    if (tapisUnit === 'semua') return korList;
    return korList.filter((k) => k.unit_tugas === tapisUnit);
  }, [korList, tapisUnit]);

  const pautanPortalKor = `${origin || 'http://localhost:3000'}/kor?kod=${encodeURIComponent(kodUrl)}`;

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center mx-auto mb-3">
              <Shield className="w-6 h-6 text-cyan-400" />
            </div>
            <h1 className="text-xl font-black">Pengurusan Pasukan KOR & Sukarelawan</h1>
            <p className="text-xs text-slate-400 mt-1">
              Log masuk Guru Penasihat KOR / Urus Setia (PIN Demo:{' '}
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
            className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Bilik Kawalan KOR
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:text-black">
      {/* MODAL POSTER QR PORTAL KOR */}
      {paparQr && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 print:static print:bg-white">
          <div className="bg-white text-slate-950 rounded-3xl max-w-md w-full p-8 text-center space-y-5 shadow-2xl border-4 border-[#0B1F3A] relative">
            <button
              type="button"
              onClick={() => setPaparQr(false)}
              className="absolute right-4 top-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 print:hidden"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs font-black uppercase tracking-widest text-cyan-800">
                PORTAL OPERASI PASUKAN KOR & PERALATAN
              </div>
              <h2 className="text-lg font-black text-[#0B1F3A] mt-1">{namaKejohanan}</h2>
            </div>
            <div className="inline-block p-4 rounded-2xl border-2 border-slate-300 bg-white">
              <QRCodeSVG value={pautanPortalKor} size={220} level="M" />
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-800">
                Imbas untuk Lapor Diri PAJSK, Ambil/Pulang Alatan Stor & Terima Arahan Tugas Padang.
              </p>
              <div className="rounded-xl bg-amber-100 border-2 border-amber-500 p-3">
                <div className="text-[10px] font-black uppercase text-amber-900">
                  PIN HARIAN OPERASI KOR (HARI INI)
                </div>
                <div className="font-mono font-black text-3xl tracking-[0.25em] text-[#0B1F3A] mt-0.5">
                  {pinHarian}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-xl bg-[#0B1F3A] text-amber-400 font-black text-xs inline-flex items-center justify-center gap-2 print:hidden"
            >
              <Printer className="w-4 h-4" /> Cetak Poster QR Stor KOR A4
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-cyan-950/60 to-slate-900 border-b border-cyan-500/30 px-4 py-4 print:bg-white print:border-slate-900">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-cyan-400 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <Shield className="w-4 h-4" /> Pengurusan Pasukan KOR, Quartermaster & PAJSK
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
              onClick={() => setPaparQr(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
            >
              <QrCode className="w-4 h-4" /> Poster QR KOR
            </button>
            <button
              type="button"
              onClick={() => panggilAksi({ action: 'jana_sijil_kor' })}
              disabled={sedangProses || korList.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-black"
            >
              <Award className="w-4 h-4" /> Jana e-Sijil KOR
            </button>
            <button
              type="button"
              onClick={handleEksportPajsk}
              disabled={korList.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black"
            >
              <Download className="w-4 h-4" /> CSV PAJSK
            </button>
            <Link
              href="/admin/peralatan"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300"
            >
              <Package className="w-3.5 h-3.5" /> Stor Alatan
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
        {/* Bar PIN Harian Operasi KOR */}
        <section className="rounded-2xl bg-gradient-to-r from-cyan-500/15 via-slate-900 to-amber-500/10 border border-cyan-400/40 p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <KeyRound className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-black text-amber-300 uppercase">
                PIN Harian Operasi KOR (Lapor Diri & Ambil/Pulang Alatan Stor)
              </div>
              <div className="text-xs text-slate-300">
                Kongsi 4 digit ini kepada pasukan KOR di stor pagi ini. Portal Lapangan:{' '}
                <Link
                  href={`/kor?kod=${encodeURIComponent(kodUrl)}`}
                  target="_blank"
                  className="text-cyan-300 underline font-bold"
                >
                  Buka /kor →
                </Link>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-4 py-1.5 rounded-xl bg-slate-950 border-2 border-amber-400 font-mono text-2xl font-black tracking-[0.25em] text-amber-300">
              {pinHarian}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(pinHarian);
                setNotis({ ok: true, teks: `PIN Harian KOR (${pinHarian}) disalin!` });
              }}
              className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs inline-flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Salin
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

        {/* Statistik Pantas */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="text-xs font-bold text-slate-400 uppercase">Jumlah Pasukan KOR</div>
            <div className="text-3xl font-black text-white mt-1">{statistik.jumlahKor}</div>
          </div>
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4">
            <div className="text-xs font-bold text-emerald-300 uppercase">Sudah Lapor Diri</div>
            <div className="text-3xl font-black text-emerald-400 mt-1">{statistik.jumlahHadir}</div>
          </div>
          <div className="rounded-2xl bg-cyan-500/15 border border-cyan-400/40 p-4">
            <div className="text-xs font-bold text-cyan-300 uppercase">Arahan Tugas Aktif</div>
            <div className="text-3xl font-black text-cyan-300 mt-1">{statistik.tugasanAktif}</div>
          </div>
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4">
            <div className="text-xs font-bold text-amber-300 uppercase">Alatan Diambil KOR</div>
            <div className="text-3xl font-black text-amber-400 mt-1">
              {statistik.alatanDiTanganKor}
            </div>
          </div>
        </section>

        {/* Peringatan Alatan Sedang Di Tangan KOR */}
        {pinjamanKorAktif.length > 0 && (
          <section className="rounded-2xl bg-amber-500/10 border border-amber-400/40 p-4 space-y-2 print:hidden">
            <div className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
              <Package className="w-4 h-4" /> Alatan Sedang Diuruskan Pasukan KOR di Padang (
              {pinjamanKorAktif.length})
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {pinjamanKorAktif.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-white">
                      [{p.kod_aset}] {p.nama_peralatan} ({p.kuantiti_ambil} unit)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Diambil: <strong className="text-cyan-300">{p.nama_kor_pengambil}</strong> •
                      Arahan: <strong className="text-amber-200">{p.diarahkan_oleh_pegawai}</strong>{' '}
                      → {p.stesen_lokasi}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Navigasi Tab */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('senarai')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'senarai' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Users className="w-4 h-4" /> Pasukan KOR ({korList.length})
            </button>
            <button
              onClick={() => setTab('dispatch')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'dispatch' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="w-4 h-4" /> Papan Arahan Tugas ({statistik.tugasanAktif})
            </button>
            <button
              onClick={() => setTab('tambah')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'tambah' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Tambah Ahli
            </button>
            <button
              onClick={() => setTab('import')}
              className={`px-3 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 ${
                tab === 'import' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Upload className="w-4 h-4" /> Import Excel
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => panggilAksi({ action: 'muat_contoh_kor' })}
              disabled={sedangProses}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 border border-purple-400/40 text-purple-300 hover:bg-purple-600/30 text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Muat 8 KOR Contoh
            </button>
            <button
              type="button"
              onClick={() => muatData(pin)}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB 1: SENARAI PASUKAN KOR */}
        {tab === 'senarai' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
              <select
                value={tapisUnit}
                onChange={(e) => setTapisUnit(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold"
              >
                <option value="semua">Semua Unit Tugas KOR ({korList.length})</option>
                {UNIT_TUGAS_KOR.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" /> Cetak Senarai A4
              </button>
            </div>

            {korDitapis.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
                Belum ada ahli KOR didaftarkan. Klik{' '}
                <strong className="text-purple-300">Muat 8 KOR Contoh</strong> atau import senarai
                murid dari Excel.
              </div>
            ) : (
              <div className="space-y-2.5">
                {korDitapis.map((k) => (
                  <div
                    key={k.id}
                    className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                      k.hadir_checkin
                        ? 'bg-emerald-500/5 border-emerald-500/35'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[10px] font-black text-amber-300">
                          {k.kod_kor}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-black uppercase">
                          {k.unit_tugas}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 text-[10px] font-bold">
                          {k.unit_beruniform}
                        </span>
                      </div>
                      <div className="text-sm sm:text-base font-black text-white">{k.nama_penuh}</div>
                      <div className="text-xs text-slate-400">
                        {k.sekolah_kelas}
                        {k.no_kp ? ` • KP: ${k.no_kp}` : ''} • Stesen: {k.stesen_tetap} •{' '}
                        <strong className="text-slate-200">{k.jam_khidmat} jam PAJSK</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          panggilAksi({
                            action: 'toggle_checkin',
                            korId: k.id,
                            hadir: !k.hadir_checkin,
                          })
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-black ${
                          k.hadir_checkin
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {k.hadir_checkin ? `HADIR ✓ (${formatMasa(k.masa_checkin)})` : 'Tanda Hadir'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Padam ahli KOR ${k.nama_penuh}?`)) {
                            panggilAksi({ action: 'padam_kor', korId: k.id });
                          }
                        }}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PAPAN ARAHAN TUGAS PANTAS (DISPATCH KE TELEFON KOR) */}
        {tab === 'dispatch' && (
          <div className="grid lg:grid-cols-5 gap-6">
            <form
              onSubmit={handleHantarTugas}
              className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3.5 h-fit"
            >
              <h2 className="text-sm font-black text-amber-400 uppercase">
                + Hantar Arahan Pantas ke Pasukan KOR
              </h2>

              <div className="flex flex-wrap gap-1.5">
                {PRATETAP_TUGAS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTajukTugas(t)}
                    className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 text-left"
                  >
                    + {t}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Arahan Tugas</label>
                <input
                  type="text"
                  value={tajukTugas}
                  onChange={(e) => setTajukTugas(e.target.value)}
                  placeholder="cth: Bawa 4 biji peluru 4kg & pita ukur 50m"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Lokasi / Stesen Tujuan
                </label>
                <input
                  type="text"
                  value={lokasiStesen}
                  onChange={(e) => setLokasiStesen(e.target.value)}
                  placeholder="cth: Bulatan Lontar Peluru / Garisan Mula 100m"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Diarahkan Oleh
                  </label>
                  <input
                    type="text"
                    value={diarahkanOleh}
                    onChange={(e) => setDiarahkanOleh(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Keutamaan</label>
                  <select
                    value={keutamaan}
                    onChange={(e) => setKeutamaan(e.target.value as 'segera' | 'biasa')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
                  >
                    <option value="segera">🔴 SEGERA</option>
                    <option value="biasa">🔵 Biasa</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={sedangProses}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4" /> Siarkan ke Telefon KOR
              </button>
            </form>

            <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h2 className="text-base font-black text-white">
                Log Arahan Tugasan ({tugasanList.length})
              </h2>
              {tugasanList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Belum ada arahan tugas dihantar kepada pasukan KOR.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {tugasanList.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                        t.status_tugas === 'selesai'
                          ? 'bg-slate-950/40 border-slate-800 opacity-70'
                          : t.keutamaan === 'segera'
                            ? 'bg-red-500/10 border-red-500/40'
                            : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              t.status_tugas === 'selesai'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : t.status_tugas === 'sedang_jalan'
                                  ? 'bg-cyan-500/20 text-cyan-300'
                                  : 'bg-amber-400 text-slate-950'
                            }`}
                          >
                            {t.status_tugas.replace('_', ' ')}
                          </span>
                          {t.keutamaan === 'segera' && t.status_tugas !== 'selesai' && (
                            <span className="text-[10px] font-black text-red-400">🔴 SEGERA</span>
                          )}
                          <span className="text-[11px] text-amber-300 font-bold">
                            {t.lokasi_stesen}
                          </span>
                        </div>
                        <div className="text-sm font-black text-white">{t.tajuk_tugas}</div>
                        <div className="text-[11px] text-slate-400">
                          Arahan: {t.diarahkan_oleh}
                          {t.diambil_oleh_nama ? ` • Diambil oleh: ${t.diambil_oleh_nama}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {t.status_tugas !== 'selesai' && (
                          <button
                            type="button"
                            onClick={() => panggilAksi({ action: 'selesai_tugas', tugasId: t.id })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 text-xs font-bold"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Selesai
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => panggilAksi({ action: 'padam_tugas', tugasId: t.id })}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TAMBAH AHLI KOR */}
        {tab === 'tambah' && (
          <form
            onSubmit={handleTambahKor}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4"
          >
            <h2 className="text-base font-black text-emerald-400">
              + Daftar Murid / Sukarelawan KOR Kejohanan
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Nama Penuh</label>
                <input
                  type="text"
                  value={namaPenuh}
                  onChange={(e) => setNamaPenuh(e.target.value)}
                  placeholder="cth: Muhammad Syafiq bin Rosli"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  No. KP (Untuk PAJSK & e-Sijil)
                </label>
                <input
                  type="text"
                  value={noKp}
                  onChange={(e) => setNoKp(e.target.value)}
                  placeholder="cth: 090415-12-0321"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Sekolah & Kelas
                </label>
                <input
                  type="text"
                  value={sekolahKelas}
                  onChange={(e) => setSekolahKelas(e.target.value)}
                  placeholder="cth: SMK Pinggan-Pinggan (5 Sains)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Unit Beruniform / Badan
                </label>
                <input
                  list="senarai-uniform-kor"
                  value={unitBeruniform}
                  onChange={(e) => setUnitBeruniform(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
                <datalist id="senarai-uniform-kor">
                  {UNIT_BERUNIFORM.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Unit Tugas Padang
                </label>
                <select
                  value={unitTugas}
                  onChange={(e) => setUnitTugas(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  {UNIT_TUGAS_KOR.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Stesen Tetap
                  </label>
                  <input
                    type="text"
                    value={stesenTetap}
                    onChange={(e) => setStesenTetap(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Jam PAJSK</label>
                  <input
                    type="number"
                    value={jamKhidmat}
                    onChange={(e) => setJamKhidmat(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={sedangProses}
              className="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
            >
              Simpan Ahli KOR
            </button>
          </form>
        )}

        {/* TAB 4: IMPORT EXCEL */}
        {tab === 'import' && (
          <form
            onSubmit={handleImport}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-black text-blue-400">
                Import Pukal Senarai Murid KOR (APDM / Excel)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Format lajur:{' '}
                <span className="font-mono text-amber-300">
                  Nama | No. KP | Sekolah & Kelas | Unit Beruniform | Unit Tugas | Stesen | Jam
                </span>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={unitTugasLalai}
                onChange={(e) => setUnitTugasLalai(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              >
                {UNIT_TUGAS_KOR.map((u) => (
                  <option key={u} value={u}>
                    Unit Lalai: {u}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={jamLalai}
                onChange={(e) => setJamLalai(Number(e.target.value))}
                placeholder="Jam Khidmat PAJSK"
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />
            </div>
            <textarea
              rows={6}
              value={teksPukal}
              onChange={(e) => setTeksPukal(e.target.value)}
              placeholder={`Contoh:\nMuhammad Irfan bin Razak, 090511-12-0412, SMK Pinggan-Pinggan (5 Sains), KRS, Quartermaster & Peralatan\nNurul Hidayah binti Musa, 100308-12-0522, SMK Pinggan-Pinggan (4 Akaun), PBSM, Bantu Perubatan & Kebajikan`}
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
              required
            />
            <button
              type="submit"
              disabled={sedangProses}
              className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm"
            >
              Import Semua Ahli KOR
            </button>
          </form>
        )}
      </main>
    </div>
  );
}