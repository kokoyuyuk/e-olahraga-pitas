'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Shield,
  Package,
  ArrowUpRight,
  ArrowDownLeft,
  ClipboardList,
  UserCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Award,
  Home,
  RefreshCw,
  CheckCheck,
  User,
} from 'lucide-react';

interface KorProfil {
  id: string;
  kod_kor: string;
  nama_penuh: string;
  sekolah_kelas: string;
  unit_beruniform: string;
  unit_tugas: string;
  stesen_tetap: string;
  hadir_checkin: boolean;
  masa_checkin: string | null;
  jam_khidmat: string | number;
}

interface AsetStok {
  id: string;
  kod_aset: string;
  nama_peralatan: string;
  kategori_alat: string;
  kuantiti_jumlah: number;
  kuantiti_keluar: number;
  kuantiti_rosak: number;
}

interface PinjamanAktif {
  id: string;
  kod_aset: string;
  nama_peralatan: string;
  nama_peminjam: string;
  nama_kor_pengambil: string | null;
  diarahkan_oleh_pegawai: string | null;
  stesen_lokasi: string;
  kuantiti_ambil: number;
  masa_keluar: string;
}

interface TugasAktif {
  id: string;
  tajuk_tugas: string;
  lokasi_stesen: string;
  diarahkan_oleh: string;
  keutamaan: 'segera' | 'biasa';
  status_tugas: 'menunggu' | 'sedang_jalan';
  diambil_oleh_nama: string | null;
}

function PortalKorContent() {
  const searchParams = useSearchParams();
  const kod = searchParams.get('kod') || 'demo-pitas';

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [korList, setKorList] = useState<KorProfil[]>([]);
  const [asetList, setAsetList] = useState<AsetStok[]>([]);
  const [pinjamanAktif, setPinjamanAktif] = useState<PinjamanAktif[]>([]);
  const [tugasanAktif, setTugasanAktif] = useState<TugasAktif[]>([]);

  // Identiti aktif KOR & PIN Harian (disimpan sementara dalam pelayar telefon)
  const [korAktifId, setKorAktifId] = useState('');
  const [pinHarian, setPinHarian] = useState('');
  const [tab, setTab] = useState<'peralatan' | 'tugas' | 'kehadiran'>('peralatan');

  // Borang Ambil Peralatan
  const [asetId, setAsetId] = useState('');
  const [diarahkanOlehPegawai, setDiarahkanOlehPegawai] = useState('');
  const [stesenLokasi, setStesenLokasi] = useState('');
  const [kuantitiAmbil, setKuantitiAmbil] = useState(1);

  // Panel Pulang Peralatan
  const [pulangId, setPulangId] = useState<string | null>(null);
  const [qtyRosak, setQtyRosak] = useState(0);
  const [catatanPulang, setCatatanPulang] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatData = useCallback(async () => {
    const res = await fetch(`/api/kor?kod=${encodeURIComponent(kod)}`, { cache: 'no-store' });
    if (!res.ok) return;
    const json = await res.json();
    setNamaKejohanan(json.kejohanan?.nama_kejohanan || '');
    setKorList(json.korList || []);
    setAsetList(json.asetList || []);
    setPinjamanAktif(json.pinjamanAktif || []);
    setTugasanAktif(json.tugasanAktif || []);
  }, [kod]);

  useEffect(() => {
    muatData();
    try {
      const savedKor = window.localStorage.getItem(`eolahraga_kor_id_${kod}`);
      const savedPin = window.sessionStorage.getItem(`eolahraga_kor_pin_${kod}`);
      if (savedKor) setKorAktifId(savedKor);
      if (savedPin) setPinHarian(savedPin);
    } catch {
      // Abaikan jika storan disekat
    }
  }, [kod, muatData]);

  const pilihKor = (id: string) => {
    setKorAktifId(id);
    try {
      window.localStorage.setItem(`eolahraga_kor_id_${kod}`, id);
    } catch {
      // Abaikan
    }
  };

  const ubahPin = (val: string) => {
    setPinHarian(val);
    try {
      window.sessionStorage.setItem(`eolahraga_kor_pin_${kod}`, val);
    } catch {
      // Abaikan
    }
  };

  const korAktif = korList.find((k) => k.id === korAktifId) || null;

  const hantarOperasi = async (payload: Record<string, unknown>) => {
    if (!korAktifId) {
      setNotis({ ok: false, teks: 'Sila pilih nama anda pada kotak Profil KOR di bahagian atas dahulu.' });
      return false;
    }
    if (!pinHarian.trim()) {
      setNotis({ ok: false, teks: 'Sila masukkan 4-digit PIN Harian daripada Guru Penasihat / Stor.' });
      return false;
    }

    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/kor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod, pinHarian, korId: korAktifId, ...payload }),
    });
    const json = await res.json();
    setSedangProses(false);

    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatData();
      return true;
    } else {
      setNotis({ ok: false, teks: json.error || 'Operasi gagal.' });
      return false;
    }
  };

  const handleAmbilAlat = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await hantarOperasi({
      action: 'kor_keluar_alat',
      asetId,
      diarahkanOlehPegawai,
      stesenLokasi,
      kuantitiAmbil,
    });
    if (ok) {
      setAsetId('');
      setKuantitiAmbil(1);
    }
  };

  const handlePulangAlat = async (pinjamanId: string) => {
    const ok = await hantarOperasi({
      action: 'kor_pulang_alat',
      pinjamanId,
      kuantitiHilangRosak: qtyRosak,
      catatanPulangan: catatanPulang,
    });
    if (ok) {
      setPulangId(null);
      setQtyRosak(0);
      setCatatanPulang('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="bg-gradient-to-r from-slate-900 via-cyan-950/70 to-slate-900 border-b border-cyan-500/30 px-4 py-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-cyan-400 text-xs font-extrabold uppercase tracking-wider">
              <Shield className="w-4 h-4" /> Portal Operasi Lapangan KOR & Peralatan
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg font-black text-white mt-0.5">
              {namaKejohanan || 'Pasukan KOR Kejohanan'}
            </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={muatData}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700"
              title="Segarkan data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href={`/sijil/${encodeURIComponent(kod)}`}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold"
            >
              <Award className="w-3.5 h-3.5" /> e-Sijil
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-5 space-y-5">
        {/* KAD IDENTITI KOR & PIN HARIAN */}
        <section className="rounded-2xl bg-slate-900 border border-cyan-500/40 p-4 space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black text-cyan-300 uppercase mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> 1. Pilih Nama Anda (Profil KOR)
              </label>
              <select
                value={korAktifId}
                onChange={(e) => pilihKor(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm font-bold text-white"
              >
                <option value="">-- Pilih Nama Ahli KOR --</option>
                {korList.map((k) => (
                  <option key={k.id} value={k.id}>
                    [{k.kod_kor}] {k.nama_penuh} — {k.unit_tugas}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black text-amber-300 uppercase mb-1 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" /> 2. PIN Harian Stor
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pinHarian}
                onChange={(e) => ubahPin(e.target.value)}
                placeholder="4-digit PIN"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono tracking-widest text-amber-300"
              />
            </div>
          </div>

          {korAktif && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
              <span className="text-slate-300">
                <strong className="text-white">{korAktif.unit_beruniform}</strong> •{' '}
                {korAktif.sekolah_kelas} • Stesen: {korAktif.stesen_tetap}
              </span>
              {korAktif.hadir_checkin ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px]">
                  ✓ HADIR PAJSK ({korAktif.jam_khidmat} JAM)
                </span>
              ) : (
                <button
                  type="button"
                  disabled={sedangProses}
                  onClick={() => hantarOperasi({ action: 'lapor_diri' })}
                  className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px]"
                >
                  Klik Lapor Diri Sekarang
                </button>
              )}
            </div>
          )}
        </section>

        {/* Notifikasi */}
        {notis && (
          <div
            className={`rounded-2xl px-4 py-3.5 text-xs sm:text-sm font-bold flex items-center gap-2 border ${
              notis.ok
                ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                : 'bg-red-500/15 border-red-400 text-red-200'
            }`}
          >
            {notis.ok ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span>{notis.teks}</span>
          </div>
        )}

        {/* 3 TAB UTAMA LAPANGAN */}
        <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setTab('peralatan')}
            className={`py-2.5 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 ${
              tab === 'peralatan' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Package className="w-4 h-4" /> Alatan Stor ({pinjamanAktif.length})
          </button>
          <button
            onClick={() => setTab('tugas')}
            className={`py-2.5 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 ${
              tab === 'tugas' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-4 h-4" /> Arahan ({tugasanAktif.length})
          </button>
          <button
            onClick={() => setTab('kehadiran')}
            className={`py-2.5 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 ${
              tab === 'kehadiran'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Lapor Diri
          </button>
        </div>

        {/* TAB 1: AMBIL & PULANG PERALATAN BAGI PIHAK PEGAWAI */}
        {tab === 'peralatan' && (
          <div className="space-y-5">
            <form
              onSubmit={handleAmbilAlat}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-blue-400 font-black text-sm">
                <ArrowUpRight className="w-4 h-4" /> Ambil Peralatan dari Stor (Arahan Pegawai)
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Pilih Peralatan (Baki Semasa di Stor)
                </label>
                <select
                  value={asetId}
                  onChange={(e) => setAsetId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm"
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

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-amber-300 mb-1">
                    Atas Arahan Pegawai / Hakim Mana?
                  </label>
                  <input
                    type="text"
                    value={diarahkanOlehPegawai}
                    onChange={(e) => setDiarahkanOlehPegawai(e.target.value)}
                    placeholder="cth: Cikgu Ronalluis / Ketua Pelepas"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Stesen Tujuan
                    </label>
                    <input
                      type="text"
                      value={stesenLokasi}
                      onChange={(e) => setStesenLokasi(e.target.value)}
                      placeholder="cth: Lompat Jauh"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Unit</label>
                    <input
                      type="number"
                      min={1}
                      value={kuantitiAmbil}
                      onChange={(e) => setKuantitiAmbil(Number(e.target.value))}
                      className="w-full px-2 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-center"
                      required
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={sedangProses}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5"
              >
                <ArrowUpRight className="w-4 h-4" /> Sahkan Pengambilan Peralatan
              </button>
            </form>

            {/* Senarai Alatan Sedang di Padang (Untuk Dipulangkan oleh KOR) */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h2 className="text-sm font-black text-amber-300 uppercase">
                Peralatan Sedang di Padang ({pinjamanAktif.length} Rekod Aktif)
              </h2>

              {pinjamanAktif.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Semua peralatan berada di dalam stor. Tiada rekod aktif di padang.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {pinjamanAktif.map((p) => {
                    const bukaPulang = pulangId === p.id;
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl bg-slate-950/80 border border-amber-500/35 p-3.5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5 flex-1 min-w-0">
                            <div className="text-sm font-black text-white">
                              [{p.kod_aset}] {p.nama_peralatan}{' '}
                              <span className="text-amber-300">({p.kuantiti_ambil} unit)</span>
                            </div>
                            <div className="text-xs text-slate-300">
                              Stesen: <strong className="text-cyan-300">{p.stesen_lokasi}</strong> •{' '}
                              {p.nama_peminjam}
                            </div>
                          </div>
                          {!bukaPulang && (
                            <button
                              type="button"
                              onClick={() => {
                                setPulangId(p.id);
                                setQtyRosak(0);
                                setCatatanPulang('');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0"
                            >
                              <ArrowDownLeft className="w-4 h-4" /> Pulangkan ke Stor
                            </button>
                          )}
                        </div>

                        {bukaPulang && (
                          <div className="rounded-xl bg-slate-900 border border-emerald-500/40 p-3 space-y-2.5">
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-red-300 mb-1">
                                  Rosak/Hilang
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={p.kuantiti_ambil}
                                  value={qtyRosak}
                                  onChange={(e) => setQtyRosak(Number(e.target.value))}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold"
                                />
                              </div>
                              <div className="col-span-2">
                                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                                  Catatan Pemulangan (Pilihan)
                                </label>
                                <input
                                  type="text"
                                  value={catatanPulang}
                                  onChange={(e) => setCatatanPulang(e.target.value)}
                                  placeholder="cth: Semua lengkap & bersih"
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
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
                                onClick={() => handlePulangAlat(p.id)}
                                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                              >
                                Sahkan Pulang ({p.kuantiti_ambil - qtyRosak} Baik)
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
          </div>
        )}

        {/* TAB 2: PAPAN ARAHAN TUGAS SEGERA (DISPATCH) */}
        {tab === 'tugas' && (
          <section className="space-y-3">
            {tugasanAktif.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
                Tiada arahan tugasan tertunggak buat masa ini. Syabas pasukan KOR!
              </div>
            ) : (
              tugasanAktif.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${
                    t.keutamaan === 'segera'
                      ? 'bg-red-500/10 border-red-500/50'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {t.keutamaan === 'segera' && (
                        <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black">
                          🔴 SEGERA
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-[10px] font-black">
                        {t.lokasi_stesen}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Arahan: {t.diarahkan_oleh}
                      </span>
                    </div>
                    <div className="text-base font-black text-white">{t.tajuk_tugas}</div>
                    {t.diambil_oleh_nama && (
                      <div className="text-xs font-bold text-cyan-300">
                        Sedang diuruskan oleh: {t.diambil_oleh_nama}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {t.status_tugas === 'menunggu' ? (
                      <button
                        type="button"
                        disabled={sedangProses}
                        onClick={() => hantarOperasi({ action: 'ambil_tugas', tugasId: t.id })}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
                      >
                        Saya Ambil Tugas
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={sedangProses}
                        onClick={() => hantarOperasi({ action: 'selesai_tugas', tugasId: t.id })}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                      >
                        <CheckCheck className="w-4 h-4" /> Tandakan Selesai ✓
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 3: KEHADIRAN & REKOD PAJSK */}
        {tab === 'kehadiran' && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-black text-emerald-400 uppercase">
              Pengesahan Kehadiran & Rekod Khidmat Bakti PAJSK
            </h2>
            {!korAktif ? (
              <p className="text-xs text-slate-400">
                Sila pilih nama anda pada kotak <strong>Profil KOR</strong> di bahagian paling atas.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1 text-xs">
                  <div className="text-base font-black text-white">
                    [{korAktif.kod_kor}] {korAktif.nama_penuh}
                  </div>
                  <div className="text-slate-300">
                    {korAktif.sekolah_kelas} • {korAktif.unit_beruniform}
                  </div>
                  <div className="text-cyan-300 font-bold">
                    Unit Tugas: {korAktif.unit_tugas} ({korAktif.stesen_tetap})
                  </div>
                  <div className="text-amber-300 font-bold">
                    Jumlah Jam Khidmat PAJSK: {korAktif.jam_khidmat} Jam
                  </div>
                </div>

                {korAktif.hadir_checkin ? (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400 p-4 text-center space-y-1">
                    <div className="text-sm font-black text-emerald-300">
                      ✓ KEHADIRAN ANDA TELAH DISAHKAN
                    </div>
                    <p className="text-xs text-slate-300">
                      Selepas kejohanan tamat, anda boleh memuat turun e-Sijil Khidmat Bakti di
                      portal e-Sijil.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={sedangProses}
                    onClick={() => hantarOperasi({ action: 'lapor_diri' })}
                    className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
                  >
                    Sahkan Lapor Diri KOR Hari Ini
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default function PortalKorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan portal operasi pasukan KOR...
        </div>
      }
    >
      <PortalKorContent />
    </Suspense>
  );
}