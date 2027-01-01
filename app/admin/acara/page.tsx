'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  PlusCircle,
  ListChecks,
  Lock,
  Unlock,
  Trash2,
  Save,
  ShieldCheck,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { PUSTAKA_ACARA_MSSM } from '@/lib/olahragaUtils';

interface AcaraRow {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  enjin_acara: string;
  unit: string;
  status: string;
  kira_pingat: boolean;
  rekod_nilai: string | null;
  rekod_pemegang: string | null;
  rekod_tahun: number | null;
}

const SEMUA_KATEGORI = ['L18', 'P18', 'L15', 'P15', 'L12', 'P12'];

export default function PenjanaAcaraAdminPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [statusDaftar, setStatusDaftar] = useState<'buka' | 'tutup' | 'selesai'>('tutup');
  const [acaraList, setAcaraList] = useState<AcaraRow[]>([]);
  const [tab, setTab] = useState<'penjana' | 'khas' | 'senarai'>('penjana');

  // State Penjana 1-Klik
  const [kategoriDipilih, setKategoriDipilih] = useState<string[]>(['L18', 'P18', 'L15', 'P15']);
  const [kodAcaraDipilih, setKodAcaraDipilih] = useState<string[]>([
    '100M',
    '200M',
    '400M',
    '800M',
    '110MH',
    '100MH',
    '4X100M',
    '4X400M',
    'LJ',
    'LT',
    'LP',
    'LC',
    'RL',
  ]);
  const [pusinganJana, setPusinganJana] = useState('Akhir');
  const [nomborMula, setNomborMula] = useState(301);

  // State Acara Khas
  const [khasNo, setKhasNo] = useState('501');
  const [khasNama, setKhasNama] = useState('');
  const [khasKategori, setKhasKategori] = useState('TERBUKA');
  const [khasEnjin, setKhasEnjin] = useState('markah_juri');
  const [khasUnit, setKhasUnit] = useState('mata');
  const [khasPusingan, setKhasPusingan] = useState('Akhir');
  const [khasKiraPingat, setKhasKiraPingat] = useState(false);

  // Edit Rekod Inline
  const [editId, setEditId] = useState<string | null>(null);
  const [editNo, setEditNo] = useState('');
  const [editNilai, setEditNilai] = useState('');
  const [editPemegang, setEditPemegang] = useState('');
  const [editTahun, setEditTahun] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ jenis: 'ok' | 'ralat'; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/acara', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setStatusDaftar(json.kejohanan.status_pendaftaran);
      setAcaraList(json.acaraList || []);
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

  const toggleKategori = (kat: string) => {
    setKategoriDipilih((prev) =>
      prev.includes(kat) ? prev.filter((k) => k !== kat) : [...prev, kat]
    );
  };

  const toggleKodAcara = (kod: string) => {
    setKodAcaraDipilih((prev) =>
      prev.includes(kod) ? prev.filter((k) => k !== kod) : [...prev, kod]
    );
  };

  const pilihPratetap = (jenis: 'smk' | 'sk') => {
    if (jenis === 'smk') {
      setKategoriDipilih(['L18', 'P18', 'L15', 'P15']);
      setKodAcaraDipilih([
        '100M',
        '200M',
        '400M',
        '800M',
        '1500M',
        '100MH',
        '110MH',
        '200MH',
        '400MH',
        '4X100M',
        '4X400M',
        'LJ',
        'LK',
        'LT',
        'LP',
        'LC',
        'RL',
      ]);
    } else {
      setKategoriDipilih(['L12', 'P12']);
      setKodAcaraDipilih(['100M', '200M', '80MH', '4X100M', '4X200M', 'LJ', 'LT', 'LP']);
    }
  };

  const handleTukarStatusDaftar = async () => {
    const statusBaharu = statusDaftar === 'buka' ? 'tutup' : 'buka';
    setSedangProses(true);
    const res = await fetch('/api/admin/acara', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tukar_status_pendaftaran',
        statusBaharu,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setStatusDaftar(statusBaharu);
      setNotis({ jenis: 'ok', teks: json.mesej });
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  const handleJanaPukal = async () => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/acara', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'jana_pukal_mssm',
        kodAcaraDipilih,
        kategoriDipilih,
        peringkatPusingan: pusinganJana,
        nomborMula,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ jenis: 'ok', teks: json.mesej });
      await muatData(pin);
      setTab('senarai');
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  const handleTambahKhas = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    const res = await fetch('/api/admin/acara', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tambah_acara_khas',
        noAcara: khasNo,
        namaAcara: khasNama,
        kategori: khasKategori,
        peringkatPusingan: khasPusingan,
        enjinAcara: khasEnjin,
        unit: khasUnit,
        kiraPingat: khasKiraPingat,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ jenis: 'ok', teks: json.mesej });
      setKhasNama('');
      setKhasNo(String((parseInt(khasNo, 10) || 501) + 1));
      await muatData(pin);
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  const mulaEditRekod = (a: AcaraRow) => {
    setEditId(a.id);
    setEditNo(a.no_acara);
    setEditNilai(a.rekod_nilai || '');
    setEditPemegang(a.rekod_pemegang || '');
    setEditTahun(a.rekod_tahun ? String(a.rekod_tahun) : '');
  };

  const simpanEditRekod = async (acaraId: string) => {
    setSedangProses(true);
    const res = await fetch('/api/admin/acara', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'kemaskini_rekod',
        acaraId,
        noAcara: editNo,
        rekodNilai: editNilai,
        rekodPemegang: editPemegang,
        rekodTahun: editTahun,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setEditId(null);
      setNotis({ jenis: 'ok', teks: json.mesej });
      await muatData(pin);
    }
  };

  const handlePadamAcara = async (acaraId: string) => {
    if (!confirm('Padam acara ini daripada kejohanan?')) return;
    await fetch('/api/admin/acara', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_acara', acaraId }),
    });
    await muatData(pin);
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
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Penjana Acara KOM / MSSM</h1>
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
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
          >
            Buka Penjana Acara
          </button>

          <div className="flex justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
            <Link href="/admin" className="hover:text-amber-300">
              ← Bilik Kawalan Admin
            </Link>
            <Link href="/daftar" className="hover:text-amber-300">
              Portal Daftar →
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
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" /> Pengurusan Acara & Rekod Kejohanan
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Suis Buka / Kunci Pendaftaran */}
            <button
              onClick={handleTukarStatusDaftar}
              disabled={sedangProses}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border transition ${
                statusDaftar === 'buka'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-red-500/20 border-red-400 text-red-300 hover:bg-red-500/30'
              }`}
            >
              {statusDaftar === 'buka' ? (
                <>
                  <Unlock className="w-3.5 h-3.5" /> Pendaftaran: BUKA (Klik untuk Kunci)
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" /> Pendaftaran: TUTUP (Klik untuk Buka)
                </>
              )}
            </button>

            <Link
              href="/daftar"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
            >
              <Users className="w-3.5 h-3.5" /> Portal /daftar
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Admin Utama
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-5">
        {notis && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-bold flex items-center gap-2 border ${
              notis.jenis === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {notis.jenis === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {notis.teks}
          </div>
        )}

        {/* Tab Navigasi */}
        <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setTab('penjana')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'penjana' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" /> Penjana 1-Klik KOM/MSSM
          </button>
          <button
            onClick={() => setTab('khas')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'khas' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> Acara Khas / Sukantara
          </button>
          <button
            onClick={() => setTab('senarai')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'senarai' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ListChecks className="w-4 h-4" /> Senarai Acara ({acaraList.length})
          </button>
        </div>

        {/* TAB 1: PENJANA 1-KLIK KOM/MSSM */}
        {tab === 'penjana' && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <h2 className="text-base font-black text-white">
                  Templat Piawai Olahraga KOM / MSSM
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Setiap acara yang dijana terus dipautkan dengan Buku Poket Hakim (spesifikasi pagar, berat peluru/cakera/lembing & kod WA TR).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => pilihPratetap('smk')}
                  className="px-3 py-1.5 rounded-lg bg-blue-600/20 border border-blue-500/50 text-blue-300 text-xs font-bold hover:bg-blue-600/30"
                >
                  Pratetap SMK (U18 & U15)
                </button>
                <button
                  type="button"
                  onClick={() => pilihPratetap('sk')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/50 text-emerald-300 text-xs font-bold hover:bg-emerald-600/30"
                >
                  Pratetap SK (U12)
                </button>
              </div>
            </div>

            {/* Pilih Kategori Umur */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                1. Pilih Kategori Umur Terlibat
              </label>
              <div className="flex flex-wrap gap-2">
                {SEMUA_KATEGORI.map((kat) => {
                  const aktif = kategoriDipilih.includes(kat);
                  return (
                    <button
                      key={kat}
                      type="button"
                      onClick={() => toggleKategori(kat)}
                      className={`px-4 py-2 rounded-xl text-xs font-black border transition ${
                        aktif
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {kat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pilih Senarai Acara */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                2. Tandakan Acara Dipertandingkan ({kodAcaraDipilih.length} dipilih)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {PUSTAKA_ACARA_MSSM.map((ac) => {
                  const aktif = kodAcaraDipilih.includes(ac.kod);
                  return (
                    <button
                      key={ac.kod}
                      type="button"
                      onClick={() => toggleKodAcara(ac.kod)}
                      className={`text-left p-3 rounded-xl border transition ${
                        aktif
                          ? 'bg-blue-950/60 border-amber-400 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs sm:text-sm">{ac.nama_acara}</span>
                        <span className="text-[10px] font-mono text-amber-300">{ac.kumpulan}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        Layak: {ac.kategori_layak.join(', ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tetapan Pusingan & Nombor Acara */}
            <div className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-slate-800 items-end">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Peringkat Pusingan
                </label>
                <select
                  value={pusinganJana}
                  onChange={(e) => setPusinganJana(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="Akhir">Akhir Terus (Timed Finals)</option>
                  <option value="Saringan">Saringan</option>
                  <option value="Separuh Akhir">Separuh Akhir</option>
                  <option value="Sukantara">Sukantara</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nombor Acara Bermula
                </label>
                <input
                  type="number"
                  value={nomborMula}
                  onChange={(e) => setNomborMula(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <button
                type="button"
                disabled={sedangProses}
                onClick={handleJanaPukal}
                className="py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4" />
                {sedangProses ? 'Menjana...' : 'Jana Semua Acara 1-Klik'}
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: ACARA KHAS / SUKANTARA */}
        {tab === 'khas' && (
          <form
            onSubmit={handleTambahKhas}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-5 max-w-2xl space-y-4"
          >
            <h2 className="text-base font-black text-white">
              Tambah Acara Tradisi Sekolah / Jemputan / Sukantara
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">No. Acara</label>
                <input
                  type="text"
                  value={khasNo}
                  onChange={(e) => setKhasNo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Kategori</label>
                <input
                  type="text"
                  value={khasKategori}
                  onChange={(e) => setKhasKategori(e.target.value)}
                  placeholder="cth: TERBUKA / GURU / L18"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Nama Acara Khas</label>
              <input
                type="text"
                value={khasNama}
                onChange={(e) => setKhasNama(e.target.value)}
                placeholder="cth: Perbarisan Rumah Sukan / Hiasan Khemah / Tarik Tali / 4x100m PIBG"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Enjin Input Hakim</label>
                <select
                  value={khasEnjin}
                  onChange={(e) => {
                    const v = e.target.value;
                    setKhasEnjin(v);
                    setKhasUnit(
                      v === 'markah_juri'
                        ? 'mata'
                        : v.startsWith('balapan')
                          ? 'saat'
                          : 'meter'
                    );
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="markah_juri">Markah Juri / Mata Terus</option>
                  <option value="balapan_berpasukan">Balapan Berpasukan</option>
                  <option value="balapan_individu">Balapan Individu</option>
                  <option value="padang_jarak">Padang Jarak</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Pusingan</label>
                <select
                  value={khasPusingan}
                  onChange={(e) => setKhasPusingan(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="Akhir">Akhir</option>
                  <option value="Sukantara">Sukantara</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={khasKiraPingat}
                    onChange={(e) => setKhasKiraPingat(e.target.checked)}
                    className="accent-amber-400 w-4 h-4"
                  />
                  Kira dalam Pungutan Pingat
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={sedangProses}
              className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
            >
              Simpan Acara Khas
            </button>
          </form>
        )}

        {/* TAB 3: SENARAI ACARA & KEMAS KINI REKOD KEJOHANAN */}
        {tab === 'senarai' && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-950/70 text-slate-400 uppercase text-xs border-b border-slate-800">
                    <th className="py-3 px-4">No.</th>
                    <th className="py-3 px-4">Acara & Kategori</th>
                    <th className="py-3 px-4">Pusingan</th>
                    <th className="py-3 px-4">Rekod Kejohanan (Untuk Auto-Kesan)</th>
                    <th className="py-3 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {acaraList.map((a) => {
                    const sedangEdit = editId === a.id;
                    return (
                      <tr key={a.id} className="hover:bg-slate-800/30">
                        <td className="py-3 px-4 font-mono font-bold text-amber-300">
                          {sedangEdit ? (
                            <input
                              value={editNo}
                              onChange={(e) => setEditNo(e.target.value)}
                              className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs"
                            />
                          ) : (
                            a.no_acara
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white">
                            {a.nama_acara} ({a.kategori})
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {a.enjin_acara} • {a.kira_pingat ? 'Pingat Rasmi' : 'Bukan Pingat'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-300">{a.peringkat_pusingan}</td>
                        <td className="py-3 px-4">
                          {sedangEdit ? (
                            <div className="flex flex-wrap gap-1.5">
                              <input
                                type="number"
                                step="0.01"
                                value={editNilai}
                                onChange={(e) => setEditNilai(e.target.value)}
                                placeholder={`Nilai (${a.unit})`}
                                className="w-24 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs"
                              />
                              <input
                                type="text"
                                value={editPemegang}
                                onChange={(e) => setEditPemegang(e.target.value)}
                                placeholder="Nama Pemegang"
                                className="w-36 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs"
                              />
                              <input
                                type="number"
                                value={editTahun}
                                onChange={(e) => setEditTahun(e.target.value)}
                                placeholder="Tahun"
                                className="w-20 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs"
                              />
                            </div>
                          ) : a.rekod_nilai ? (
                            <div>
                              <span className="font-black text-amber-300">
                                {Number(a.rekod_nilai).toFixed(2)}
                                {a.unit === 'saat' ? 's' : a.unit === 'meter' ? 'm' : ''}
                              </span>{' '}
                              <span className="text-xs text-slate-400">
                                ({a.rekod_pemegang || '-'}, {a.rekod_tahun || '-'})
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-500 text-xs italic">Belum ditetapkan</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          {sedangEdit ? (
                            <button
                              onClick={() => simpanEditRekod(a.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs"
                            >
                              <Save className="w-3.5 h-3.5" /> Simpan
                            </button>
                          ) : (
                            <button
                              onClick={() => mulaEditRekod(a)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                            >
                              Edit Rekod
                            </button>
                          )}
                          <button
                            onClick={() => handlePadamAcara(a.id)}
                            className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400 align-middle"
                            title="Padam acara"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}