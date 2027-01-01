'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  QrCode,
  UserCheck,
  Link2,
  Lock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ClipboardCheck,
  Home,
} from 'lucide-react';
import PengimbasQR from '@/components/PengimbasQR';

interface AcaraItem {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  status: string;
}

interface AtletItem {
  id: string;
  nama_penuh: string;
  kategori: string;
  no_bib: string | null;
  kod_qr: string | null;
  nama_kontinjen: string;
  warna_hex: string;
}

interface PanggilanItem {
  id: string;
  acara_id: string;
  atlet_id: string;
  no_saringan: number;
  no_lorong_atau_giliran: number | null;
  hadir_bilik_panggilan: boolean;
  masa_checkin: string | null;
  nama_penuh: string;
  kategori: string;
  no_bib: string | null;
  kod_qr: string | null;
  nama_kontinjen: string;
  warna_hex: string;
}

interface KeputusanImbas {
  statusImbas: 'sah_hadir' | 'belum_daftar_acara' | 'salah_kategori' | 'tidak_ditemui';
  mesej: string;
  atlet?: AtletItem;
}

export default function BilikPanggilanPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [acaraList, setAcaraList] = useState<AcaraItem[]>([]);
  const [atletList, setAtletList] = useState<AtletItem[]>([]);
  const [senaraiPanggilan, setSenaraiPanggilan] = useState<PanggilanItem[]>([]);

  const [mod, setMod] = useState<'checkin' | 'bind'>('checkin');
  const [acaraDipilihId, setAcaraDipilihId] = useState('');
  const [atletBindId, setAtletBindId] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [keputusanImbas, setKeputusanImbas] = useState<KeputusanImbas | null>(null);
  const [notisBind, setNotisBind] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/hakim/bilik-panggilan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setAcaraList(json.acaraList || []);
      setAtletList(json.atletList || []);
      setSenaraiPanggilan(json.senaraiPanggilan || []);
      setAcaraDipilihId((prev) => prev || json.acaraList?.[0]?.id || '');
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
      setRalatLogin('PIN Hakim tidak sah atau kod kejohanan salah.');
    }
  };

  const panggilanAcara = useMemo(
    () => senaraiPanggilan.filter((p) => p.acara_id === acaraDipilihId),
    [senaraiPanggilan, acaraDipilihId]
  );

  const jumlahHadir = useMemo(
    () => panggilanAcara.filter((p) => p.hadir_bilik_panggilan).length,
    [panggilanAcara]
  );

  const handleImbasCheckin = async (kodImbas: string) => {
    if (!acaraDipilihId) return;
    setSedangProses(true);
    const res = await fetch('/api/hakim/bilik-panggilan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'imbas_checkin',
        acaraId: acaraDipilihId,
        kodImbas,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setKeputusanImbas(json);
      if (json.statusImbas === 'sah_hadir') {
        muatData(pin);
      }
    }
  };

  const handleDaftarDanCheckin = async (atletId: string) => {
    setSedangProses(true);
    const res = await fetch('/api/hakim/bilik-panggilan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'daftar_dan_checkin',
        acaraId: acaraDipilihId,
        atletId,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setKeputusanImbas({
        statusImbas: 'sah_hadir',
        mesej: json.mesej,
        atlet: keputusanImbas?.atlet,
      });
      muatData(pin);
    }
  };

  const handleImbasBind = async (kodQr: string) => {
    if (!atletBindId) {
      setNotisBind({ ok: false, teks: 'Sila pilih nama atlet di atas terlebih dahulu sebelum mengimbas gelang QR.' });
      return;
    }
    setSedangProses(true);
    const res = await fetch('/api/hakim/bilik-panggilan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'padan_gelang_qr',
        atletId: atletBindId,
        kodQr,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotisBind({ ok: true, teks: json.mesej });
      setAtletBindId('');
      muatData(pin);
    } else {
      setNotisBind({ ok: false, teks: json.error || 'Gagal memadankan gelang QR.' });
    }
  };

  const handleToggleHadir = async (pendaftaranId: string, hadirSemasa: boolean) => {
    await fetch('/api/hakim/bilik-panggilan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'toggle_hadir',
        pendaftaranId,
        hadir: !hadirSemasa,
      }),
    });
    muatData(pin);
  };

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
              <QrCode className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Bilik Panggilan Gelang QR</h1>
            <p className="text-xs text-slate-400 mt-1">
              Log masuk Hakim Bilik Panggilan (PIN Demo: <span className="text-amber-300 font-mono">2027</span>)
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
              <label className="block text-xs font-bold text-slate-300 mb-1">PIN Hakim</label>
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
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
          >
            Buka Kaunter Bilik Panggilan
          </button>

          <div className="flex justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
            <Link href="/" className="hover:text-amber-300">
              ← Lobi Utama
            </Link>
            <Link href="/hakim" className="hover:text-amber-300">
              Panel Markah Hakim →
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <QrCode className="w-4 h-4" /> Bilik Panggilan Digital (Call Room)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/hakim"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-amber-400" /> Markah Hakim
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-5 space-y-5">
        {/* Pilihan Mod */}
        <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => {
              setMod('checkin');
              setKeputusanImbas(null);
            }}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              mod === 'checkin' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Check-In Acara
          </button>
          <button
            onClick={() => {
              setMod('bind');
              setNotisBind(null);
            }}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              mod === 'bind' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Link2 className="w-4 h-4" /> Scan-to-Bind Gelang QR
          </button>
        </div>

        {/* MOD 1: CHECK-IN BILIK PANGGILAN */}
        {mod === 'checkin' && (
          <div className="space-y-4">
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400">
                1. Pilih Acara Sedang Dipanggil
              </label>
              <select
                value={acaraDipilihId}
                onChange={(e) => {
                  setAcaraDipilihId(e.target.value);
                  setKeputusanImbas(null);
                }}
                className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white"
              >
                {acaraList.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.no_acara}] {a.nama_acara} ({a.kategori}) — {a.peringkat_pusingan}
                  </option>
                ))}
              </select>
            </section>

            {/* Pengimbas Kamera QR */}
            <PengimbasQR
              onImbas={handleImbasCheckin}
              sedangProses={sedangProses}
              labelButang="Check-In"
            />

            {/* Pintasan Simulasi Demo (Untuk Ujian di Laptop) */}
            {kodUrl === 'demo-pitas' && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                <span>Ujian pantas demo:</span>
                {['QR-DEMO-001', 'QR-DEMO-002', 'QR-DEMO-004'].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleImbasCheckin(q)}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 font-mono text-amber-300"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Kad Keputusan Pengesahan Imbasan */}
            {keputusanImbas && (
              <div
                className={`rounded-2xl p-4 border-2 space-y-3 ${
                  keputusanImbas.statusImbas === 'sah_hadir'
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-100'
                    : keputusanImbas.statusImbas === 'belum_daftar_acara'
                      ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                      : 'bg-red-500/15 border-red-500 text-red-100'
                }`}
              >
                <div className="flex items-start gap-3">
                  {keputusanImbas.statusImbas === 'sah_hadir' ? (
                    <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
                  ) : keputusanImbas.statusImbas === 'belum_daftar_acara' ? (
                    <AlertTriangle className="w-7 h-7 text-amber-400 shrink-0" />
                  ) : (
                    <XCircle className="w-7 h-7 text-red-400 shrink-0" />
                  )}
                  <div className="space-y-1 flex-1">
                    <p className="font-black text-sm">{keputusanImbas.mesej}</p>
                    {keputusanImbas.atlet && (
                      <p className="text-xs opacity-90">
                        {keputusanImbas.atlet.nama_kontinjen} • Bib: {keputusanImbas.atlet.no_bib} •
                        Kategori: {keputusanImbas.atlet.kategori}
                      </p>
                    )}
                  </div>
                </div>

                {keputusanImbas.statusImbas === 'belum_daftar_acara' && keputusanImbas.atlet && (
                  <button
                    type="button"
                    disabled={sedangProses}
                    onClick={() => handleDaftarDanCheckin(keputusanImbas.atlet!.id)}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition"
                  >
                    Luluskan Gantian & Sahkan Hadir ke Acara Ini
                  </button>
                )}
              </div>
            )}

            {/* Senarai Semak Kehadiran Acara */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Senarai Peserta Acara ({jumlahHadir}/{panggilanAcara.length} Hadir)
                </h2>
              </div>

              {panggilanAcara.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  Belum ada peserta didaftarkan dalam acara ini. Imbas gelang QR di atas atau daftar
                  peserta di portal /daftar.
                </p>
              ) : (
                <div className="space-y-2">
                  {panggilanAcara.map((p) => (
                    <div
                      key={p.id}
                      className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-3 ${
                        p.hadir_bilik_panggilan
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-2.5 h-8 rounded-full shrink-0"
                          style={{ backgroundColor: p.warna_hex }}
                        />
                        <div>
                          <div className="text-xs sm:text-sm font-bold text-white">
                            <span className="text-amber-300 font-mono mr-1.5">[{p.no_bib}]</span>
                            {p.nama_penuh}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {p.nama_kontinjen}
                            {p.no_lorong_atau_giliran ? ` • Lorong/Giliran ${p.no_lorong_atau_giliran}` : ''}
                            {p.kod_qr ? ` • QR: ${p.kod_qr}` : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleHadir(p.id, p.hadir_bilik_panggilan)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black shrink-0 transition ${
                          p.hadir_bilik_panggilan
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {p.hadir_bilik_panggilan ? 'HADIR ✓' : 'BELUM LAPOR'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* MOD 2: SCAN-TO-BIND GELANG QR TYVEK */}
        {mod === 'bind' && (
          <div className="space-y-4">
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-400">
                <Lock className="w-4 h-4" /> Padankan Gelang Tyvek Kosong kepada Atlet
              </div>
              <p className="text-xs text-slate-400">
                Pilih nama atlet di bawah, kemudian imbas kod QR pada gelang tangan Tyvek untuk
                mengikat identiti mereka secara kekal bagi kejohanan ini.
              </p>
              <select
                value={atletBindId}
                onChange={(e) => {
                  setAtletBindId(e.target.value);
                  setNotisBind(null);
                }}
                className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="">-- Pilih Atlet Untuk Dipadankan Gelang --</option>
                {atletList.map((at) => (
                  <option key={at.id} value={at.id}>
                    [{at.no_bib}] {at.nama_penuh} ({at.kategori}) —{' '}
                    {at.kod_qr ? `Sudah ada: ${at.kod_qr}` : 'BELUM ADA GELANG'}
                  </option>
                ))}
              </select>
            </section>

            {notisBind && (
              <div
                className={`rounded-xl px-4 py-3 text-xs font-bold border ${
                  notisBind.ok
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                    : 'bg-red-500/15 border-red-400 text-red-300'
                }`}
              >
                {notisBind.teks}
              </div>
            )}

            <PengimbasQR
              onImbas={handleImbasBind}
              sedangProses={sedangProses}
              labelButang="Ikat Gelang"
            />
          </div>
        )}
      </main>
    </div>
  );
}