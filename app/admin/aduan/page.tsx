'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  AlertTriangle,
  Scale,
  Wrench,
  Lock,
  Volume2,
  VolumeX,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  Save,
  Trash2,
  Tv,
  Home,
  ExternalLink,
  RefreshCw,
  Receipt,
} from 'lucide-react';

interface TiketAdmin {
  id: string;
  jenis: 'sos_perubatan' | 'bantahan_teknikal' | 'aduan_logistik';
  keutamaan: 'kritikal' | 'tinggi' | 'biasa';
  acara_id: string | null;
  nama_pelapor: string;
  peranan_pelapor: string;
  no_telefon: string | null;
  lokasi_stesen: string;
  tajuk: string;
  butiran: string;
  dalam_tempoh_30m: boolean | null;
  wang_pertaruhan_status: string;
  no_resit: string | null;
  jumlah_pertaruhan: string | number | null;
  kaedah_bayaran: string | null;
  masa_bayaran: string | null;
  diterima_oleh: string | null;
  catatan_kewangan: string | null;
  status_tiket: 'baharu' | 'dalam_tindakan' | 'selesai' | 'ditolak';
  keputusan_rasmi: string | null;
  tindakan_oleh: string | null;
  created_at: string;
  selesai_pada: string | null;
  no_acara: string | null;
  nama_acara: string | null;
  kategori: string | null;
  nama_kontinjen: string | null;
  kod_kontinjen: string | null;
}

interface RingkasanAduan {
  jumlahSemua: number;
  sosAktif: number;
  bantahanAktif: number;
  logistikAktif: number;
  jumlahSelesai: number;
}

function bunyiAmaranSOS() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + i * 0.22;
      osc.start(start);
      osc.stop(start + 0.18);
    });
  } catch {
    // Abaikan jika pelayar menyekat bunyi
  }
}

function formatMinitLepas(iso: string) {
  const minit = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minit < 1) return 'Baru sebentar tadi';
  if (minit < 60) return `${minit} minit lepas`;
  const jam = Math.floor(minit / 60);
  return `${jam} jam ${minit % 60} minit lepas`;
}

export default function AdminAduanPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [aduanList, setAduanList] = useState<TiketAdmin[]>([]);
  const [ringkasan, setRingkasan] = useState<RingkasanAduan>({
    jumlahSemua: 0,
    sosAktif: 0,
    bantahanAktif: 0,
    logistikAktif: 0,
    jumlahSelesai: 0,
  });

  const [tapisJenis, setTapisJenis] = useState<
    'semua' | 'sos_perubatan' | 'bantahan_teknikal' | 'aduan_logistik'
  >('semua');
  const [bunyiAktif, setBunyiAktif] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);

  // Medan tindakan & bayaran pertaruhan
  const [editStatus, setEditStatus] = useState<TiketAdmin['status_tiket']>('dalam_tindakan');
  const [editPertaruhan, setEditPertaruhan] = useState('tidak_berkaitan');
  const [editJumlah, setEditJumlah] = useState<number>(200);
  const [editKaedah, setEditKaedah] = useState('Tunai');
  const [editDiterimaOleh, setEditDiterimaOleh] = useState('Bendahari / Urus Setia Kejohanan');
  const [editCatatanKewangan, setEditCatatanKewangan] = useState('');
  const [editKeputusan, setEditKeputusan] = useState('');
  const [editOleh, setEditOleh] = useState('Urus Setia / Juri Rayuan');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<string | null>(null);

  const sosDilihatRef = useRef<Set<string>>(new Set());
  const bunyiAktifRef = useRef(true);
  bunyiAktifRef.current = bunyiAktif;

  const muatData = useCallback(
    async (pinGuna: string, bunyikanJikaBaharu = false) => {
      const res = await fetch('/api/admin/aduan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      const senarai: TiketAdmin[] = json.aduanList || [];
      setAduanList(senarai);
      setRingkasan(json.ringkasan);

      const sosAktifIds = senarai
        .filter((a) => a.jenis === 'sos_perubatan' && a.status_tiket === 'baharu')
        .map((a) => a.id);

      let adaBaharu = false;
      for (const id of sosAktifIds) {
        if (!sosDilihatRef.current.has(id)) {
          sosDilihatRef.current.add(id);
          adaBaharu = true;
        }
      }
      if (adaBaharu && bunyikanJikaBaharu && bunyiAktifRef.current) {
        bunyiAmaranSOS();
      }
      return true;
    },
    [kodUrl]
  );

  useEffect(() => {
    if (!sudahLogin) return;
    const t = setInterval(() => {
      muatData(pin, true);
    }, 8000);
    return () => clearInterval(t);
  }, [sudahLogin, pin, muatData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalatLogin('');
    const ok = await muatData(pin, false);
    if (ok) {
      setSudahLogin(true);
    } else {
      setRalatLogin('PIN Urus Setia tidak sah atau kod kejohanan salah.');
    }
  };

  const bukaTindakan = (t: TiketAdmin) => {
    setEditId(t.id);
    setEditStatus(t.status_tiket === 'baharu' ? 'dalam_tindakan' : t.status_tiket);
    setEditPertaruhan(
      t.jenis === 'bantahan_teknikal' && t.wang_pertaruhan_status === 'belum_bayar'
        ? 'diterima'
        : t.wang_pertaruhan_status || 'tidak_berkaitan'
    );
    setEditJumlah(Number(t.jumlah_pertaruhan || 200));
    setEditKaedah(t.kaedah_bayaran || 'Tunai');
    setEditDiterimaOleh(t.diterima_oleh || 'Bendahari / Urus Setia Kejohanan');
    setEditCatatanKewangan(t.catatan_kewangan || '');
    setEditKeputusan(t.keputusan_rasmi || '');
    setEditOleh(
      t.tindakan_oleh || (t.jenis === 'bantahan_teknikal' ? 'Juri Rayuan' : 'Urus Setia / PBSM')
    );
  };

  const handleSimpanTindakan = async (tiketId: string) => {
    setSedangProses(true);
    const res = await fetch('/api/admin/aduan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'kemaskini_tiket',
        tiketId,
        statusTiket: editStatus,
        wangPertaruhanStatus: editPertaruhan,
        jumlahPertaruhan: editJumlah,
        kaedahBayaran: editKaedah,
        diterimaOleh: editDiterimaOleh,
        catatanKewangan: editCatatanKewangan,
        keputusanRasmi: editKeputusan,
        tindakanOleh: editOleh,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis(json.mesej);
      setEditId(null);
      await muatData(pin, false);
    }
  };

  const handleSiarAmaranTv = async (t: TiketAdmin) => {
    if (!confirm('Siarkan amaran ini sebagai BREAKING ALERT skrin penuh di TV Padang?')) return;
    setSedangProses(true);
    const res = await fetch('/api/admin/aduan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'siar_amaran_tv',
        tajuk: `MAKLUMAN KECEMASAN — ${t.lokasi_stesen.toUpperCase()}`,
        mesej: `${t.tajuk}. Pasukan bertugas / perubatan diminta segera ke ${t.lokasi_stesen}.`,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    setNotis(json.mesej || json.error);
  };

  const handlePadam = async (tiketId: string) => {
    if (!confirm('Padam rekod tiket ini?')) return;
    await fetch('/api/admin/aduan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_tiket', tiketId }),
    });
    await muatData(pin, false);
  };

  const senaraiDitapis = useMemo(() => {
    if (tapisJenis === 'semua') return aduanList;
    return aduanList.filter((a) => a.jenis === tapisJenis);
  }, [aduanList, tapisJenis]);

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-400/40 flex items-center justify-center mx-auto mb-3">
              <ShieldAlert className="w-6 h-6 text-red-400" />
            </div>
            <h1 className="text-xl font-black">Bilik Kawalan SOS & Juri Rayuan</h1>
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
            className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Bilik Kawalan Aduan
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="bg-gradient-to-r from-slate-900 via-red-950/50 to-slate-900 border-b border-red-500/30 px-4 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-red-400 text-xs font-extrabold uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" /> Pusat Kawalan SOS, Aduan, Resit & Juri Rayuan (Auto 8s)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBunyiAktif((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                bunyiAktif
                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              {bunyiAktif ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {bunyiAktif ? 'Bunyi SOS: ON' : 'Bunyi SOS: SENYAP'}
            </button>
            <Link
              href={`/lapor?kod=${encodeURIComponent(kodUrl)}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Borang /lapor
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
        {ringkasan.sosAktif > 0 && (
          <div className="rounded-2xl bg-red-600 border-2 border-red-300 px-5 py-4 flex flex-wrap items-center justify-between gap-3 animate-pulse shadow-xl shadow-red-600/30">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-7 h-7 text-white shrink-0" />
              <div>
                <div className="text-sm sm:text-base font-black text-white uppercase">
                  🚨 {ringkasan.sosAktif} KECEMASAN SOS PERUBATAN MEMERLUKAN TINDAKAN SEGERA!
                </div>
                <div className="text-xs text-red-100">
                  Sila kerahkan pasukan PBSM / APM / Hospital ke lokasi stesen yang tertera di bawah.
                </div>
              </div>
            </div>
            <button
              onClick={() => setTapisJenis('sos_perubatan')}
              className="px-4 py-2 rounded-xl bg-white text-red-700 font-black text-xs shrink-0"
            >
              Fokus SOS Sahaja
            </button>
          </div>
        )}

        {notis && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notis}
          </div>
        )}

        {/* Statistik Pantas */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => setTapisJenis('sos_perubatan')}
            className="text-left rounded-2xl bg-red-500/15 border border-red-500/40 p-4 hover:border-red-400 transition"
          >
            <div className="text-xs font-bold text-red-300 uppercase">SOS Perubatan Aktif</div>
            <div className="text-3xl font-black text-red-400 mt-1">{ringkasan.sosAktif}</div>
          </button>
          <button
            onClick={() => setTapisJenis('bantahan_teknikal')}
            className="text-left rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4 hover:border-amber-300 transition"
          >
            <div className="text-xs font-bold text-amber-300 uppercase">Bantahan Juri Rayuan</div>
            <div className="text-3xl font-black text-amber-400 mt-1">{ringkasan.bantahanAktif}</div>
          </button>
          <button
            onClick={() => setTapisJenis('aduan_logistik')}
            className="text-left rounded-2xl bg-blue-500/15 border border-blue-400/40 p-4 hover:border-blue-300 transition"
          >
            <div className="text-xs font-bold text-blue-300 uppercase">Aduan Logistik Terbuka</div>
            <div className="text-3xl font-black text-blue-400 mt-1">{ringkasan.logistikAktif}</div>
          </button>
          <button
            onClick={() => setTapisJenis('semua')}
            className="text-left rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4 hover:border-emerald-300 transition"
          >
            <div className="text-xs font-bold text-emerald-300 uppercase">Tiket Selesai / Ditutup</div>
            <div className="text-3xl font-black text-emerald-400 mt-1">
              {ringkasan.jumlahSelesai}/{ringkasan.jumlahSemua}
            </div>
          </button>
        </section>

        {/* Penapis */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'semua', label: `Semua (${aduanList.length})` },
              { id: 'sos_perubatan', label: '🚨 SOS Perubatan' },
              { id: 'bantahan_teknikal', label: '⚖️ Bantahan & Resit' },
              { id: 'aduan_logistik', label: '🛠️ Logistik Padang' },
            ].map((tb) => (
              <button
                key={tb.id}
                onClick={() => setTapisJenis(tb.id as typeof tapisJenis)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black border transition ${
                  tapisJenis === tb.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => muatData(pin, false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600 text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Muat Semula
          </button>
        </div>

        {/* Senarai Tiket */}
        {senaraiDitapis.length === 0 ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
            Tiada rekod laporan dalam kategori ini. Semua operasi padang berjalan lancar.
          </div>
        ) : (
          <div className="space-y-4">
            {senaraiDitapis.map((t) => {
              const sedangEdit = editId === t.id;
              const isSosAktif =
                t.jenis === 'sos_perubatan' &&
                (t.status_tiket === 'baharu' || t.status_tiket === 'dalam_tindakan');

              return (
                <article
                  key={t.id}
                  className={`rounded-2xl border-2 p-5 space-y-3 ${
                    isSosAktif
                      ? 'bg-red-950/30 border-red-500'
                      : t.jenis === 'bantahan_teknikal' && t.status_tiket !== 'selesai'
                        ? 'bg-slate-900 border-amber-400/60'
                        : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            t.jenis === 'sos_perubatan'
                              ? 'bg-red-600 text-white'
                              : t.jenis === 'bantahan_teknikal'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-blue-600 text-white'
                          }`}
                        >
                          {t.jenis === 'sos_perubatan' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : t.jenis === 'bantahan_teknikal' ? (
                            <Scale className="w-3 h-3" />
                          ) : (
                            <Wrench className="w-3 h-3" />
                          )}
                          {t.jenis === 'sos_perubatan'
                            ? 'SOS PERUBATAN'
                            : t.jenis === 'bantahan_teknikal'
                              ? 'BANTAHAN WA TR 8'
                              : 'LOGISTIK'}
                        </span>

                        <span className="text-xs font-mono font-bold text-slate-400">
                          #{t.id.slice(0, 6).toUpperCase()}
                        </span>

                        {t.no_resit && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-black">
                            {t.no_resit}
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            t.status_tiket === 'selesai'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : t.status_tiket === 'dalam_tindakan'
                                ? 'bg-amber-500/20 text-amber-300'
                                : t.status_tiket === 'ditolak'
                                  ? 'bg-red-500/20 text-red-300'
                                  : 'bg-white text-slate-950'
                          }`}
                        >
                          {t.status_tiket.replace('_', ' ')}
                        </span>

                        {t.jenis === 'bantahan_teknikal' && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black ${
                              t.dalam_tempoh_30m
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {t.dalam_tempoh_30m ? '✓ SAH ≤ 30 MINIT' : '✕ LEBIH 30 MINIT'}
                          </span>
                        )}

                        <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatMinitLepas(t.created_at)}
                        </span>
                      </div>

                      <h2 className="text-base sm:text-lg font-black text-white">{t.tajuk}</h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {/* Butang Cetak Resit Rasmi (terus muncul sebaik bayaran disahkan) */}
                      {t.no_resit && (
                        <Link
                          href={`/resit/${encodeURIComponent(t.no_resit)}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition"
                        >
                          <Receipt className="w-4 h-4" /> Cetak Resit Rasmi
                        </Link>
                      )}

                      {!sedangEdit && (
                        <button
                          onClick={() => bukaTindakan(t)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                        >
                          {t.jenis === 'bantahan_teknikal' && !t.no_resit
                            ? 'Sahkan Bayaran & Tindakan'
                            : 'Kemas Kini Tindakan'}
                        </button>
                      )}

                      {t.jenis === 'sos_perubatan' && (
                        <button
                          onClick={() => handleSiarAmaranTv(t)}
                          disabled={sedangProses}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-600/25 border border-red-400 text-red-200 hover:bg-red-600/40 text-xs font-bold"
                        >
                          <Tv className="w-3.5 h-3.5" /> Siar TV
                        </button>
                      )}
                      <button
                        onClick={() => handlePadam(t.id)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/30 text-slate-400 hover:text-red-300"
                        title="Padam tiket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Butiran Lokasi, Acara & Kewangan */}
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2 text-xs">
                    <p className="text-slate-200 leading-relaxed">{t.butiran}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 pt-2 border-t border-slate-800 text-slate-400">
                      <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                        <MapPin className="w-3.5 h-3.5" /> {t.lokasi_stesen}
                      </span>
                      <span>
                        Pelapor: <strong className="text-white">{t.nama_pelapor}</strong> (
                        {t.peranan_pelapor})
                      </span>
                      {t.no_telefon && (
                        <a
                          href={`tel:${t.no_telefon}`}
                          className="inline-flex items-center gap-1 text-emerald-400 font-mono font-bold hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" /> {t.no_telefon}
                        </a>
                      )}
                      {t.nama_acara && (
                        <span className="text-blue-300 font-bold">
                          Acara: [{t.no_acara}] {t.nama_acara} ({t.kategori})
                        </span>
                      )}
                      {t.nama_kontinjen && (
                        <span>
                          Kontinjen: <strong className="text-white">{t.nama_kontinjen}</strong>
                        </span>
                      )}
                      {t.jenis === 'bantahan_teknikal' && (
                        <span className="text-amber-300 font-bold">
                          Pertaruhan: RM {Number(t.jumlah_pertaruhan || 200).toFixed(2)} (
                          {t.wang_pertaruhan_status.replace('_', ' ').toUpperCase()})
                          {t.kaedah_bayaran ? ` • ${t.kaedah_bayaran}` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {t.keputusan_rasmi && !sedangEdit && (
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-200">
                      <strong>Catatan / Keputusan Rasmi ({t.tindakan_oleh}):</strong>{' '}
                      {t.keputusan_rasmi}
                    </div>
                  )}

                  {/* PANEL TINDAKAN, PENGESAHAN BAYARAN & JANA RESIT */}
                  {sedangEdit && (
                    <div className="rounded-xl bg-slate-950 border border-emerald-500/50 p-4 space-y-4">
                      {/* Bahagian Bayaran Pertaruhan (Khusus Bantahan Teknikal) */}
                      {t.jenis === 'bantahan_teknikal' && (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3.5 space-y-3">
                          <div className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
                            <Receipt className="w-4 h-4" /> Pengesahan Bayaran & Penjanaan Resit
                            Rasmi
                          </div>

                          <div className="grid sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-amber-200 mb-1">
                                Status Wang Pertaruhan
                              </label>
                              <select
                                value={editPertaruhan}
                                onChange={(e) => setEditPertaruhan(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold"
                              >
                                <option value="belum_bayar">Belum Bayar</option>
                                <option value="diterima">Bayaran Diterima (Jana Resit)</option>
                                <option value="dipulangkan">Dipulangkan (Bantahan Diterima)</option>
                                <option value="dilucuthak">Dilucuthak (Bantahan Ditolak)</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Jumlah (RM)
                              </label>
                              <div className="flex gap-1">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editJumlah}
                                  onChange={(e) => setEditJumlah(Number(e.target.value))}
                                  className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-amber-300"
                                />
                              </div>
                              <div className="flex gap-1 mt-1">
                                {[50, 100, 200].map((v) => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() => setEditJumlah(v)}
                                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300"
                                  >
                                    RM{v}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Kaedah Bayaran
                              </label>
                              <select
                                value={editKaedah}
                                onChange={(e) => setEditKaedah(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold"
                              >
                                <option value="Tunai">Tunai</option>
                                <option value="QR DuitNow">QR DuitNow</option>
                                <option value="Pindahan Bank">Pindahan Bank</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Diterima Oleh (Bendahari)
                              </label>
                              <input
                                type="text"
                                value={editDiterimaOleh}
                                onChange={(e) => setEditDiterimaOleh(e.target.value)}
                                placeholder="Nama Bendahari / Urus Setia"
                                className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">
                              Catatan Kewangan / No. Rujukan Transaksi (Pilihan)
                            </label>
                            <input
                              type="text"
                              value={editCatatanKewangan}
                              onChange={(e) => setEditCatatanKewangan(e.target.value)}
                              placeholder="cth: Tunai diterima di meja Urus Setia / Ruj. DuitNow 20270215991"
                              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">
                            Status Tiket
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) =>
                              setEditStatus(e.target.value as TiketAdmin['status_tiket'])
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold"
                          >
                            <option value="baharu">Baharu</option>
                            <option value="dalam_tindakan">Dalam Tindakan / Siasatan</option>
                            <option value="selesai">Selesai / Bantahan Diterima</option>
                            <option value="ditolak">Ditolak (Tidak Berasas)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">
                            Tindakan Oleh (Juri / Pegawai)
                          </label>
                          <input
                            type="text"
                            value={editOleh}
                            onChange={(e) => setEditOleh(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          Keputusan Rasmi Juri Rayuan / Tindakan Diambil
                        </label>
                        <textarea
                          rows={2}
                          value={editKeputusan}
                          onChange={(e) => setEditKeputusan(e.target.value)}
                          placeholder="cth: Wang pertaruhan diterima. Juri Rayuan sedang meneliti video / Bantahan diterima mengikut WA TR 24.7..."
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {t.jenis === 'bantahan_teknikal' ? (
                          <Link
                            href="/admin"
                            target="_blank"
                            className="text-xs font-bold text-amber-300 hover:underline"
                          >
                            → Buka Panel Admin untuk tarik balik pengesahan jika bantahan diterima
                          </Link>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditId(null)}
                            className="px-3 py-2 rounded-lg bg-slate-800 text-xs font-bold text-slate-300"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={sedangProses}
                            onClick={() => handleSimpanTindakan(t.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                          >
                            <Save className="w-3.5 h-3.5" /> Simpan & Jana Resit
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}