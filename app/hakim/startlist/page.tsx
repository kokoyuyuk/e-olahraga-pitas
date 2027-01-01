'use client';

import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ClipboardList,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Upload,
  Lock,
  Home,
  Flame,
} from 'lucide-react';
import LogoMssdPitas from '@/components/LogoMssdPitas';
import PanelStartListHakim, { PenapisStartList } from '@/components/PanelStartListHakim';
import KawalanStatusWA from '@/components/KawalanStatusWA';
import ModalSemakPenghakiman from '@/components/ModalSemakPenghakiman';
import BarRujukanTeknikalFasaB from '@/components/BarRujukanTeknikalFasaB';
import BorangHakimCetakA4 from '@/components/BorangHakimCetakA4';
import {
  ItemSemakPenghakiman,
  JenisAcaraHakim,
  StatusKehadiranCallRoom,
  StatusKeputusanWA,
  kesanGiliranAktifPadang,
  semakTypoCatatan,
} from '@/lib/penghakimanFasaA';
import {
  MetaTeknikalFasaB,
  isAcaraKenaAngin,
  semakPecahRekod,
} from '@/lib/penghakimanFasaB';

interface RingkasanAcara {
  kod_acara: string;
  nama_acara: string;
  jenis_acara: JenisAcaraHakim;
  jumlah_atlet: number;
  bil_hadir: number;
}

interface RekodPesertaFasaA {
  id: string;
  kod_acara: string;
  nama_acara: string;
  jenis_acara: JenisAcaraHakim;
  lorong_giliran: number;
  no_bib: string;
  nama_atlet: string;
  kontinjen: string;
  status_call_room: StatusKehadiranCallRoom;
  status_wa: StatusKeputusanWA;
  kod_dq: string;
  catatan: string;
}

const META_KOSONG: MetaTeknikalFasaB = {
  rekod_nilai: '',
  rekod_pemegang: '',
  bacaan_angin: '',
  nama_ketua_hakim: '',
  nama_refri: '',
  lokasi_sektor: '',
};

function KonsolStartListHakimContent() {
  const searchParams = useSearchParams();
  const kod = searchParams.get('kod') || 'demo-pitas';

  const [senaraiAcara, setSenaraiAcara] = useState<RingkasanAcara[]>([]);
  const [kodAcaraAktif, setKodAcaraAktif] = useState('');
  const [peserta, setPeserta] = useState<RekodPesertaFasaA[]>([]);
  const [metaTeknikal, setMetaTeknikal] = useState<MetaTeknikalFasaB>(META_KOSONG);
  const [loading, setLoading] = useState(true);
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [sedangSimpanMeta, setSedangSimpanMeta] = useState(false);

  const [penapis, setPenapis] = useState<PenapisStartList>('SEMUA');
  const [indeksGiliran, setIndeksGiliran] = useState(0);
  const [bukaModalSemak, setBukaModalSemak] = useState(false);
  const [modCetakA4, setModCetakA4] = useState<'kosong' | 'rasmi' | null>(null);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const [paparImport, setPaparImport] = useState(false);
  const [namaAcaraBaru, setNamaAcaraBaru] = useState('');
  const [jenisAcaraBaru, setJenisAcaraBaru] = useState<JenisAcaraHakim>('balapan');
  const [teksCsvBaru, setTeksCsvBaru] = useState(
    'L401, MUHAMMAD IRFAN HAKIM, SMK PITAS, 1\nL402, ADAM DANIAL, SMK PINGGAN-PINGGAN, 2\nL403, JOSHUA PETRUS, SMK KANIBONGAN, 3'
  );

  const muatData = useCallback(
    async (kodAcaraSasaran = '') => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({ kod });
        if (kodAcaraSasaran) qs.set('kod_acara', kodAcaraSasaran);
        const res = await fetch(`/api/hakim/fasa-a?${qs.toString()}`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          setSenaraiAcara(json.senarai_acara || []);
          setKodAcaraAktif(json.kod_acara_aktif || '');
          setPeserta(json.peserta || []);
          setMetaTeknikal({ ...META_KOSONG, ...(json.meta_teknikal || {}) });
          setIndeksGiliran(0);
          setPenapis('SEMUA');
        }
      } finally {
        setLoading(false);
      }
    },
    [kod]
  );

  useEffect(() => {
    muatData();
  }, [muatData]);

  const acaraAktif = useMemo(
    () => senaraiAcara.find((a) => a.kod_acara === kodAcaraAktif) || null,
    [senaraiAcara, kodAcaraAktif]
  );

  const jenisAktif: JenisAcaraHakim = acaraAktif?.jenis_acara || 'balapan';
  const namaAcaraAktif = acaraAktif?.nama_acara || 'Borang Penghakiman Rasmi';
  const kenaAnginAktif = useMemo(
    () => isAcaraKenaAngin(namaAcaraAktif, jenisAktif),
    [namaAcaraAktif, jenisAktif]
  );

  // Semakan Typo + Semakan Pecah Rekod Masa Nyata bagi setiap atlet
  const pesertaDenganSemakan = useMemo(() => {
    return peserta.map((p) => {
      const amaran =
        p.status_wa === 'OK'
          ? semakTypoCatatan(namaAcaraAktif, jenisAktif, p.catatan)
          : { tahap: 'ok' as const, mesej: '' };
      const rekod =
        p.status_wa === 'OK' && amaran.tahap === 'ok'
          ? semakPecahRekod(
              jenisAktif,
              p.catatan,
              metaTeknikal.rekod_nilai,
              metaTeknikal.bacaan_angin,
              kenaAnginAktif
            )
          : { melepasi: false, sahRekod: false, label: '' };
      return { ...p, amaran, rekod };
    });
  }, [peserta, namaAcaraAktif, jenisAktif, metaTeknikal, kenaAnginAktif]);

  const bilPecahRekod = useMemo(
    () => pesertaDenganSemakan.filter((p) => p.rekod.melepasi).length,
    [pesertaDenganSemakan]
  );

  const ringkasanStartList = useMemo(
    () =>
      pesertaDenganSemakan.map((p) => ({
        id: p.id,
        status_call_room: p.status_call_room,
        status_wa: p.status_wa,
        ada_amaran_typo: p.amaran.tahap !== 'ok',
      })),
    [pesertaDenganSemakan]
  );

  const giliranPadang = useMemo(() => {
    if (jenisAktif === 'balapan') {
      return { semasa: null, seterusnya: null, indeksSebenar: -1 };
    }
    return kesanGiliranAktifPadang(peserta, indeksGiliran);
  }, [jenisAktif, peserta, indeksGiliran]);

  const senaraiDitapis = useMemo(() => {
    return pesertaDenganSemakan.filter((p) => {
      if (penapis === 'HADIR') return p.status_call_room === 'HADIR' && p.status_wa !== 'DNS';
      if (penapis === 'BELUM_LAPOR')
        return p.status_call_room === 'BELUM_LAPOR' && p.status_wa !== 'DNS';
      if (penapis === 'DNS') return p.status_call_room === 'DNS' || p.status_wa === 'DNS';
      if (penapis === 'AMARAN') return p.amaran.tahap !== 'ok';
      return true;
    });
  }, [pesertaDenganSemakan, penapis]);

  const senaraiModalSemak: ItemSemakPenghakiman[] = useMemo(
    () =>
      pesertaDenganSemakan.map((p) => ({
        id: p.id,
        lorong_atau_giliran: p.lorong_giliran,
        no_bib: p.no_bib,
        nama_atlet: p.nama_atlet,
        kontinjen: p.kontinjen,
        catatan_paparan: p.catatan,
        status_wa: p.status_wa,
        kod_dq: p.kod_dq,
        status_call_room: p.status_call_room,
        amaran_typo: p.amaran,
      })),
    [pesertaDenganSemakan]
  );

  const kemasKiniBaris = (id: string, perubahan: Partial<RekodPesertaFasaA>) => {
    setPeserta((prev) => prev.map((p) => (p.id === id ? { ...p, ...perubahan } : p)));
  };

  const handleTukarCallRoom = (p: RekodPesertaFasaA, statusBaru: StatusKehadiranCallRoom) => {
    if (statusBaru === 'DNS') {
      kemasKiniBaris(p.id, {
        status_call_room: 'DNS',
        status_wa: 'DNS',
        kod_dq: '',
        catatan: '',
      });
    } else {
      kemasKiniBaris(p.id, {
        status_call_room: statusBaru,
        status_wa: p.status_wa === 'DNS' ? 'OK' : p.status_wa,
      });
    }
  };

  const handleSimpanMetaSahaja = async () => {
    if (!kodAcaraAktif) return;
    setSedangSimpanMeta(true);
    setNotis(null);
    try {
      const res = await fetch('/api/hakim/fasa-a', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kod,
          action: 'simpan_meta',
          kod_acara: kodAcaraAktif,
          meta_teknikal: metaTeknikal,
        }),
      });
      const json = await res.json();
      setNotis({
        ok: res.ok,
        teks: res.ok ? json.mesej : json.error || 'Gagal menyimpan meta teknikal.',
      });
    } finally {
      setSedangSimpanMeta(false);
    }
  };

  const handleSimpanKeNeon = async () => {
    setSedangSimpan(true);
    setNotis(null);
    try {
      const res = await fetch('/api/hakim/fasa-a', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kod,
          action: 'simpan_semua',
          kod_acara: kodAcaraAktif,
          meta_teknikal: metaTeknikal,
          peserta,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setBukaModalSemak(false);
        setNotis({ ok: true, teks: json.mesej || 'Keputusan berjaya disimpan.' });
        await muatData(kodAcaraAktif);
      } else {
        setNotis({ ok: false, teks: json.error || 'Gagal menyimpan keputusan.' });
      }
    } finally {
      setSedangSimpan(false);
    }
  };

  const handleImportStartList = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangSimpan(true);
    setNotis(null);
    try {
      const res = await fetch('/api/hakim/fasa-a', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kod,
          action: 'import_startlist',
          nama_acara: namaAcaraBaru,
          jenis_acara: jenisAcaraBaru,
          teks_csv: teksCsvBaru,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setPaparImport(false);
        setNamaAcaraBaru('');
        setNotis({ ok: true, teks: json.mesej });
        await muatData(json.kod_acara);
      } else {
        setNotis({ ok: false, teks: json.error || 'Gagal mengimport Start List.' });
      }
    } finally {
      setSedangSimpan(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 print:bg-white print:pb-0">
      {/* Header Rasmi Penghakiman Fasa A + B */}
      <header className="bg-gradient-to-r from-slate-900 via-[#0B1F3A] to-slate-900 border-b border-amber-500/30 px-4 py-5 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <ClipboardList className="w-4 h-4" /> Borang Penghakiman Rasmi • Fasa A &amp; B
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1.5">
              <LogoMssdPitas saiz="sm" kod={kod} />
              <h1 className="text-lg sm:text-2xl font-black text-white">{namaAcaraAktif}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPaparImport((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-black"
            >
              <Upload className="w-3.5 h-3.5" /> Import Start List
            </button>

            <button
              type="button"
              onClick={() => muatData(kodAcaraAktif)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Segarkan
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

      <main className="max-w-6xl mx-auto px-4 mt-5 space-y-5 print:hidden">
        {notis && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border ${
              notis.ok
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {notis.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notis.teks}</span>
          </div>
        )}

        {/* Panel Import Start List Pantas */}
        {paparImport && (
          <form
            onSubmit={handleImportStartList}
            className="rounded-2xl bg-slate-900 border border-cyan-500/40 p-5 space-y-3"
          >
            <div className="text-xs font-black uppercase text-cyan-300">
              Muat Naik / Tampal Senarai Penuh Atlet (Start List Baharu)
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Acara &amp; Kategori (cth: Lontar Peluru L18 Akhir)
                </label>
                <input
                  type="text"
                  value={namaAcaraBaru}
                  onChange={(e) => setNamaAcaraBaru(e.target.value)}
                  placeholder="cth: Lontar Peluru Lelaki 18 (Akhir)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Jenis Acara</label>
                <select
                  value={jenisAcaraBaru}
                  onChange={(e) => setJenisAcaraBaru(e.target.value as JenisAcaraHakim)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="balapan">Balapan (Masa — saat / m:ss.xx)</option>
                  <option value="padang_jarak">Padang Jarak / Balingan (Meter)</option>
                  <option value="lompat_tinggi">Lompat Tinggi / Bergalah (Meter)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Senarai Atlet (1 baris = NoBib, Nama Penuh, Sekolah/Kontinjen, Lorong/Giliran)
              </label>
              <textarea
                rows={4}
                value={teksCsvBaru}
                onChange={(e) => setTeksCsvBaru(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
                required
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaparImport(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sedangSimpan}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs"
              >
                {sedangSimpan ? 'Mengimport...' : 'Jana Start List Acara'}
              </button>
            </div>
          </form>
        )}

        {/* Pemilih Acara Aktif */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
          <div className="flex flex-wrap gap-2">
            {senaraiAcara.map((a) => {
              const aktif = a.kod_acara === kodAcaraAktif;
              return (
                <button
                  key={a.kod_acara}
                  type="button"
                  onClick={() => muatData(a.kod_acara)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black border transition text-left ${
                    aktif
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div>{a.nama_acara}</div>
                  <div
                    className={`text-[10px] font-bold ${
                      aktif ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {a.bil_hadir}/{a.jumlah_atlet} Hadir • {a.jenis_acara.replace('_', ' ')}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={peserta.length === 0}
            onClick={() => setBukaModalSemak(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs shrink-0"
          >
            <Save className="w-4 h-4" /> Semak &amp; Simpan Keputusan
          </button>
        </section>

        {/* BAR RUJUKAN TEKNIKAL FASA B (Alatan MSSM + Rekod + Angin + Cetak A4) */}
        <BarRujukanTeknikalFasaB
          namaAcara={namaAcaraAktif}
          jenis={jenisAktif}
          meta={metaTeknikal}
          bilPecahRekod={bilPecahRekod}
          sedangSimpanMeta={sedangSimpanMeta}
          onUbahMeta={(perubahan) => setMetaTeknikal((prev) => ({ ...prev, ...perubahan }))}
          onSimpanMeta={handleSimpanMetaSahaja}
          onBukaCetak={(mod) => setModCetakA4(mod)}
        />

        {/* Pintasan Terus ke Borang Percubaan Penuh Acara Padang */}
        {jenisAktif !== 'balapan' && (
          <div className="rounded-2xl bg-cyan-950/40 border border-cyan-400/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-black uppercase text-cyan-300">
                {jenisAktif === 'lompat_tinggi'
                  ? 'Acara Lompat Tinggi — Gunakan Matriks Ketinggian Palang (O / X / -)'
                  : 'Acara Padang Jarak / Balingan — Gunakan Grid 6 Percubaan (P1–P6)'}
              </div>
              <p className="text-[11px] text-slate-300">
                Jadual di bawah adalah untuk semakan Start List, kehadiran Bilik Panggilan, dan catatan akhir. Untuk merekod setiap lompatan atau balingan di padang, buka panel rasmi:
              </p>
            </div>
            <Link
              href={jenisAktif === 'lompat_tinggi' ? '/hakim/lompat-tinggi' : '/hakim/padang-jarak'}
              className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs shrink-0"
            >
              {jenisAktif === 'lompat_tinggi'
                ? 'Buka Matriks Lompat Tinggi (O/X/-) ->'
                : 'Buka Grid P1-P6 Padang Jarak ->'}
            </Link>
          </div>
        )}

        {/* Panel Start List Fasa A + Giliran Semasa Padang */}
        <PanelStartListHakim
          senarai={ringkasanStartList}
          penapis={penapis}
          onTukarPenapis={setPenapis}
          atletSemasa={giliranPadang.semasa}
          atletSeterusnya={giliranPadang.seterusnya}
          onLompatGiliranSeterusnya={
            jenisAktif !== 'balapan'
              ? () => setIndeksGiliran((prev) => (prev + 1) % Math.max(1, peserta.length))
              : undefined
          }
        />

        {/* Jadual Penuh Penghakiman Atlet */}
        {loading ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
            Memuatkan senarai penuh atlet bertanding...
          </div>
        ) : senaraiDitapis.length === 0 ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
            Tiada atlet bagi penapis dipilih.
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-950/90 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-3.5 py-3 w-16 text-center">
                    {jenisAktif === 'balapan' ? 'Lorong' : 'Giliran'}
                  </th>
                  <th className="px-3.5 py-3">Atlet &amp; Kontinjen</th>
                  <th className="px-3.5 py-3 w-48">
                    {jenisAktif === 'balapan' ? 'Masa (s / m:ss.xx)' : 'Catatan Terbaik (m)'}
                  </th>
                  <th className="px-3.5 py-3">Status Bilik Panggilan &amp; WA (1-Klik)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {senaraiDitapis.map((p) => {
                  const dikunci = p.status_wa !== 'OK';
                  const sedangGiliran = giliranPadang.semasa?.id === p.id;

                  return (
                    <tr
                      key={p.id}
                      className={`transition ${
                        p.rekod.melepasi
                          ? 'bg-red-950/25'
                          : sedangGiliran
                          ? 'bg-amber-500/10'
                          : dikunci
                          ? 'bg-slate-950/60 opacity-75'
                          : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="px-3.5 py-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-xl font-mono font-black text-sm border ${
                            sedangGiliran
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-slate-950 text-amber-300 border-slate-700'
                          }`}
                        >
                          {p.lorong_giliran}
                        </span>
                      </td>

                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-blue-950 border border-blue-500/40 text-amber-300 font-mono text-xs font-black">
                            {p.no_bib}
                          </span>
                          <span className="font-black text-sm text-white">{p.nama_atlet}</span>
                        </div>
                        <div className="text-xs font-bold text-slate-400 mt-0.5">{p.kontinjen}</div>

                        <div className="flex items-center gap-1 mt-1.5">
                          <span className="text-[10px] text-slate-500 mr-1">Call Room:</span>
                          {(['HADIR', 'BELUM_LAPOR', 'DNS'] as StatusKehadiranCallRoom[]).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleTukarCallRoom(p, st)}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${
                                  p.status_call_room === st
                                    ? st === 'HADIR'
                                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                      : st === 'DNS'
                                      ? 'bg-slate-600 border-slate-400 text-white'
                                      : 'bg-yellow-500/25 border-yellow-400 text-yellow-200'
                                    : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                {st === 'BELUM_LAPOR' ? 'BELUM' : st}
                              </button>
                            )
                          )}
                        </div>
                      </td>

                      <td className="px-3.5 py-3 space-y-1.5">
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            disabled={dikunci}
                            value={dikunci ? p.status_wa : p.catatan}
                            onChange={(e) => kemasKiniBaris(p.id, { catatan: e.target.value })}
                            placeholder={jenisAktif === 'balapan' ? '11.45' : '5.42'}
                            className={`w-full px-3 py-2.5 rounded-xl font-mono text-sm font-black border focus:outline-none ${
                              dikunci
                                ? 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                                : p.amaran.tahap === 'ralat'
                                ? 'bg-red-950/40 border-red-500 text-red-200'
                                : p.amaran.tahap === 'amaran'
                                ? 'bg-amber-950/40 border-amber-400 text-amber-200'
                                : p.rekod.melepasi
                                ? 'bg-red-950/50 border-red-400 text-amber-200'
                                : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                            }`}
                          />
                          {dikunci && (
                            <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                          )}
                        </div>

                        {p.rekod.melepasi && (
                          <div
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                              p.rekod.sahRekod
                                ? 'bg-red-600 text-white'
                                : 'bg-amber-500/20 border border-amber-400 text-amber-200'
                            }`}
                          >
                            <Flame className="w-3 h-3 shrink-0" /> {p.rekod.label}
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3">
                        <KawalanStatusWA
                          jenis={jenisAktif}
                          statusCallRoom={p.status_call_room}
                          statusWA={p.status_wa}
                          kodDQ={p.kod_dq}
                          amaranTypo={p.amaran}
                          onTukarStatus={(statusBaru, kodDQBaru) =>
                            kemasKiniBaris(p.id, {
                              status_wa: statusBaru,
                              kod_dq: kodDQBaru ?? '',
                              catatan: statusBaru === 'OK' ? p.catatan : '',
                            })
                          }
                          onBukaKunciDNS={() =>
                            kemasKiniBaris(p.id, {
                              status_call_room: 'HADIR',
                              status_wa: 'OK',
                            })
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal Semakan Pra-Simpan (Fasa A) */}
      <ModalSemakPenghakiman
        buka={bukaModalSemak}
        namaAcara={namaAcaraAktif}
        jenis={jenisAktif}
        senarai={senaraiModalSemak}
        sedangSimpan={sedangSimpan}
        onTutup={() => setBukaModalSemak(false)}
        onSahkanHantar={handleSimpanKeNeon}
      />

      {/* Modal Cetakan Borang Hakim A4 Rasmi (Fasa B) */}
      <BorangHakimCetakA4
        buka={modCetakA4 !== null}
        mod={modCetakA4 || 'kosong'}
        kodKejohanan={kod}
        kodAcara={kodAcaraAktif}
        namaAcara={namaAcaraAktif}
        jenis={jenisAktif}
        meta={metaTeknikal}
        peserta={peserta}
        onTukarMod={(modBaru) => setModCetakA4(modBaru)}
        onTutup={() => setModCetakA4(null)}
      />
    </div>
  );
}

export default function StartListHakimPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan Borang Penghakiman Rasmi (Fasa A &amp; B)...
        </div>
      }
    >
      <KonsolStartListHakimContent />
    </Suspense>
  );
}