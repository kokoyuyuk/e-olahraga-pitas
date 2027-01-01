'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  UserCheck,
  Search,
  CheckCircle2,
  Clock,
  Award,
  Home,
  KeyRound,
  AlertCircle,
} from 'lucide-react';

interface PegawaiAwam {
  id: string;
  nama_penuh: string;
  no_kp_bertutup: string;
  sekolah_organisasi: string;
  hari_bertugas: string;
  sesi: string;
  jawatankuasa_stesen: string;
  peranan: string;
  hadir_checkin: boolean;
  masa_checkin: string | null;
  diganti_oleh: string | null;
  jam_bertugas: string | number;
  catatan: string | null;
}

function PortalPegawaiContent() {
  const searchParams = useSearchParams();
  const kod = searchParams.get('kod') || 'demo-pitas';

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [pegawaiList, setPegawaiList] = useState<PegawaiAwam[]>([]);
  const [carian, setCarian] = useState('');
  const [loading, setLoading] = useState(true);

  const [pilihId, setPilihId] = useState<string | null>(null);
  const [pinHarian, setPinHarian] = useState('');
  const [sedangHantar, setSedangHantar] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatSenarai = useCallback(
    async (kataKunci: string) => {
      setLoading(true);
      const res = await fetch(
        `/api/pegawai?kod=${encodeURIComponent(kod)}&q=${encodeURIComponent(kataKunci)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        setNamaKejohanan(json.kejohanan?.nama_kejohanan || '');
        setPegawaiList(json.pegawaiList || []);
      }
      setLoading(false);
    },
    [kod]
  );

  useEffect(() => {
    muatSenarai('');
  }, [muatSenarai]);

  const handleLaporDiri = async (e: React.FormEvent, pegawaiId: string) => {
    e.preventDefault();
    setSedangHantar(true);
    setNotis(null);

    const res = await fetch('/api/pegawai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod, pegawaiId, pinHarian }),
    });
    const json = await res.json();
    setSedangHantar(false);

    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setPilihId(null);
      setPinHarian('');
      await muatSenarai(carian);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal mengesahkan kehadiran.' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-emerald-500/30 px-4 py-5">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
              <UserCheck className="w-4 h-4" /> Portal Kendiri Lapor Diri Pegawai (SPLKPM)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white mt-0.5">
              {namaKejohanan || 'Jadual & Kehadiran Pegawai Kejohanan'}
            </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/sijil/${encodeURIComponent(kod)}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold"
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            muatSenarai(carian);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={carian}
              onChange={(e) => setCarian(e.target.value)}
              placeholder="Taip nama anda, sekolah atau stesen bertugas..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shrink-0"
          >
            Cari
          </button>
        </form>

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

        {loading ? (
          <p className="text-center text-sm text-slate-400 py-8">Memuatkan senarai pegawai...</p>
        ) : pegawaiList.length === 0 ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-sm text-slate-400">
            Tiada nama pegawai ditemui bagi carian tersebut.
          </div>
        ) : (
          <div className="space-y-3">
            {pegawaiList.map((p) => {
              const sedangBuka = pilihId === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    p.hadir_checkin
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-blue-600/25 text-blue-300 text-[10px] font-black uppercase">
                          {p.jawatankuasa_stesen}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-[10px] font-bold">
                          {p.peranan}
                        </span>
                      </div>
                      <div className="text-base font-black text-white">{p.nama_penuh}</div>
                      <div className="text-xs text-slate-400">
                        {p.sekolah_organisasi}
                        {p.no_kp_bertutup ? ` • ${p.no_kp_bertutup}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-300 inline-flex items-center gap-1 pt-0.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        {p.hari_bertugas} • {p.sesi} ({p.jam_bertugas} jam SPLKPM)
                      </div>
                    </div>

                    <div className="shrink-0">
                      {p.hadir_checkin ? (
                        <div className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs text-center">
                          ✓ SUDAH LAPOR DIRI
                          {p.masa_checkin && (
                            <div className="text-[10px] font-bold">
                              {new Date(p.masa_checkin).toLocaleTimeString('ms-MY', {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPilihId(sedangBuka ? null : p.id);
                            setNotis(null);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
                        >
                          Lapor Diri Sekarang
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Kotak PIN Harian Padang */}
                  {sedangBuka && !p.hadir_checkin && (
                    <form
                      onSubmit={(e) => handleLaporDiri(e, p.id)}
                      className="rounded-xl bg-slate-950 border border-amber-400/50 p-3.5 flex flex-wrap items-center gap-2"
                    >
                      <div className="relative flex-1 min-w-[180px]">
                        <KeyRound className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          inputMode="numeric"
                          value={pinHarian}
                          onChange={(e) => setPinHarian(e.target.value)}
                          placeholder="Masukkan PIN Harian Padang (Demo: 2027)"
                          className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={sedangHantar}
                        className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                      >
                        {sedangHantar ? 'Mengesahkan...' : 'Sahkan Kehadiran'}
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function PortalPegawaiPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan portal lapor diri pegawai...
        </div>
      }
    >
      <PortalPegawaiContent />
    </Suspense>
  );
}