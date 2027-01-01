'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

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
  Tv,
  ShieldCheck,
} from 'lucide-react';
import BukuPoketHakimModal, { RujukanAcara } from '@/components/BukuPoketHakimModal';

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

function parseDq(data: string[] | string | null | undefined): string[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  try {
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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

  // Borang input hakim
  const [atletId, setAtletId] = useState('');
  const [kontinjenId, setKontinjenId] = useState('');
  const [tunjukSemuaAtlet, setTunjukSemuaAtlet] = useState(false);
  const [catatanNilai, setCatatanNilai] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [p3, setP3] = useState('');
  const [statusAtlet, setStatusAtlet] = useState<'OK' | 'DNS' | 'DNF' | 'DQ' | 'NM'>('OK');
  const [kodDq, setKodDq] = useState('');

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

  const acaraAktif = useMemo(
    () => acaraList.find((a) => a.id === acaraDipilihId) || null,
    [acaraList, acaraDipilihId]
  );

  const isBerpasukan =
    acaraAktif?.enjin_acara === 'balapan_berpasukan' ||
    acaraAktif?.enjin_acara === 'markah_juri';

  const isPadangJarak = acaraAktif?.enjin_acara === 'padang_jarak';

  // Auto-kira catatan terbaik daripada 3 percubaan untuk acara padang jarak
  useEffect(() => {
    if (!isPadangJarak) return;
    const nilaiSah = [p1, p2, p3]
      .map((v) => parseFloat(v))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (nilaiSah.length > 0) {
      setCatatanNilai(Math.max(...nilaiSah).toFixed(2));
    }
  }, [p1, p2, p3, isPadangJarak]);

  const atletDitapis = useMemo(() => {
    if (!acaraAktif || tunjukSemuaAtlet) return atletList;
    const padan = atletList.filter((a) => a.kategori === acaraAktif.kategori);
    return padan.length > 0 ? padan : atletList;
  }, [atletList, acaraAktif, tunjukSemuaAtlet]);

  const keputusanAcara = useMemo(
    () => keputusanList.filter((k) => k.acara_id === acaraDipilihId),
    [keputusanList, acaraDipilihId]
  );

  const senaraiDqAcara = useMemo(() => parseDq(acaraAktif?.kod_dq_lazim), [acaraAktif]);

  const potensiPecahRekod = useMemo(() => {
    if (!acaraAktif || !acaraAktif.rekod_nilai || statusAtlet !== 'OK') return false;
    const val = parseFloat(catatanNilai);
    const rekod = parseFloat(acaraAktif.rekod_nilai);
    if (Number.isNaN(val) || Number.isNaN(rekod) || val <= 0) return false;
    if (
      acaraAktif.enjin_acara === 'balapan_individu' ||
      acaraAktif.enjin_acara === 'balapan_berpasukan'
    ) {
      return val < rekod;
    }
    return val > rekod;
  }, [acaraAktif, catatanNilai, statusAtlet]);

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
      setNotifikasi({ jenis: 'ok', teks: `Status acara ditukar kepada: ${statusBaharu.toUpperCase()}` });
      muatData();
    } else {
      setNotifikasi({ jenis: 'ralat', teks: json.error || 'Gagal tukar status.' });
    }
  };

  const handleSimpanKeputusan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acaraAktif) return;

    let finalKontinjenId = kontinjenId;
    if (!isBerpasukan) {
      const atletObj = atletList.find((a) => a.id === atletId);
      if (!atletObj) {
        setNotifikasi({ jenis: 'ralat', teks: 'Sila pilih atlet terlebih dahulu.' });
        return;
      }
      finalKontinjenId = atletObj.kontinjen_id;
    } else if (!finalKontinjenId) {
      setNotifikasi({ jenis: 'ralat', teks: 'Sila pilih kontinjen / pasukan terlebih dahulu.' });
      return;
    }

    if (statusAtlet === 'OK' && !catatanNilai) {
      setNotifikasi({ jenis: 'ralat', teks: 'Sila masukkan catatan masa atau jarak.' });
      return;
    }

    setSedangSimpan(true);
    const res = await fetch('/api/hakim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'simpan_keputusan',
        acaraId: acaraAktif.id,
        atletId: isBerpasukan ? null : atletId,
        kontinjenId: finalKontinjenId,
        catatanNilai: statusAtlet === 'OK' ? catatanNilai : null,
        butiranPercubaan: isPadangJarak ? [p1 || '-', p2 || '-', p3 || '-'] : [],
        statusAtlet,
        kodDq: statusAtlet === 'DQ' ? kodDq : null,
      }),
    });

    const json = await res.json();
    setSedangSimpan(false);

    if (res.ok) {
      setNotifikasi({ jenis: 'ok', teks: json.mesej });
      setAtletId('');
      setCatatanNilai('');
      setP1('');
      setP2('');
      setP3('');
      setStatusAtlet('OK');
      setKodDq('');
      muatData();
    } else {
      setNotifikasi({ jenis: 'ralat', teks: json.error || 'Gagal menyimpan keputusan.' });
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
            <h1 className="text-xl font-black">Panel Hakim Padang & Balapan</h1>
            <p className="text-xs text-slate-400 mt-1">
              Masukkan kod kejohanan dan PIN Hakim (Demo: <span className="text-amber-300 font-mono">2027</span>)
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
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-14">
      {/* Buku Poket Modal */}
      <BukuPoketHakimModal
        terbuka={bukaBukuPoket}
        tutup={() => setBukaBukuPoket(false)}
        acara={acaraAktif}
      />

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" /> Panel Hakim Tanpa Kertas
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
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

      <main className="max-w-3xl mx-auto px-4 mt-5 space-y-5">
        {/* Notifikasi */}
        {notifikasi && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-bold flex items-center gap-2 border ${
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

        {/* Pemilih Acara */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400">
            1. Pilih Acara Untuk Diadili
          </label>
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
                [{a.no_acara}] {a.nama_acara} ({a.kategori}) — {a.peringkat_pusingan} [{a.status.toUpperCase()}]
              </option>
            ))}
          </select>

          {/* Kad Spesifikasi Teknikal + Butang Buku Poket */}
          {acaraAktif && (
            <div className="rounded-xl bg-blue-950/40 border border-blue-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-300">
                  {acaraAktif.spesifikasi_alatan || 'Piawaian Teknikal KOM / MSSM'}
                </div>
                <div className="text-xs text-slate-300">
                  Rekod Kejohanan:{' '}
                  <span className="font-black text-white">
                    {acaraAktif.rekod_nilai
                      ? `${Number(acaraAktif.rekod_nilai).toFixed(2)}${acaraAktif.unit === 'saat' ? 's' : 'm'}`
                      : 'Tiada Rekod'}
                  </span>{' '}
                  {acaraAktif.rekod_pemegang ? `(${acaraAktif.rekod_pemegang}, ${acaraAktif.rekod_tahun})` : ''}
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
          )}

          {/* Kawalan Status Langsung Bilik Panggilan */}
          {acaraAktif && (
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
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
          )}
        </section>

        {/* Borang Rekod Catatan Hakim */}
        {acaraAktif && (
          <form
            onSubmit={handleSimpanKeputusan}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                2. Rekod Catatan {isBerpasukan ? 'Pasukan / Kontinjen' : 'Atlet'}
              </h2>
              {!isBerpasukan && (
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tunjukSemuaAtlet}
                    onChange={(e) => setTunjukSemuaAtlet(e.target.checked)}
                    className="accent-amber-400"
                  />
                  Tunjuk semua kategori
                </label>
              )}
            </div>

            {/* Pilihan Atlet atau Kontinjen */}
            {isBerpasukan ? (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Kontinjen / Pasukan Kuartet
                </label>
                <select
                  value={kontinjenId}
                  onChange={(e) => setKontinjenId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  required
                >
                  <option value="">-- Pilih Kontinjen --</option>
                  {kontinjenList.map((k) => (
                    <option key={k.id} value={k.id}>
                      [{k.kod_kontinjen}] {k.nama}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Pilih Atlet ({acaraAktif.kategori})
                </label>
                <select
                  value={atletId}
                  onChange={(e) => setAtletId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  required
                >
                  <option value="">-- Pilih Atlet --</option>
                  {atletDitapis.map((at) => (
                    <option key={at.id} value={at.id}>
                      [{at.no_bib || 'TIADA BIB'}] {at.nama_penuh} — {at.nama_kontinjen} ({at.kategori})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Status Penyertaan */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Status Rasmi</label>
              <div className="grid grid-cols-5 gap-2">
                {(['OK', 'DNS', 'DNF', 'DQ', 'NM'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusAtlet(st)}
                    className={`py-2 rounded-lg text-xs font-black border transition ${
                      statusAtlet === st
                        ? st === 'OK'
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-red-500 text-white border-red-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Pemilih Kod DQ Rasmi WA jika pilih DQ */}
            {statusAtlet === 'DQ' && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/40 p-3 space-y-2">
                <label className="block text-xs font-extrabold text-red-300">
                  Pilih Sebab Pembatalan Rasmi (Kod WA TR)
                </label>
                <select
                  value={kodDq}
                  onChange={(e) => setKodDq(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-red-500/40 text-xs text-white"
                  required
                >
                  <option value="">-- Pilih Kod DQ --</option>
                  {senaraiDqAcara.map((k, i) => (
                    <option key={i} value={k}>
                      {k}
                    </option>
                  ))}
                  <option value="TR 16.8 — Salah Mula (False Start)">
                    TR 16.8 — Salah Mula (False Start)
                  </option>
                  <option value="TR 17.3 — Keluar Lorong / Gangguan Teknikal">
                    TR 17.3 — Keluar Lorong / Gangguan Teknikal
                  </option>
                </select>
              </div>
            )}

            {/* Input 3 Percubaan untuk Acara Padang Jarak */}
            {statusAtlet === 'OK' && isPadangJarak && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Rekod 3 Percubaan (Meter) — Sistem pilih jarak tertinggi automatik
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={p1}
                    onChange={(e) => setP1(e.target.value)}
                    placeholder="P1 (cth: 12.80)"
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={p2}
                    onChange={(e) => setP2(e.target.value)}
                    placeholder="P2 (cth: 13.65)"
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={p3}
                    onChange={(e) => setP3(e.target.value)}
                    placeholder="P3 atau X"
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
              </div>
            )}

            {/* Catatan Nilai Akhir */}
            {statusAtlet === 'OK' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Catatan Rasmi Terbaik ({acaraAktif.unit === 'saat' ? 'Saat' : acaraAktif.unit === 'meter' ? 'Meter' : 'Mata'})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={catatanNilai}
                  onChange={(e) => setCatatanNilai(e.target.value)}
                  placeholder={acaraAktif.unit === 'saat' ? 'cth: 43.20' : 'cth: 13.65'}
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-lg font-black text-amber-300 focus:border-amber-400 focus:outline-none"
                  required
                />
                {acaraAktif.unit === 'saat' && (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Nota WA TR 19.12: Jika guna jam randik manual, bundarkan ke atas pada 0.1s terdekat (cth: 11.21s → 11.30).
                  </p>
                )}
              </div>
            )}

            {/* Amaran Langsung Potensi Pecah Rekod */}
            {potensiPecahRekod && (
              <div className="rounded-xl bg-amber-500/20 border-2 border-amber-400 px-4 py-3 flex items-center gap-3 animate-pulse">
                <Flame className="w-6 h-6 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-black text-amber-300 uppercase">
                    POTENSI PECAH REKOD KEJOHANAN!
                  </div>
                  <div className="text-xs text-amber-100">
                    Catatan ini mengatasi rekod lama ({Number(acaraAktif.rekod_nilai).toFixed(2)}
                    {acaraAktif.unit === 'saat' ? 's' : 'm'}). Sila pastikan Referi mengesahkan ukuran/masa.
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={sedangSimpan}
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              {sedangSimpan ? 'Menyimpan...' : 'Simpan & Susun Kedudukan Automatik'}
            </button>
          </form>
        )}

        {/* Senarai Keputusan Direkod Untuk Acara Ini */}
        {acaraAktif && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              3. Senarai Catatan Acara {acaraAktif.no_acara} ({keputusanAcara.length} Rekod)
            </h2>

            {keputusanAcara.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                Belum ada catatan direkodkan bagi acara ini.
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
                        <div className="font-black text-base text-white">
                          {kp.catatan_nilai
                            ? `${Number(kp.catatan_nilai).toFixed(2)}${acaraAktif.unit === 'saat' ? 's' : 'm'}`
                            : kp.status_atlet}
                        </div>
                        {kp.is_pecah_rekod && (
                          <span className="text-[10px] font-black text-amber-300">🔥 PECAH REKOD</span>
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
    </div>
  );
}