'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  FileSpreadsheet,
  ClipboardList,
  Printer,
  Lock,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Tv,
  QrCode,
} from 'lucide-react';
import { semakNoKpMssm } from '@/lib/olahragaUtils';

interface SesiKontinjen {
  kontinjen_id: string;
  kod_kontinjen: string;
  nama_kontinjen: string;
  warna_hex: string;
  kejohanan_id: string;
  nama_kejohanan: string;
  kod_url: string;
  peringkat: 'sekolah' | 'mssd' | 'mssn';
  penganjur: string;
  lokasi: string | null;
  status_pendaftaran: 'buka' | 'tutup' | 'selesai';
  had_acara_individu: number;
  had_acara_pasukan: number;
}

interface AtletItem {
  id: string;
  no_kp: string;
  nama_penuh: string;
  jantina: 'L' | 'P';
  kategori: string;
  kelas_atau_sekolah: string | null;
  no_bib: string | null;
  kod_qr: string | null;
}

interface AcaraItem {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  enjin_acara: string;
  kira_pingat: boolean;
}

interface PendaftaranItem {
  id: string;
  acara_id: string;
  atlet_id: string;
}

export default function PortalDaftarPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sesi, setSesi] = useState<SesiKontinjen | null>(null);
  const [tahunKejohanan, setTahunKejohanan] = useState(2027);
  const [ralatLogin, setRalatLogin] = useState('');

  const [atletList, setAtletList] = useState<AtletItem[]>([]);
  const [acaraList, setAcaraList] = useState<AcaraItem[]>([]);
  const [pendaftaranList, setPendaftaranList] = useState<PendaftaranItem[]>([]);

  const [tab, setTab] = useState<'atlet' | 'acara' | 'borang'>('atlet');

  // Borang Daftar Atlet
  const [namaPenuh, setNamaPenuh] = useState('');
  const [noKp, setNoKp] = useState('');
  const [kelasAtauSekolah, setKelasAtauSekolah] = useState('');
  const [noBib, setNoBib] = useState('');
  const [kodQr, setKodQr] = useState('');
  const [teksPukal, setTeksPukal] = useState('');

  // Agihan Acara
  const [atletDipilihId, setAtletDipilihId] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ jenis: 'ok' | 'ralat'; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setSesi(json.sesi);
      setTahunKejohanan(json.tahunKejohanan || 2027);
      setAtletList(json.atletList || []);
      setAcaraList(json.acaraList || []);
      setPendaftaranList(json.pendaftaranList || []);
      setAtletDipilihId((prev) => prev || json.atletList?.[0]?.id || '');
      return true;
    },
    [kodUrl]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalatLogin('');
    const ok = await muatData(pin);
    if (!ok) {
      setRalatLogin('Kod kejohanan atau PIN Pengurus Kontinjen tidak sah.');
    }
  };

  // Pratinjau penyahkod No. KP masa nyata
  const pratinjauKp = useMemo(() => {
    if (!noKp.trim()) return null;
    return semakNoKpMssm(noKp, tahunKejohanan);
  }, [noKp, tahunKejohanan]);

  const atletAktif = useMemo(
    () => atletList.find((a) => a.id === atletDipilihId) || null,
    [atletList, atletDipilihId]
  );

  const acaraLayakAtlet = useMemo(() => {
    if (!atletAktif) return [];
    return acaraList.filter(
      (ac) => ac.kategori === atletAktif.kategori || ac.kategori === 'TERBUKA'
    );
  }, [acaraList, atletAktif]);

  const kiraanKuotaAtlet = useMemo(() => {
    if (!atletAktif) return { individu: 0, pasukan: 0 };
    const acaraIds = new Set(
      pendaftaranList.filter((p) => p.atlet_id === atletAktif.id).map((p) => p.acara_id)
    );
    let individu = 0;
    let pasukan = 0;
    for (const ac of acaraList) {
      if (!acaraIds.has(ac.id) || !ac.kira_pingat || ac.peringkat_pusingan === 'Sukantara') continue;
      if (['balapan_individu', 'padang_jarak', 'padang_tinggi'].includes(ac.enjin_acara)) {
        individu++;
      } else if (ac.enjin_acara === 'balapan_berpasukan') {
        pasukan++;
      }
    }
    return { individu, pasukan };
  }, [atletAktif, pendaftaranList, acaraList]);

  const handleDaftarAtlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/daftar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'daftar_atlet',
        namaPenuh,
        noKp,
        kelasAtauSekolah,
        noBib,
        kodQr,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ jenis: 'ok', teks: json.mesej });
      setNamaPenuh('');
      setNoKp('');
      setNoBib('');
      setKodQr('');
      await muatData(pin);
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  const handleImportPukal = async () => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/daftar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'import_pukal_atlet', teksPukal }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ jenis: 'ok', teks: json.mesej });
      setTeksPukal('');
      await muatData(pin);
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  const handlePadamAtlet = async (atletId: string) => {
    if (!confirm('Padam atlet ini beserta semua penyertaan acaranya?')) return;
    const res = await fetch('/api/daftar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_atlet', atletId }),
    });
    const json = await res.json();
    if (res.ok) {
      setNotis({ jenis: 'ok', teks: json.mesej });
      await muatData(pin);
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  const handleToggleAcara = async (acaraId: string) => {
    if (!atletAktif) return;
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/daftar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'toggle_acara_atlet',
        atletId: atletAktif.id,
        acaraId,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ jenis: 'ok', teks: json.mesej });
      await muatData(pin);
    } else {
      setNotis({ jenis: 'ralat', teks: json.error });
    }
  };

  // SKRIN LOG MASUK PENGURUS PASUKAN / KETUA RUMAH SUKAN
  if (!sesi) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-400/40 flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <h1 className="text-xl font-black">Portal Pendaftaran Kontinjen</h1>
            <p className="text-xs text-slate-400 mt-1">
              Log masuk Ketua Rumah Sukan / Pengurus Pasukan Sekolah
            </p>
            <div className="mt-2 text-[11px] bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-300">
              PIN Demo: <span className="text-amber-300 font-mono">1001</span> (SMK Pinggan-Pinggan) •{' '}
              <span className="text-amber-300 font-mono">1002</span> (SMK Pitas)
            </div>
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
              <label className="block text-xs font-bold text-slate-300 mb-1">
                PIN Pengurus Pasukan
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="cth: 1001"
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
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm transition"
          >
            Buka Portal Pasukan
          </button>

          <div className="flex justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
            <Link href={`/live/${kodUrl}`} className="hover:text-amber-300">
              ← Portal Live
            </Link>
            <Link href="/admin/acara" className="hover:text-amber-300">
              Admin Acara →
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const pendaftaranDibuka = sesi.status_pendaftaran === 'buka';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:text-black print:pb-0">
      {/* Header (Disembunyikan semasa cetak M01/R01) */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-blue-500/30 px-4 py-4 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="w-4 h-10 rounded-full shrink-0"
              style={{ backgroundColor: sesi.warna_hex }}
            />
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                [{sesi.kod_kontinjen}] {sesi.nama_kontinjen}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg font-black text-white">{sesi.nama_kejohanan}</h1>
            </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1.5 rounded-lg text-xs font-black border ${
                pendaftaranDibuka
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-red-500/20 border-red-400 text-red-300'
              }`}
            >
              {pendaftaranDibuka ? 'PENDAFTARAN DIBUKA' : 'PENDAFTARAN DIKUNCI'}
            </span>
            <Link
              href={`/live/${sesi.kod_url}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Tv className="w-3.5 h-3.5 text-amber-400" /> Live
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-5 space-y-5 print:max-w-none print:m-0 print:p-0">
        {/* Amaran Jika Pendaftaran Dikunci */}
        {!pendaftaranDibuka && (
          <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-4 py-3 text-xs sm:text-sm text-red-200 flex items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2 font-bold">
              <Lock className="w-4 h-4 shrink-0" />
              Portal pendaftaran kini dalam mod BACA SAHAJA (dikunci oleh Urus Setia). Anda masih boleh mencetak Borang M01/R01.
            </div>
            <Link
              href="/admin/acara"
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold shrink-0"
            >
              Buka di Admin
            </Link>
          </div>
        )}

        {/* Notifikasi */}
        {notis && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border print:hidden ${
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
        <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 print:hidden">
          <button
            onClick={() => setTab('atlet')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'atlet' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" /> 1. Daftar Atlet ({atletList.length})
          </button>
          <button
            onClick={() => setTab('acara')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'acara' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-4 h-4" /> 2. Agihan Acara (Had {sesi.had_acara_individu}+{sesi.had_acara_pasukan})
          </button>
          <button
            onClick={() => setTab('borang')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'borang' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Printer className="w-4 h-4" /> 3. Cetak Borang M01/R01
          </button>
        </div>

        {/* TAB 1: DAFTAR ATLET & IMPORT PUKAL APDM */}
        {tab === 'atlet' && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Borang Individu */}
            <form
              onSubmit={handleDaftarAtlet}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 h-fit"
            >
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-400" /> Pendaftaran Atlet Baharu
              </h2>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Penuh (Seperti dalam KP / APDM)
                </label>
                <input
                  type="text"
                  value={namaPenuh}
                  onChange={(e) => setNamaPenuh(e.target.value)}
                  placeholder="cth: MUHAMMAD AIMAN BIN HAKIM"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm uppercase"
                  required
                  disabled={!pendaftaranDibuka}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  No. Kad Pengenalan (12 Digit) — Auto-Sahkan Kategori Umur {tahunKejohanan}
                </label>
                <input
                  type="text"
                  value={noKp}
                  onChange={(e) => setNoKp(e.target.value)}
                  placeholder="cth: 120514120331 atau 120514-12-0331"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                  required
                  disabled={!pendaftaranDibuka}
                />
                {pratinjauKp && (
                  <p
                    className={`text-xs mt-1.5 font-bold ${
                      pratinjauKp.sah ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {pratinjauKp.mesej}
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Kelas / Sekolah (Pilihan)
                  </label>
                  <input
                    type="text"
                    value={kelasAtauSekolah}
                    onChange={(e) => setKelasAtauSekolah(e.target.value)}
                    placeholder={sesi.nama_kontinjen}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                    disabled={!pendaftaranDibuka}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    No. Bib (Kosong = Auto-Jana)
                  </label>
                  <input
                    type="text"
                    value={noBib}
                    onChange={(e) => setNoBib(e.target.value)}
                    placeholder={`cth: ${sesi.kod_kontinjen}-05`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                    disabled={!pendaftaranDibuka}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-amber-400" /> Kod Gelang QR Tyvek (Pilihan)
                </label>
                <input
                  type="text"
                  value={kodQr}
                  onChange={(e) => setKodQr(e.target.value)}
                  placeholder="Imbas atau taip kod gelang QR jika sudah diagih"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                  disabled={!pendaftaranDibuka}
                />
              </div>

              <button
                type="submit"
                disabled={sedangProses || !pendaftaranDibuka}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black text-sm transition"
              >
                Daftar Atlet ke Kontinjen
              </button>
            </form>

            {/* Import Pukal APDM / Excel */}
            <div className="space-y-5">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <h2 className="text-base font-black text-emerald-400 flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5" /> Import Pukal (Tampal dari Excel / APDM)
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Salin lajur <span className="text-white font-bold">Nama, No. KP, Kelas</span> dari
                  Excel atau APDM dan tampal terus di bawah (satu baris seorang atlet). Sistem akan
                  menjana kategori umur & nombor bib secara automatik.
                </p>
                <textarea
                  rows={5}
                  value={teksPukal}
                  onChange={(e) => setTeksPukal(e.target.value)}
                  placeholder={`Contoh:\nSITI AISYAH BINTI ALI, 120315120442, 3 BESTARI\nJASON ANAK PETER, 090821120511, 5 AMANAH`}
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                  disabled={!pendaftaranDibuka}
                />
                <button
                  type="button"
                  disabled={sedangProses || !pendaftaranDibuka || !teksPukal.trim()}
                  onClick={handleImportPukal}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs transition"
                >
                  Import Semua Baris Sekarang
                </button>
              </div>

              {/* Senarai Ringkas Atlet Kontinjen */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <h3 className="text-sm font-black text-white">
                  Senarai Atlet Berdaftar ({atletList.length})
                </h3>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {atletList.map((at) => (
                    <div
                      key={at.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">
                          <span className="text-amber-300 font-mono mr-1.5">[{at.no_bib}]</span>
                          {at.nama_penuh}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Kategori: <span className="text-emerald-300 font-bold">{at.kategori}</span>{' '}
                          • KP: {at.no_kp} {at.kod_qr ? `• QR: ${at.kod_qr}` : ''}
                        </div>
                      </div>
                      {pendaftaranDibuka && (
                        <button
                          onClick={() => handlePadamAtlet(at.id)}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400"
                          title="Padam atlet"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AGIHAN ACARA (KAWALAN HAD MSSM 3+2) */}
        {tab === 'acara' && (
          <div className="grid lg:grid-cols-3 gap-5">
            {/* Senarai Atlet */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2 h-fit">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                1. Pilih Atlet Kontinjen
              </h2>
              <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
                {atletList.map((at) => {
                  const bilAcara = pendaftaranList.filter((p) => p.atlet_id === at.id).length;
                  return (
                    <button
                      key={at.id}
                      onClick={() => {
                        setAtletDipilihId(at.id);
                        setNotis(null);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition ${
                        atletDipilihId === at.id
                          ? 'bg-blue-600/25 border-blue-400 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{at.nama_penuh}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold shrink-0">
                          {at.kategori}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Bib: {at.no_bib} • {bilAcara} acara didaftarkan
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Senarai Acara Layak */}
            <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              {atletAktif ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <div>
                      <h2 className="text-base font-black text-white">{atletAktif.nama_penuh}</h2>
                      <p className="text-xs text-slate-400">
                        Kategori Sah MSSM:{' '}
                        <span className="text-amber-300 font-bold">{atletAktif.kategori}</span> •
                        Hanya acara yang layak bagi kategori ini dipaparkan.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-black">
                      <span
                        className={`px-3 py-1.5 rounded-lg border ${
                          kiraanKuotaAtlet.individu >= sesi.had_acara_individu
                            ? 'bg-red-500/20 border-red-400 text-red-300'
                            : 'bg-slate-950 border-slate-700 text-emerald-300'
                        }`}
                      >
                        Individu: {kiraanKuotaAtlet.individu}/{sesi.had_acara_individu}
                      </span>
                      <span
                        className={`px-3 py-1.5 rounded-lg border ${
                          kiraanKuotaAtlet.pasukan >= sesi.had_acara_pasukan
                            ? 'bg-red-500/20 border-red-400 text-red-300'
                            : 'bg-slate-950 border-slate-700 text-blue-300'
                        }`}
                      >
                        Pasukan: {kiraanKuotaAtlet.pasukan}/{sesi.had_acara_pasukan}
                      </span>
                    </div>
                  </div>

                  {acaraLayakAtlet.length === 0 ? (
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-6 text-center text-xs text-slate-400 space-y-2">
                      <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
                      <p>
                        Belum ada acara bagi kategori <strong>{atletAktif.kategori}</strong> dijana
                        oleh Urus Setia.
                      </p>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {acaraLayakAtlet.map((ac) => {
                        const sudahDaftar = pendaftaranList.some(
                          (p) => p.atlet_id === atletAktif.id && p.acara_id === ac.id
                        );
                        const bilKontinjen = pendaftaranList.filter(
                          (p) => p.acara_id === ac.id
                        ).length;

                        return (
                          <button
                            key={ac.id}
                            type="button"
                            disabled={sedangProses || !pendaftaranDibuka}
                            onClick={() => handleToggleAcara(ac.id)}
                            className={`text-left p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                              sudahDaftar
                                ? 'bg-emerald-500/15 border-emerald-400 text-white'
                                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-amber-400'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold">
                                [{ac.no_acara}] {ac.nama_acara} ({ac.kategori})
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {ac.peringkat_pusingan} • Kuota Pasukan: {bilKontinjen}
                                {ac.enjin_acara !== 'balapan_berpasukan' ? '/2' : ''}
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0 ${
                                sudahDaftar
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {sudahDaftar ? 'TERDAFTAR ✓' : '+ DAFTAR'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-400 text-center py-8">
                  Sila daftarkan atlet di Tab 1 terlebih dahulu.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CETAK BORANG RASMI M01 / R01 */}
        {tab === 'borang' && (
          <section className="rounded-2xl bg-white text-slate-900 p-6 sm:p-8 shadow-xl print:shadow-none print:p-0">
            <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b-2 border-slate-900 print:mb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  BORANG PENGESAHAN PENDAFTARAN PASUKAN (M01 / R01 DIGITAL)
                </div>
                <h2 className="text-xl font-black uppercase mt-0.5">{sesi.nama_kejohanan}</h2>
                <p className="text-xs text-slate-700">
                  Anjuran: {sesi.penganjur} {sesi.lokasi ? `• ${sesi.lokasi}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black inline-flex items-center gap-2 print:hidden"
              >
                <Printer className="w-4 h-4" /> Cetak / Simpan PDF A4
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs mb-5 bg-slate-100 p-3 rounded-lg border border-slate-300">
              <div>
                <strong>Kontinjen / Sekolah:</strong> {sesi.nama_kontinjen} ({sesi.kod_kontinjen})
              </div>
              <div>
                <strong>Jumlah Atlet Berdaftar:</strong> {atletList.length} orang
              </div>
            </div>

            <table className="w-full text-left text-xs border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-200 text-slate-900">
                  <th className="border border-slate-400 py-2 px-2 w-8 text-center">Bil</th>
                  <th className="border border-slate-400 py-2 px-2 w-20">No. Bib</th>
                  <th className="border border-slate-400 py-2 px-2">Nama Penuh Atlet</th>
                  <th className="border border-slate-400 py-2 px-2 w-28">No. KP</th>
                  <th className="border border-slate-400 py-2 px-2 w-14 text-center">Kat</th>
                  <th className="border border-slate-400 py-2 px-2">Acara Didaftarkan</th>
                </tr>
              </thead>
              <tbody>
                {atletList.map((at, idx) => {
                  const senaraiAcaraAtlet = pendaftaranList
                    .filter((p) => p.atlet_id === at.id)
                    .map((p) => acaraList.find((a) => a.id === p.acara_id))
                    .filter(Boolean)
                    .map((a) => `[${a!.no_acara}] ${a!.nama_acara}`)
                    .join(', ');

                  return (
                    <tr key={at.id}>
                      <td className="border border-slate-400 py-1.5 px-2 text-center">{idx + 1}</td>
                      <td className="border border-slate-400 py-1.5 px-2 font-mono font-bold">
                        {at.no_bib}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 font-semibold">
                        {at.nama_penuh}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 font-mono">{at.no_kp}</td>
                      <td className="border border-slate-400 py-1.5 px-2 text-center font-bold">
                        {at.kategori}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2">
                        {senaraiAcaraAtlet || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Ruang Pengesahan Rasmi Pengetua / Guru Besar */}
            <div className="grid grid-cols-2 gap-10 mt-10 pt-6 text-xs">
              <div>
                <p className="font-bold mb-12">Disediakan oleh (Pengurus Pasukan / Ketua Rumah):</p>
                <div className="border-t border-slate-900 pt-1">
                  Nama & Tandatangan: ___________________________
                  <br />
                  Tarikh: ____________________
                </div>
              </div>
              <div>
                <p className="font-bold mb-12">Disahkan oleh (Pengetua / Guru Besar):</p>
                <div className="border-t border-slate-900 pt-1">
                  Tandatangan & Cop Rasmi Sekolah: _______________
                  <br />
                  Tarikh: ____________________
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}