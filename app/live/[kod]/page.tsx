'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Trophy,
  Medal,
  Flame,
  Radio,
  Megaphone,
  Search,
  Tv,
  Clock,
  AlertTriangle,
  X,
  RefreshCw,
} from 'lucide-react';
import { useLiveKejohanan } from '@/hooks/useLiveKejohanan';

type TabAktif = 'pingat' | 'keputusan' | 'jadual' | 'pengumuman';

function formatNilai(nilai: string | null, unit: string) {
  if (!nilai) return '-';
  const num = Number(nilai);
  if (Number.isNaN(num)) return nilai;
  if (unit === 'saat') return `${num.toFixed(2)}s`;
  if (unit === 'meter') return `${num.toFixed(2)}m`;
  return `${num.toFixed(1)} mt`;
}

function formatMasa(iso: string | null) {
  if (!iso) return 'Akan diumumkan';
  return new Date(iso).toLocaleTimeString('ms-MY', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function LivePortalContent() {
  const params = useParams<{ kod: string }>();
  const kod = params?.kod || 'demo-pitas';

  const { data, loading, error, breakingAlert, tutupAlert } = useLiveKejohanan(kod, 6000);
  const [tab, setTab] = useState<TabAktif>('pingat');
  const [carian, setCarian] = useState('');

  const tickerItems = useMemo(
    () => (data?.pengumuman || []).filter((p) => p.papar_di_ticker),
    [data]
  );

  const keputusanDitapis = useMemo(() => {
    const list = data?.keputusanTerkini || [];
    if (!carian.trim()) return list;
    const q = carian.toLowerCase();
    return list.filter(
      (k) =>
        (k.nama_atlet || '').toLowerCase().includes(q) ||
        k.nama_kontinjen.toLowerCase().includes(q) ||
        k.nama_acara.toLowerCase().includes(q) ||
        k.kategori.toLowerCase().includes(q) ||
        (k.no_bib || '').toLowerCase().includes(q)
    );
  }, [data, carian]);

  const senaraiPecahRekod = useMemo(
    () => (data?.keputusanTerkini || []).filter((k) => k.is_pecah_rekod),
    [data]
  );

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
        <RefreshCw className="w-10 h-10 text-amber-400 animate-spin mb-4" />
        <p className="text-slate-300 text-sm tracking-wide">
          Menghubungkan siaran langsung kejohanan...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-400 mb-3" />
        <h1 className="text-xl font-bold mb-2">Kejohanan Tidak Ditemui</h1>
        <p className="text-slate-400 text-sm max-w-md mb-6">
          Kod kejohanan <span className="text-amber-300 font-mono">{kod}</span> tidak wujud atau
          sambungan pangkalan data sedang terganggu ({error}).
        </p>
        <Link
          href="/live/demo-pitas"
          className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400 transition"
        >
          Buka Demo MSSD Pitas
        </Link>
      </div>
    );
  }

  const { kejohanan, kontinjen, acaraAktif, pengumuman } = data;
  const maxMata = Math.max(...kontinjen.map((k) => k.jumlah_mata), 1);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Animasi Ticker */}
      <style>{`
        @keyframes liveMarquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-live-marquee {
          display: inline-flex;
          white-space: nowrap;
          animation: liveMarquee 32s linear infinite;
        }
        .animate-live-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* BREAKING ALERT POP-UP (Pecah Rekod / Kecemasan) */}
      {breakingAlert && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 shadow-2xl shadow-amber-500/20 text-center">
            <button
              onClick={tutupAlert}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200"
              aria-label="Tutup amaran"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider mb-3">
              <Flame className="w-4 h-4" />
              {breakingAlert.jenis === 'pecah_rekod' ? 'PECAH REKOD KEJOHANAN' : 'PENGUMUMAN PENTING'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mb-2">
              {breakingAlert.tajuk}
            </h2>
            <p className="text-amber-100 text-base sm:text-lg leading-relaxed">
              {breakingAlert.mesej}
            </p>
          </div>
        </div>
      )}

      {/* HEADER KEJOHANAN */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30">
        <div className="max-w-5xl mx-auto px-4 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/50 text-red-300 text-xs font-bold tracking-wider">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              SIARAN LANGSUNG • {kejohanan.peringkat.toUpperCase()}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 hidden sm:inline">
                Kemas kini: {formatMasa(data.dikemaskiniPada)}
              </span>
              <Link
                href={`/skrin/${kod}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 hover:bg-amber-500/25 text-xs font-semibold transition"
              >
                <Tv className="w-3.5 h-3.5" />
                Mod Skrin Besar
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {kejohanan.nama_kejohanan}
          </h1>
            </div>
          <p className="text-slate-300 text-sm mt-1">
            {kejohanan.penganjur} {kejohanan.lokasi ? `• ${kejohanan.lokasi}` : ''}
          </p>
        </div>

        {/* JALUR PENGUMUMAN BERGERAK (LIVE TICKER) */}
        {tickerItems.length > 0 && (
          <div className="bg-amber-500 text-slate-950 py-2 overflow-hidden border-t border-amber-300/40">
            <div className="animate-live-marquee text-xs sm:text-sm font-bold">
              {[...tickerItems, ...tickerItems].map((item, idx) => (
                <span key={`${item.id}-${idx}`} className="inline-flex items-center mx-6">
                  <Megaphone className="w-4 h-4 mr-2 shrink-0" />
                  <span className="uppercase font-black mr-1.5">[{item.tajuk}]</span>
                  <span>{item.mesej}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* KANDUNGAN UTAMA */}
      <main className="max-w-5xl mx-auto px-4 mt-6 space-y-6">
        {/* SOROTAN PECAH REKOD (Jika ada) */}
        {senaraiPecahRekod.length > 0 && (
          <section className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-slate-900 p-4">
            <div className="flex items-center gap-2 text-amber-300 font-black text-xs uppercase tracking-wider mb-3">
              <Flame className="w-4 h-4" />
              Rekod Baharu Kejohanan Dicipta ({senaraiPecahRekod.length})
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {senaraiPecahRekod.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-slate-950/70 border border-amber-400/30 p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-amber-300">
                      {r.nama_acara} ({r.kategori})
                    </div>
                    <div className="text-sm font-bold text-white">
                      {r.nama_atlet || r.nama_kontinjen}
                    </div>
                    <div className="text-xs text-slate-400">
                      {r.nama_kontinjen} • Rekod lama: {formatNilai(r.rekod_lama_nilai, r.unit)} (
                      {r.rekod_lama_tahun || '-'})
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-black text-amber-400">
                      {formatNilai(r.catatan_nilai, r.unit)}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">
                      REKOD BARU
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* NAVIGASI TAB */}
        <nav className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
          {[
            { id: 'pingat', label: 'Pungutan Pingat', icon: Trophy },
            { id: 'keputusan', label: 'Keputusan', icon: Medal },
            { id: 'jadual', label: 'Jadual & Panggilan', icon: Clock },
            { id: 'pengumuman', label: 'Pengumuman', icon: Megaphone },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as TabAktif)}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition ${
                tab === id
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>

        {/* TAB 1: PAPAN PUNGUTAN PINGAT */}
        {tab === 'pingat' && (
          <section className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-bold text-base sm:text-lg flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                Kedudukan Semasa & Pungutan Pingat
              </h2>
              <span className="text-xs text-slate-400">Susunan Rasmi: Emas → Perak → Gangsa</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 text-slate-400 text-xs uppercase border-b border-slate-800">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Kontinjen / Pasukan</th>
                    <th className="py-3 px-3 text-center text-amber-400">Emas</th>
                    <th className="py-3 px-3 text-center text-slate-300">Perak</th>
                    <th className="py-3 px-3 text-center text-orange-400">Gangsa</th>
                    <th className="py-3 px-4 text-right">Jumlah Mata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {kontinjen.map((k, index) => (
                    <tr key={k.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-4 px-4 text-center font-black text-slate-300">
                        {index + 1}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-3.5 h-8 rounded-full shrink-0"
                            style={{ backgroundColor: k.warna_hex }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-white truncate">{k.nama}</div>
                            <div className="text-xs text-slate-400">
                              Kod: {k.kod_kontinjen} • Sukantara: {k.mata_sukantara} • Bonus Rekod:{' '}
                              +{k.mata_bonus}
                            </div>
                            <div className="w-full max-w-xs h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${Math.round((k.jumlah_mata / maxMata) * 100)}%`,
                                  backgroundColor: k.warna_hex,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3 text-center font-black text-lg text-amber-400">
                        {k.emas}
                      </td>
                      <td className="py-4 px-3 text-center font-bold text-base text-slate-200">
                        {k.perak}
                      </td>
                      <td className="py-4 px-3 text-center font-bold text-base text-orange-400">
                        {k.gangsa}
                      </td>
                      <td className="py-4 px-4 text-right font-black text-lg text-emerald-400">
                        {k.jumlah_mata}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: KEPUTUSAN RASMI & CARIAN ATLET */}
        {tab === 'keputusan' && (
          <section className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={carian}
                onChange={(e) => setCarian(e.target.value)}
                placeholder="Cari nama atlet, no. bib, sekolah/rumah sukan, atau acara..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-3">
              {keputusanDitapis.length === 0 ? (
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-8 text-center text-slate-400 text-sm">
                  Tiada keputusan rasmi ditemui untuk carian ini.
                </div>
              ) : (
                keputusanDitapis.map((kp) => (
                  <div
                    key={kp.id}
                    className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
                      kp.is_pecah_rekod
                        ? 'bg-amber-500/10 border-amber-400/50'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-base shrink-0 ${
                          kp.kedudukan === 1
                            ? 'bg-amber-400 text-slate-950'
                            : kp.kedudukan === 2
                              ? 'bg-slate-300 text-slate-950'
                              : kp.kedudukan === 3
                                ? 'bg-orange-500 text-white'
                                : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {kp.status_atlet === 'OK' ? kp.kedudukan || '-' : kp.status_atlet}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-amber-300">
                          Acara {kp.no_acara} • {kp.nama_acara} ({kp.kategori})
                        </div>
                        <div className="font-bold text-white text-base">
                          {kp.nama_atlet || kp.nama_kontinjen}{' '}
                          {kp.no_bib && (
                            <span className="text-xs font-mono text-slate-400 ml-1">
                              [{kp.no_bib}]
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: kp.warna_hex }}
                          />
                          {kp.nama_kontinjen}
                          {kp.kod_dq && (
                            <span className="text-red-400 font-semibold">• {kp.kod_dq}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right ml-auto">
                      <div className="text-xl font-black text-white">
                        {formatNilai(kp.catatan_nilai, kp.unit)}
                      </div>
                      {kp.is_pecah_rekod && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-black text-amber-300">
                          <Flame className="w-3.5 h-3.5" /> PECAH REKOD!
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* TAB 3: JADUAL ACARA & STATUS BILIK PANGGILAN */}
        {tab === 'jadual' && (
          <section className="grid gap-3 sm:grid-cols-2">
            {acaraAktif.map((ac) => (
              <div
                key={ac.id}
                className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-slate-400">
                      Acara {ac.no_acara} • {ac.peringkat_pusingan}
                    </span>
                    <h3 className="font-bold text-white text-base mt-0.5">
                      {ac.nama_acara} ({ac.kategori})
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase ${
                      ac.status === 'berjalan'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : ac.status === 'panggilan'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50 animate-pulse'
                          : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {ac.status === 'berjalan'
                      ? 'Sedang Berjalan'
                      : ac.status === 'panggilan'
                        ? 'Bilik Panggilan'
                        : 'Akan Datang'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {formatMasa(ac.masa_jadual)}
                  </span>
                  {ac.rekod_nilai && (
                    <span className="text-amber-300 font-semibold">
                      Rekod: {formatNilai(ac.rekod_nilai, ac.unit)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* TAB 4: MEDAN PENGUMUMAN */}
        {tab === 'pengumuman' && (
          <section className="space-y-3">
            {pengumuman.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl p-4 border ${
                  p.jenis === 'pecah_rekod'
                    ? 'bg-amber-500/10 border-amber-400/40'
                    : p.jenis === 'kecemasan'
                      ? 'bg-red-500/10 border-red-500/50'
                      : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" /> {p.tajuk}
                  </span>
                  <span className="text-xs text-slate-400">{formatMasa(p.created_at)}</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{p.mesej}</p>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

export default function LivePortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">Memuatkan siaran langsung...</div>}>
      <LivePortalContent />
    </Suspense>
  );
}
