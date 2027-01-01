'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  Scale,
  Wrench,
  Send,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  ShieldAlert,
  Home,
  RefreshCw,
  Receipt,
} from 'lucide-react';

interface AcaraInfo {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  status: string;
  masa_disahkan: string | null;
}

interface KontinjenInfo {
  id: string;
  kod_kontinjen: string;
  nama: string;
}

interface TiketSaya {
  id: string;
  jenis: 'sos_perubatan' | 'bantahan_teknikal' | 'aduan_logistik';
  lokasi_stesen: string;
  tajuk: string;
  status_tiket: 'baharu' | 'dalam_tindakan' | 'selesai' | 'ditolak';
  wang_pertaruhan_status: string;
  no_resit: string | null;
  jumlah_pertaruhan: string | number | null;
  keputusan_rasmi: string | null;
  tindakan_oleh: string | null;
  created_at: string;
  no_acara: string | null;
  nama_acara: string | null;
  kategori: string | null;
}

const PRATETAP_SOS = [
  'Atlet Pengsan / Pitam di Garisan Penamat',
  'Kecederaan Otot / Terseliuh di Padang',
  'Disyaki Strok Haba — Perlu PBSM/APM Segera',
  'Pendarahan / Luka — Perlu Rawatan Ambulans',
];

const PRATETAP_LOGISTIK = [
  'Pagar / Alatan Teknikal Rosak atau Tidak Cukup',
  'Bekalan Air Minuman / Makanan Hakim Habis',
  'Gangguan PA Sistem / Pembesar Suara Padang',
  'Khemah / Kerusi / Kebersihan Stesen',
];

function LaporContent() {
  const searchParams = useSearchParams();
  const kod = searchParams.get('kod') || 'demo-pitas';

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [acaraList, setAcaraList] = useState<AcaraInfo[]>([]);
  const [kontinjenList, setKontinjenList] = useState<KontinjenInfo[]>([]);
  const [tiketSaya, setTiketSaya] = useState<TiketSaya[]>([]);

  const [jenis, setJenis] = useState<'sos_perubatan' | 'bantahan_teknikal' | 'aduan_logistik'>(
    'sos_perubatan'
  );
  const [keutamaan, setKeutamaan] = useState<'biasa' | 'tinggi'>('biasa');
  const [acaraId, setAcaraId] = useState('');
  const [kontinjenId, setKontinjenId] = useState('');
  const [namaPelapor, setNamaPelapor] = useState('');
  const [perananPelapor, setPerananPelapor] = useState('Hakim / Pegawai Stesen');
  const [noTelefon, setNoTelefon] = useState('');
  const [lokasiStesen, setLokasiStesen] = useState('');
  const [tajuk, setTajuk] = useState('');
  const [butiran, setButiran] = useState('');

  const [sedangHantar, setSedangHantar] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);
  const [masaKini, setMasaKini] = useState(() => Date.now());

  const storageKey = `eolahraga_tiket_saya_${kod}`;

  const muatData = useCallback(async () => {
    let ids = '';
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const arr: string[] = JSON.parse(saved);
        ids = arr.join(',');
      }
    } catch {
      // Abaikan ralat localStorage
    }

    const res = await fetch(
      `/api/lapor?kod=${encodeURIComponent(kod)}&ids=${encodeURIComponent(ids)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return;
    const json = await res.json();
    setNamaKejohanan(json.kejohanan?.nama_kejohanan || '');
    setAcaraList(json.acaraList || []);
    setKontinjenList(json.kontinjenList || []);
    setTiketSaya(json.tiketSaya || []);
  }, [kod, storageKey]);

  useEffect(() => {
    muatData();
    const timerJam = setInterval(() => setMasaKini(Date.now()), 15000);
    return () => clearInterval(timerJam);
  }, [muatData]);

  const statusPemasa30Minit = useMemo(() => {
    if (jenis !== 'bantahan_teknikal' || !acaraId) return null;
    const ac = acaraList.find((a) => a.id === acaraId);
    if (!ac) return null;
    if (!ac.masa_disahkan) {
      return {
        sah: true,
        teks: 'Keputusan acara belum disahkan rasmi — masih layak untuk semakan/bantahan.',
      };
    }
    const minitBerlalu = Math.floor((masaKini - new Date(ac.masa_disahkan).getTime()) / 60000);
    const baki = 30 - minitBerlalu;
    if (baki > 0) {
      return {
        sah: true,
        teks: `DALAM TEMPOH SAH WA TR 8: Baki ${baki} minit lagi (Disahkan ${minitBerlalu} minit lepas).`,
      };
    }
    return {
      sah: false,
      teks: `MELEBIHI HAD 30 MINIT WA TR 8: Keputusan disahkan ${minitBerlalu} minit lepas (tertakluk budi bicara Juri Rayuan).`,
    };
  }, [jenis, acaraId, acaraList, masaKini]);

  const handleHantar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangHantar(true);
    setNotis(null);

    const res = await fetch('/api/lapor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod,
        jenis,
        keutamaan,
        acaraId: jenis === 'bantahan_teknikal' ? acaraId || null : null,
        kontinjenId: kontinjenId || null,
        namaPelapor,
        perananPelapor,
        noTelefon,
        lokasiStesen,
        tajuk,
        butiran,
      }),
    });

    const json = await res.json();
    setSedangHantar(false);

    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      try {
        const saved = window.localStorage.getItem(storageKey);
        const arr: string[] = saved ? JSON.parse(saved) : [];
        const baharu = [json.id, ...arr.filter((x) => x !== json.id)].slice(0, 15);
        window.localStorage.setItem(storageKey, JSON.stringify(baharu));
      } catch {
        // Abaikan jika localStorage penuh
      }
      setTajuk('');
      setButiran('');
      await muatData();
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menghantar laporan.' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="bg-gradient-to-r from-slate-900 via-red-950/50 to-slate-900 border-b border-red-500/30 px-4 py-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-red-400 text-xs font-extrabold uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" /> Kaunter Laporan Pantas, SOS & Bantahan WA TR 8
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white">
              {namaKejohanan || 'Portal Laporan Lapangan e-Olahraga Pro'}
            </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/aduan"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300"
            >
              Bilik Kawalan Admin
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-5 space-y-5">
        {/* 3 Pilihan Saluran */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setJenis('sos_perubatan');
              setPerananPelapor('Hakim / Pegawai Stesen');
              setNotis(null);
            }}
            className={`p-3 rounded-2xl border-2 text-center transition space-y-1 ${
              jenis === 'sos_perubatan'
                ? 'bg-red-600 border-red-300 text-white shadow-lg shadow-red-600/30'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-red-500/50'
            }`}
          >
            <AlertTriangle className="w-5 h-5 mx-auto" />
            <div className="text-xs sm:text-sm font-black">SOS Perubatan</div>
            <div className="text-[10px] opacity-85 hidden sm:block">Kecemasan Padang</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setJenis('bantahan_teknikal');
              setPerananPelapor('Pengurus Pasukan');
              setNotis(null);
            }}
            className={`p-3 rounded-2xl border-2 text-center transition space-y-1 ${
              jenis === 'bantahan_teknikal'
                ? 'bg-amber-500 border-amber-200 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-400/50'
            }`}
          >
            <Scale className="w-5 h-5 mx-auto" />
            <div className="text-xs sm:text-sm font-black">Bantahan WA TR 8</div>
            <div className="text-[10px] opacity-85 hidden sm:block">Had 30 Minit Rasmi</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setJenis('aduan_logistik');
              setPerananPelapor('Pegawai / AJK Padang');
              setNotis(null);
            }}
            className={`p-3 rounded-2xl border-2 text-center transition space-y-1 ${
              jenis === 'aduan_logistik'
                ? 'bg-blue-600 border-blue-300 text-white shadow-lg shadow-blue-600/20'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-blue-400/50'
            }`}
          >
            <Wrench className="w-5 h-5 mx-auto" />
            <div className="text-xs sm:text-sm font-black">Aduan Logistik</div>
            <div className="text-[10px] opacity-85 hidden sm:block">Alatan / Air / PA</div>
          </button>
        </div>

        {notis && (
          <div
            className={`rounded-2xl px-4 py-3.5 text-xs sm:text-sm font-bold flex items-center gap-2.5 border ${
              notis.ok
                ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                : 'bg-red-500/15 border-red-400 text-red-200'
            }`}
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{notis.teks}</span>
          </div>
        )}

        {/* BORANG UTAMA */}
        <form
          onSubmit={handleHantar}
          className={`rounded-2xl border-2 p-5 space-y-4 ${
            jenis === 'sos_perubatan'
              ? 'bg-slate-900 border-red-500/60'
              : jenis === 'bantahan_teknikal'
                ? 'bg-slate-900 border-amber-400/60'
                : 'bg-slate-900 border-blue-500/50'
          }`}
        >
          {jenis === 'sos_perubatan' && (
            <div className="rounded-xl bg-red-600/20 border border-red-500/50 p-3 text-xs text-red-100 space-y-2">
              <div className="font-black text-red-300 uppercase">
                🚨 MOD KECEMASAN KRITIKAL — ISYARAT BERBUNYI DI BILIK KAWALAN
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRATETAP_SOS.map((teks) => (
                  <button
                    key={teks}
                    type="button"
                    onClick={() => setTajuk(teks)}
                    className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-800 border border-red-500/40 text-[11px] font-bold text-red-100"
                  >
                    + {teks}
                  </button>
                ))}
              </div>
            </div>
          )}

          {jenis === 'bantahan_teknikal' && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 p-3.5 text-xs text-amber-100 space-y-1.5">
              <div className="font-black text-amber-300 uppercase">
                ⚖️ PERATURAN BANTAHAN RASMI (WORLD ATHLETICS TR 8 / MSSM)
              </div>
              <p className="leading-relaxed">
                Bantahan rasmi hendaklah dikemukakan oleh Pengurus Pasukan dalam tempoh{' '}
                <strong>30 minit</strong> selepas keputusan rasmi acara diumumkan, beserta wang
                pertaruhan tunai (RM200 bagi MSSD/MSSN) di meja Urus Setia / Juri Rayuan. Resit
                rasmi digital akan dijana serta-merta selepas bayaran disahkan.
              </p>
            </div>
          )}

          {jenis === 'aduan_logistik' && (
            <div className="rounded-xl bg-blue-600/15 border border-blue-500/40 p-3 text-xs text-blue-100 space-y-2">
              <div className="font-black text-blue-300 uppercase">
                🛠️ ADUAN OPERASI, ALATAN & KEBAJIKAN PADANG
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRATETAP_LOGISTIK.map((teks) => (
                  <button
                    key={teks}
                    type="button"
                    onClick={() => setTajuk(teks)}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-blue-900 border border-blue-500/40 text-[11px] font-bold text-blue-100"
                  >
                    + {teks}
                  </button>
                ))}
              </div>
            </div>
          )}

          {jenis === 'bantahan_teknikal' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-amber-300">
                Pilih Acara yang Dibantah
              </label>
              <select
                value={acaraId}
                onChange={(e) => setAcaraId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                required
              >
                <option value="">-- Pilih Acara --</option>
                {acaraList.map((ac) => (
                  <option key={ac.id} value={ac.id}>
                    [{ac.no_acara}] {ac.nama_acara} ({ac.kategori}) — {ac.peringkat_pusingan} [
                    {ac.status.toUpperCase()}]
                  </option>
                ))}
              </select>

              {statusPemasa30Minit && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-black flex items-center gap-2 border ${
                    statusPemasa30Minit.sah
                      ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                      : 'bg-red-500/15 border-red-400 text-red-300'
                  }`}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{statusPemasa30Minit.teks}</span>
                </div>
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Nama Pelapor</label>
              <input
                type="text"
                value={namaPelapor}
                onChange={(e) => setNamaPelapor(e.target.value)}
                placeholder="cth: Cikgu Ahmad / Encik Razak"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Peranan / Jawatan
              </label>
              <input
                type="text"
                value={perananPelapor}
                onChange={(e) => setPerananPelapor(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> Lokasi / Stesen Tepat
              </label>
              <input
                type="text"
                value={lokasiStesen}
                onChange={(e) => setLokasiStesen(e.target.value)}
                placeholder="cth: Garisan Penamat / Bulatan Lontar Peluru / Khemah P02"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-emerald-400" /> No. Telefon (Untuk Dihubungi)
              </label>
              <input
                type="tel"
                value={noTelefon}
                onChange={(e) => setNoTelefon(e.target.value)}
                placeholder="cth: 013-888XXXX"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Kontinjen / Sekolah Terlibat {jenis === 'bantahan_teknikal' ? '(Wajib)' : '(Pilihan)'}
              </label>
              <select
                value={kontinjenId}
                onChange={(e) => setKontinjenId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required={jenis === 'bantahan_teknikal'}
              >
                <option value="">-- Pilih Kontinjen --</option>
                {kontinjenList.map((k) => (
                  <option key={k.id} value={k.id}>
                    [{k.kod_kontinjen}] {k.nama}
                  </option>
                ))}
              </select>
            </div>

            {jenis === 'aduan_logistik' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Tahap Keutamaan
                </label>
                <select
                  value={keutamaan}
                  onChange={(e) => setKeutamaan(e.target.value as 'biasa' | 'tinggi')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="biasa">Biasa (Tindakan Mengikut Giliran)</option>
                  <option value="tinggi">Tinggi (Menjejaskan Kelancaran Acara)</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Tajuk Ringkas Laporan
            </label>
            <input
              type="text"
              value={tajuk}
              onChange={(e) => setTajuk(e.target.value)}
              placeholder={
                jenis === 'sos_perubatan'
                  ? 'cth: Atlet 400m L18 pitam selepas garisan penamat'
                  : jenis === 'bantahan_teknikal'
                    ? 'cth: Bantahan pertukaran baton lorong 3 (4x100m L18)'
                    : 'cth: Pita ukur 30m di stesen Lompat Jauh putus'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Butiran Lengkap / Asas Bantahan / Keadaan Semasa
            </label>
            <textarea
              rows={3}
              value={butiran}
              onChange={(e) => setButiran(e.target.value)}
              placeholder="Nyatakan maklumat jelas seperti no. bib atlet, lorong, saksi, atau bantuan segera yang diperlukan..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={sedangHantar}
            className={`w-full py-3.5 rounded-xl font-black text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-50 ${
              jenis === 'sos_perubatan'
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : jenis === 'bantahan_teknikal'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            <Send className="w-4 h-4" />
            {sedangHantar
              ? 'Menghantar...'
              : jenis === 'sos_perubatan'
                ? 'HANTAR ISYARAT SOS SEKARANG!'
                : jenis === 'bantahan_teknikal'
                  ? 'Daftar Bantahan Rasmi (WA TR 8)'
                  : 'Hantar Aduan Logistik ke Urus Setia'}
          </button>
        </form>

        {/* PENJEJAK STATUS TIKET & RESIT RASMI SAYA */}
        {tiketSaya.length > 0 && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-white">
                Status Laporan & Resit Saya ({tiketSaya.length})
              </h2>
              <button
                type="button"
                onClick={muatData}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Semak Kemas Kini
              </button>
            </div>

            <div className="space-y-2.5">
              {tiketSaya.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-amber-300">
                      #{t.id.slice(0, 6).toUpperCase()} • {t.lokasi_stesen}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        t.status_tiket === 'selesai'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : t.status_tiket === 'dalam_tindakan'
                            ? 'bg-amber-400/20 text-amber-300'
                            : t.status_tiket === 'ditolak'
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-blue-500/20 text-blue-300'
                      }`}
                    >
                      {t.status_tiket.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-white">{t.tajuk}</div>

                  {/* Butang Resit Rasmi Digital untuk Pengurus Pasukan */}
                  {t.no_resit && (
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-500/10 border border-amber-400/40 px-3 py-2">
                      <div className="text-xs text-amber-200">
                        <strong className="font-mono text-amber-300">{t.no_resit}</strong> • RM{' '}
                        {Number(t.jumlah_pertaruhan || 200).toFixed(2)} (
                        {t.wang_pertaruhan_status.replace('_', ' ').toUpperCase()})
                      </div>
                      <Link
                        href={`/resit/${encodeURIComponent(t.no_resit)}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
                      >
                        <Receipt className="w-3.5 h-3.5" /> Lihat & Cetak Resit
                      </Link>
                    </div>
                  )}

                  {t.keputusan_rasmi && (
                    <div className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-emerald-200">
                      <strong>Tindakan / Keputusan Rasmi ({t.tindakan_oleh || 'Urus Setia'}):</strong>{' '}
                      {t.keputusan_rasmi}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function LaporPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan kaunter laporan pantas...
        </div>
      }
    >
      <LaporContent />
    </Suspense>
  );
}