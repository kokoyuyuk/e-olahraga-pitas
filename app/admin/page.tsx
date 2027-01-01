'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  Megaphone,
  Flame,
  Lock,
  Tv,
  ClipboardCheck,
  RotateCcw,
  Trash2,
  Send,
  Radio,
} from 'lucide-react';

interface KeputusanAdmin {
  id: string;
  acara_id: string;
  kedudukan: number | null;
  catatan_nilai: string | null;
  status_atlet: string;
  kod_dq: string | null;
  mata_diperoleh: number;
  is_pecah_rekod: boolean;
  disahkan: boolean;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  unit: string;
  peringkat_pusingan: string;
  rekod_lama_nilai: string | null;
  nama_atlet: string | null;
  no_bib: string | null;
  nama_kontinjen: string;
  warna_hex: string;
}

interface PengumumanAdmin {
  id: string;
  tajuk: string;
  mesej: string;
  jenis: string;
  papar_di_ticker: boolean;
  papar_skrin_penuh: boolean;
  aktif: boolean;
  created_at: string;
}

export default function PanelAdminPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [disahkanLogin, setDisahkanLogin] = useState(false);
  const [loginRalat, setLoginRalat] = useState('');

  const [tab, setTab] = useState<'pengesahan' | 'pengumuman'>('pengesahan');
  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [keputusanSemua, setKeputusanSemua] = useState<KeputusanAdmin[]>([]);
  const [pengumumanSemua, setPengumumanSemua] = useState<PengumumanAdmin[]>([]);

  // Borang Pengumuman
  const [tajuk, setTajuk] = useState('');
  const [mesej, setMesej] = useState('');
  const [jenis, setJenis] = useState<'panggilan_acara' | 'info_umum' | 'pecah_rekod' | 'kecemasan'>(
    'panggilan_acara'
  );
  const [paparDiTicker, setPaparDiTicker] = useState(true);
  const [paparSkrinPenuh, setPaparSkrinPenuh] = useState(false);

  const [sedangProses, setSedangProses] = useState(false);
  const [maklumBalas, setMaklumBalas] = useState<string | null>(null);

  const muatData = useCallback(async () => {
    const res = await fetch(`/api/admin?kod=${encodeURIComponent(kodUrl)}`, { cache: 'no-store' });
    if (!res.ok) return;
    const json = await res.json();
    setNamaKejohanan(json.kejohanan.nama_kejohanan);
    setKeputusanSemua(json.keputusanSemua || []);
    setPengumumanSemua(json.pengumumanSemua || []);
  }, [kodUrl]);

  useEffect(() => {
    if (disahkanLogin) {
      muatData();
    }
  }, [disahkanLogin, muatData]);

  // Kumpulkan keputusan mengikut acara
  const kumpulanAcara = useMemo(() => {
    const map = new Map<
      string,
      {
        acaraId: string;
        noAcara: string;
        namaAcara: string;
        kategori: string;
        unit: string;
        pusingan: string;
        adaBelumSah: boolean;
        adaPecahRekod: boolean;
        baris: KeputusanAdmin[];
      }
    >();

    for (const kp of keputusanSemua) {
      if (!map.has(kp.acara_id)) {
        map.set(kp.acara_id, {
          acaraId: kp.acara_id,
          noAcara: kp.no_acara,
          namaAcara: kp.nama_acara,
          kategori: kp.kategori,
          unit: kp.unit,
          pusingan: kp.peringkat_pusingan,
          adaBelumSah: false,
          adaPecahRekod: false,
          baris: [],
        });
      }
      const g = map.get(kp.acara_id)!;
      if (!kp.disahkan) g.adaBelumSah = true;
      if (kp.is_pecah_rekod) g.adaPecahRekod = true;
      g.baris.push(kp);
    }

    return Array.from(map.values()).sort((a, b) => Number(b.adaBelumSah) - Number(a.adaBelumSah));
  }, [keputusanSemua]);

  const jumlahMenunggu = useMemo(
    () => kumpulanAcara.filter((g) => g.adaBelumSah).length,
    [kumpulanAcara]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginRalat('');
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'semak_pin' }),
    });
    if (res.ok) {
      setDisahkanLogin(true);
    } else {
      const err = await res.json();
      setLoginRalat(err.error || 'PIN Admin tidak sah.');
    }
  };

  const handleSahkanAcara = async (acaraId: string) => {
    setSedangProses(true);
    setMaklumBalas(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'sahkan_acara', acaraId }),
    });
    const json = await res.json();
    setSedangProses(false);
    setMaklumBalas(json.mesej || json.error);
    muatData();
  };

  const handleTarikPengesahan = async (acaraId: string) => {
    setSedangProses(true);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'tarik_pengesahan', acaraId }),
    });
    const json = await res.json();
    setSedangProses(false);
    setMaklumBalas(json.mesej || json.error);
    muatData();
  };

  const handleHantarPengumuman = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'hantar_pengumuman',
        tajuk,
        mesej,
        jenis,
        paparDiTicker,
        paparSkrinPenuh,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setMaklumBalas(json.mesej);
      setTajuk('');
      setMesej('');
      setPaparSkrinPenuh(false);
      muatData();
    } else {
      setMaklumBalas(json.error);
    }
  };

  const handleNyahaktifPengumuman = async (pengumumanId: string) => {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'nyahaktif_pengumuman', pengumumanId }),
    });
    muatData();
  };

  if (!disahkanLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-xl font-black">Pusat Kawalan Urus Setia</h1>
            <p className="text-xs text-slate-400 mt-1">
              PIN Admin Demo: <span className="text-emerald-300 font-mono">123456</span>
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Kod Kejohanan</label>
              <input
                type="text"
                value={kodUrl}
                onChange={(e) => setKodUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:border-emerald-400 focus:outline-none"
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
                placeholder="cth: 123456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm tracking-widest focus:border-emerald-400 focus:outline-none"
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
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm transition"
          >
            Masuk Bilik Kawalan
          </button>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
            <Link href="/hakim" className="hover:text-amber-300">
              ← Panel Hakim
            </Link>
            <Link href={`/skrin/${kodUrl}`} className="hover:text-amber-300">
              Skrin Besar →
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-emerald-500/30 px-4 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> Pusat Kawalan Urus Setia (Admin)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/hakim"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-amber-400" /> Panel Hakim
            </Link>
            <Link
              href={`/live/${kodUrl}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <Radio className="w-3.5 h-3.5 text-red-400" /> Portal Live
            </Link>
            <Link
              href={`/skrin/${kodUrl}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black"
            >
              <Tv className="w-3.5 h-3.5" /> Skrin Besar
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-6 space-y-5">
        {maklumBalas && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-sm font-bold text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            {maklumBalas}
          </div>
        )}

        {/* Tab */}
        <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setTab('pengesahan')}
            className={`py-2.5 px-4 rounded-lg text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'pengesahan'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Pengesahan Keputusan
            {jumlahMenunggu > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-xs">
                {jumlahMenunggu}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('pengumuman')}
            className={`py-2.5 px-4 rounded-lg text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'pengumuman'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            Kawalan Pengumuman & Skrin
          </button>
        </div>

        {/* TAB 1: PENGESAHAN KEPUTUSAN */}
        {tab === 'pengesahan' && (
          <div className="space-y-4">
            {kumpulanAcara.map((g) => (
              <section
                key={g.acaraId}
                className={`rounded-2xl border overflow-hidden ${
                  g.adaBelumSah
                    ? 'bg-slate-900 border-amber-400/60 shadow-lg shadow-amber-500/5'
                    : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className="px-5 py-4 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">ACARA {g.noAcara}</span>
                      {g.adaBelumSah ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                          MENUNGGU PENGESAHAN
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
                          DISAHKAN & DISIARKAN
                        </span>
                      )}
                      {g.adaPecahRekod && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black">
                          <Flame className="w-3 h-3" /> PECAH REKOD
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-black text-white mt-0.5">
                      {g.namaAcara} ({g.kategori}) — {g.pusingan}
                    </h2>
                  </div>

                  {g.adaBelumSah ? (
                    <button
                      disabled={sedangProses}
                      onClick={() => handleSahkanAcara(g.acaraId)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Sahkan & Siarkan ke Live
                    </button>
                  ) : (
                    <button
                      disabled={sedangProses}
                      onClick={() => handleTarikPengesahan(g.acaraId)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Tarik Semula (Bantahan)
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-800/70">
                  {g.baris.map((kp) => (
                    <div
                      key={kp.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-black text-xs">
                          {kp.status_atlet === 'OK' ? kp.kedudukan || '-' : kp.status_atlet}
                        </span>
                        <div>
                          <div className="font-bold text-white">
                            {kp.nama_atlet || kp.nama_kontinjen}
                          </div>
                          <div className="text-xs text-slate-400">
                            {kp.nama_kontinjen} • Mata: +{kp.mata_diperoleh}
                            {kp.kod_dq && <span className="text-red-400 ml-1">({kp.kod_dq})</span>}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-white">
                          {kp.catatan_nilai
                            ? `${Number(kp.catatan_nilai).toFixed(2)}${g.unit === 'saat' ? 's' : 'm'}`
                            : kp.status_atlet}
                        </div>
                        {kp.is_pecah_rekod && (
                          <span className="text-[10px] font-black text-amber-400">
                            🔥 REKOD BARU (+Bonus)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* TAB 2: KAWALAN PENGUMUMAN & BREAKING ALERT */}
        {tab === 'pengumuman' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleHantarPengumuman}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 h-fit"
            >
              <h2 className="text-base font-black text-amber-400 flex items-center gap-2">
                <Megaphone className="w-5 h-5" /> Siar Pengumuman Baharu
              </h2>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Jenis Siaran</label>
                <select
                  value={jenis}
                  onChange={(e) => setJenis(e.target.value as typeof jenis)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="panggilan_acara">Panggilan Acara / Bilik Panggilan</option>
                  <option value="info_umum">Info Umum Urus Setia</option>
                  <option value="pecah_rekod">Hebahan Pecah Rekod</option>
                  <option value="kecemasan">Amaran Kecemasan / Cuaca</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Tajuk Ringkas</label>
                <input
                  type="text"
                  value={tajuk}
                  onChange={(e) => setTajuk(e.target.value)}
                  placeholder="cth: PANGGILAN TERAKHIR 200M P15"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Mesej Penuh</label>
                <textarea
                  rows={3}
                  value={mesej}
                  onChange={(e) => setMesej(e.target.value)}
                  placeholder="Tulis arahan atau makluman kepada kontinjen dan penonton..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  required
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paparDiTicker}
                    onChange={(e) => setPaparDiTicker(e.target.checked)}
                    className="accent-amber-400 w-4 h-4"
                  />
                  Papar pada jalur bergerak (Live Ticker)
                </label>
                <label className="flex items-center gap-2.5 text-xs font-bold text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paparSkrinPenuh}
                    onChange={(e) => setPaparSkrinPenuh(e.target.checked)}
                    className="accent-red-500 w-4 h-4"
                  />
                  Cetus BREAKING ALERT Skrin Penuh (15 saat di /skrin & /live)
                </label>
              </div>

              <button
                type="submit"
                disabled={sedangProses}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Send className="w-4 h-4" /> Siarkan Sekarang
              </button>
            </form>

            {/* Senarai Pengumuman Aktif */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h2 className="text-base font-black text-white">Pengumuman Sedang Aktif</h2>
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {pengumumanSemua
                  .filter((p) => p.aktif)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-amber-300 uppercase">
                            {p.tajuk}
                          </span>
                          {p.papar_skrin_penuh && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-600 text-white font-bold">
                              BREAKING
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">{p.mesej}</p>
                      </div>
                      <button
                        onClick={() => handleNyahaktifPengumuman(p.id)}
                        className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400 shrink-0"
                        title="Keluarkan dari siaran"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}