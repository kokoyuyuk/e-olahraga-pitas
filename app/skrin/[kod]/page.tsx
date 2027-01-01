'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  Trophy,
  Flame,
  Clock,
  Megaphone,
  Maximize2,
  Pause,
  Play,
  SkipForward,
  Medal,
  Award,
  Wifi,
  WifiOff,
  Sparkles,
  Crown,
  Handshake,
} from 'lucide-react';
import { useLiveKejohanan, LivePayload } from '@/hooks/useLiveKejohanan';

interface CalonRingkas {
  nama_penuh: string;
  kategori: string;
  no_bib: string | null;
  nama_kontinjen: string;
  emas: number;
  perak: number;
  gangsa: number;
  pecah_rekod: number;
}

interface DataAnugerahRingkas {
  olahragawan: CalonRingkas | null;
  olahragawati: CalonRingkas | null;
}

function formatNilai(nilai: string | null, unit: string) {
  if (!nilai) return '-';
  const num = Number(nilai);
  if (Number.isNaN(num)) return nilai;
  if (unit === 'saat') return `${num.toFixed(2)}s`;
  if (unit === 'meter') return `${num.toFixed(2)}m`;
  return `${num.toFixed(1)}`;
}

function SkrinBesarContent() {
  const params = useParams<{ kod: string }>();
  const kod = params?.kod || 'demo-pitas';

  const { data: dataLive, loading, error, breakingAlert, tutupAlert } = useLiveKejohanan(kod, 6000);
  const [dataCache, setDataCache] = useState<LivePayload | null>(null);
  const [anugerah, setAnugerah] = useState<DataAnugerahRingkas | null>(null);
  const [pautanLive, setPautanLive] = useState('');

  // 0: Pingat, 1: Keputusan, 2: Podium, 3: Olahragawan, 4: Jadual, 5: Penghargaan Penaja
  const [slaid, setSlaid] = useState(0);
  const [autoPutar, setAutoPutar] = useState(true);
  const [jamSekarang, setJamSekarang] = useState('');

  const cacheKey = `eolahraga_tv_cache_${kod}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setPautanLive(`${window.location.origin}/live/${kod}`);
    try {
      const saved = window.localStorage.getItem(cacheKey);
      if (saved) setDataCache(JSON.parse(saved));
    } catch {
      // Abaikan jika localStorage disekat
    }
  }, [kod, cacheKey]);

  useEffect(() => {
    if (!dataLive) return;
    setDataCache(dataLive);
    try {
      window.localStorage.setItem(cacheKey, JSON.stringify(dataLive));
    } catch {
      // Abaikan jika saiz melebihi had localStorage
    }
  }, [dataLive, cacheKey]);

  useEffect(() => {
    let aktif = true;
    const muatAnugerah = async () => {
      try {
        const res = await fetch(`/api/anugerah/${encodeURIComponent(kod)}`, { cache: 'no-store' });
        if (res.ok && aktif) {
          const json = await res.json();
          setAnugerah({
            olahragawan: json.olahragawan || null,
            olahragawati: json.olahragawati || null,
          });
        }
      } catch {
        // Kekalkan data terakhir
      }
    };
    muatAnugerah();
    const timer = setInterval(muatAnugerah, 20000);
    return () => {
      aktif = false;
      clearInterval(timer);
    };
  }, [kod]);

  useEffect(() => {
    const updateJam = () => {
      setJamSekarang(
        new Date().toLocaleTimeString('ms-MY', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateJam();
    const t = setInterval(updateJam, 1000);
    return () => clearInterval(t);
  }, []);

  const data = dataLive || dataCache;
  const sedangOffline = Boolean(error && dataCache);

  const penajaBar = useMemo(
    () => (data?.penaja || []).filter((p) => p.papar_di_bar),
    [data]
  );

  const penajaSlaid = useMemo(
    () => (data?.penaja || []).filter((p) => p.papar_di_slaid),
    [data]
  );

  const jumlahSlaid = penajaSlaid.length > 0 ? 6 : 5;

  useEffect(() => {
    if (!autoPutar) return;
    const t = setInterval(() => {
      setSlaid((prev) => (prev + 1) % jumlahSlaid);
    }, 12000);
    return () => clearInterval(t);
  }, [autoPutar, jumlahSlaid]);

  const tickerItems = useMemo(
    () => (data?.pengumuman || []).filter((p) => p.papar_di_ticker),
    [data]
  );

  const senaraiPodium = useMemo(() => {
    if (!data?.keputusanTerkini) return [];
    const map = new Map<
      string,
      {
        kunci: string;
        noAcara: string;
        namaAcara: string;
        kategori: string;
        unit: string;
        pemenang: typeof data.keputusanTerkini;
      }
    >();

    for (const kp of data.keputusanTerkini) {
      if (!kp.kedudukan || kp.kedudukan > 3 || kp.status_atlet !== 'OK') continue;
      const kunci = `${kp.no_acara}-${kp.kategori}`;
      if (!map.has(kunci)) {
        map.set(kunci, {
          kunci,
          noAcara: kp.no_acara,
          namaAcara: kp.nama_acara,
          kategori: kp.kategori,
          unit: kp.unit,
          pemenang: [],
        });
      }
      map.get(kunci)!.pemenang.push(kp);
    }

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        pemenang: g.pemenang.sort((a, b) => (a.kedudukan || 9) - (b.kedudukan || 9)),
      }))
      .slice(0, 2);
  }, [data]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  if ((loading && !data) || !data) {
    return (
      <div className="h-screen w-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 text-amber-400 mx-auto mb-4 animate-bounce" />
          <p className="text-2xl font-bold tracking-wide">Memuatkan Paparan Skrin Padang Pro...</p>
        </div>
      </div>
    );
  }

  const { kejohanan, kontinjen, acaraAktif, keputusanTerkini } = data;
  const maxMata = Math.max(...kontinjen.map((k) => k.jumlah_mata), 1);

  const penajaUtama = penajaSlaid.filter((p) => p.tahap_tajaan === 'utama');
  const penajaLain = penajaSlaid.filter((p) => p.tahap_tajaan !== 'utama');

  const tajukSlaid = [
    'PAPAN PUNGUTAN PINGAT & KEDUDUKAN SEMASA',
    'KEPUTUSAN RASMI TERKINI & SOROTAN REKOD',
    'PANGGILAN PODIUM PENYAMPAIAN HADIAH',
    'SOROTAN OLAHRAGAWAN & OLAHRAGAWATI MSSM',
    'STATUS ACARA SEMASA & BILIK PANGGILAN',
    'PENGHARGAAN PENAJA UTAMA & RAKAN STRATEGIK',
  ];

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-950 text-white select-none relative">
      <style>{`
        @keyframes tvMarquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-tv-marquee {
          display: inline-flex;
          white-space: nowrap;
          animation: tvMarquee 36s linear infinite;
        }
        .animate-sponsor-marquee {
          display: inline-flex;
          white-space: nowrap;
          animation: tvMarquee 28s linear infinite;
        }
      `}</style>

      {/* OVERLAY SKRIN PENUH PECAH REKOD / KECEMASAN */}
      {breakingAlert && (
        <div
          onClick={tutupAlert}
          className="fixed inset-0 z-50 bg-gradient-to-br from-amber-600 via-red-900 to-slate-950 flex flex-col items-center justify-center p-12 text-center cursor-pointer"
        >
          <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-amber-300 text-slate-950 font-black text-xl tracking-widest uppercase mb-6 shadow-xl">
            <Flame className="w-7 h-7" />
            {breakingAlert.jenis === 'pecah_rekod'
              ? 'PECAH REKOD KEJOHANAN!'
              : 'MAKLUMAN PENTING URUS SETIA'}
          </div>
          <h1 className="text-5xl lg:text-6xl font-black text-white drop-shadow mb-6 max-w-5xl">
            {breakingAlert.tajuk}
          </h1>
          <p className="text-2xl lg:text-3xl text-amber-100 font-semibold max-w-4xl leading-relaxed">
            {breakingAlert.mesej}
          </p>
        </div>
      )}

      {/* BAR ATAS SIARAN */}
      <header className="px-8 py-3.5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b-2 border-amber-500/60 flex items-center justify-between gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-3">
            {sedangOffline ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded bg-amber-500 text-slate-950 text-xs font-black tracking-wider">
                <WifiOff className="w-3.5 h-3.5" /> MOD SANDARAN
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-0.5 rounded bg-red-600 text-white text-xs font-black tracking-widest">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                <Wifi className="w-3.5 h-3.5" /> LIVE
              </span>
            )}
            <span className="text-amber-400 font-extrabold text-sm tracking-widest uppercase">
              {tajukSlaid[slaid]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="md" />
              <h1 className="text-2xl lg:text-3xl font-black tracking-tight mt-0.5">
            {kejohanan.nama_kejohanan}
          </h1>
            </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-mono font-black text-amber-300">{jamSekarang}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider">
              {kejohanan.penganjur}
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-700">
            <button
              onClick={() => setAutoPutar((v) => !v)}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-200"
              title={autoPutar ? 'Jeda Slaid' : 'Main Auto-Slaid'}
            >
              {autoPutar ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setSlaid((p) => (p + 1) % jumlahSlaid)}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-200"
              title="Slaid Seterusnya"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg hover:bg-slate-800 text-amber-400"
              title="Skrin Penuh"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* KANDUNGAN SLAID UTAMA */}
      <main className="flex-1 p-5 lg:p-6 overflow-hidden flex flex-col justify-center pr-5 lg:pr-44">
        {/* SLAID 0: PAPAN PINGAT */}
        {slaid === 0 && (
          <div className="grid gap-3 max-w-6xl w-full mx-auto">
            {kontinjen.slice(0, 6).map((k, idx) => (
              <div
                key={k.id}
                className="rounded-2xl bg-slate-900/90 border border-slate-800 px-6 py-3 flex items-center gap-5 shadow-lg"
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-2xl font-black shrink-0 ${
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : idx === 1
                        ? 'bg-slate-300 text-slate-950'
                        : idx === 2
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {idx + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: k.warna_hex }}
                    />
                    <h2 className="text-xl lg:text-2xl font-black truncate">{k.nama}</h2>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${Math.round((k.jumlah_mata / maxMata) * 100)}%`,
                        backgroundColor: k.warna_hex,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 text-center shrink-0">
                  <div className="bg-amber-500/15 border border-amber-400/30 rounded-xl px-3 py-1 min-w-[66px]">
                    <div className="text-[10px] font-bold text-amber-300">EMAS</div>
                    <div className="text-2xl font-black text-amber-400">{k.emas}</div>
                  </div>
                  <div className="bg-slate-700/30 border border-slate-600/40 rounded-xl px-3 py-1 min-w-[66px]">
                    <div className="text-[10px] font-bold text-slate-300">PERAK</div>
                    <div className="text-2xl font-black text-slate-100">{k.perak}</div>
                  </div>
                  <div className="bg-orange-500/15 border border-orange-500/30 rounded-xl px-3 py-1 min-w-[66px]">
                    <div className="text-[10px] font-bold text-orange-300">GANGSA</div>
                    <div className="text-2xl font-black text-orange-400">{k.gangsa}</div>
                  </div>
                  <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-3 py-1 min-w-[78px]">
                    <div className="text-[10px] font-bold text-emerald-300">MATA</div>
                    <div className="text-2xl font-black text-emerald-400">{k.jumlah_mata}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SLAID 1: KEPUTUSAN TERKINI */}
        {slaid === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-6xl w-full mx-auto">
            {keputusanTerkini.slice(0, 6).map((kp) => (
              <div
                key={kp.id}
                className={`rounded-2xl p-4 border-2 flex items-center justify-between gap-4 ${
                  kp.is_pecah_rekod
                    ? 'bg-gradient-to-r from-amber-500/20 to-slate-900 border-amber-400'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-black shrink-0 ${
                      kp.kedudukan === 1
                        ? 'bg-amber-400 text-slate-950'
                        : kp.kedudukan === 2
                          ? 'bg-slate-300 text-slate-950'
                          : 'bg-orange-500 text-white'
                    }`}
                  >
                    {kp.kedudukan || <Medal className="w-6 h-6" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-300">
                      Acara {kp.no_acara} • {kp.nama_acara} ({kp.kategori})
                    </div>
                    <div className="text-lg font-black text-white truncate">
                      {kp.nama_atlet || kp.nama_kontinjen}
                    </div>
                    <div className="text-xs text-slate-300 flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: kp.warna_hex }}
                      />
                      {kp.nama_kontinjen}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-2xl font-black text-white">
                    {formatNilai(kp.catatan_nilai, kp.unit)}
                  </div>
                  {kp.is_pecah_rekod && (
                    <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[11px] font-black">
                      <Flame className="w-3 h-3" /> REKOD BARU!
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SLAID 2: PANGGILAN PODIUM PENYAMPAIAN HADIAH */}
        {slaid === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl w-full mx-auto">
            {senaraiPodium.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-slate-400 text-xl font-bold">
                Menunggu acara tamat untuk panggilan penyampaian hadiah...
              </div>
            ) : (
              senaraiPodium.map((g) => (
                <div
                  key={g.kunci}
                  className="rounded-3xl bg-gradient-to-br from-blue-950/80 via-slate-900 to-slate-950 border-2 border-amber-400/60 p-5 space-y-3.5 shadow-2xl"
                >
                  <div className="border-b border-amber-400/30 pb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-300 uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" /> Sedia ke Pentas Hadiah
                    </span>
                    <h2 className="text-2xl font-black text-white mt-0.5">
                      [{g.noAcara}] {g.namaAcara} ({g.kategori})
                    </h2>
                  </div>
                  <div className="space-y-2.5">
                    {g.pemenang.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-slate-950/80 border border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`px-3 py-1 rounded-xl text-xs font-black shrink-0 ${
                              p.kedudukan === 1
                                ? 'bg-amber-400 text-slate-950'
                                : p.kedudukan === 2
                                  ? 'bg-slate-300 text-slate-950'
                                  : 'bg-orange-500 text-white'
                            }`}
                          >
                            {p.kedudukan === 1 ? 'EMAS' : p.kedudukan === 2 ? 'PERAK' : 'GANGSA'}
                          </span>
                          <div className="min-w-0">
                            <div className="text-lg font-black text-white truncate">
                              {p.nama_atlet || p.nama_kontinjen}
                            </div>
                            <div className="text-xs text-slate-400">{p.nama_kontinjen}</div>
                          </div>
                        </div>
                        <div className="text-xl font-black text-amber-300 shrink-0">
                          {formatNilai(p.catatan_nilai, g.unit)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SLAID 3: SOROTAN OLAHRAGAWAN & OLAHRAGAWATI SEMASA */}
        {slaid === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl w-full mx-auto">
            {[
              { tajuk: 'PENDAHULU OLAHRAGAWAN', calon: anugerah?.olahragawan || null },
              { tajuk: 'PENDAHULU OLAHRAGAWATI', calon: anugerah?.olahragawati || null },
            ].map(({ tajuk, calon }) => (
              <div
                key={tajuk}
                className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 border-2 border-amber-400 p-6 flex flex-col justify-between gap-5 shadow-2xl"
              >
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-widest w-fit">
                  <Award className="w-4 h-4" /> {tajuk}
                </div>

                {calon ? (
                  <>
                    <div>
                      <h2 className="text-3xl font-black text-white leading-tight">
                        {calon.nama_penuh}
                      </h2>
                      <p className="text-base text-amber-200 font-bold mt-1">
                        {calon.nama_kontinjen} • Kategori {calon.kategori} ({calon.no_bib})
                      </p>
                    </div>
                    <div className="grid grid-cols-4 gap-3 text-center">
                      <div className="rounded-2xl bg-amber-500/20 border border-amber-400/50 py-2.5">
                        <div className="text-xs font-bold text-amber-300">EMAS</div>
                        <div className="text-3xl font-black text-amber-400">{calon.emas}</div>
                      </div>
                      <div className="rounded-2xl bg-red-500/20 border border-red-400/50 py-2.5">
                        <div className="text-xs font-bold text-red-300">REKOD</div>
                        <div className="text-3xl font-black text-red-400">{calon.pecah_rekod}</div>
                      </div>
                      <div className="rounded-2xl bg-slate-700/40 border border-slate-500/40 py-2.5">
                        <div className="text-xs font-bold text-slate-300">PERAK</div>
                        <div className="text-3xl font-black text-white">{calon.perak}</div>
                      </div>
                      <div className="rounded-2xl bg-orange-500/20 border border-orange-400/50 py-2.5">
                        <div className="text-xs font-bold text-orange-300">GANGSA</div>
                        <div className="text-3xl font-black text-orange-400">{calon.gangsa}</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-slate-400 text-lg py-8">
                    Menunggu keputusan rasmi acara individu disahkan...
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* SLAID 4: JADUAL & BILIK PANGGILAN */}
        {slaid === 4 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 max-w-6xl w-full mx-auto">
            {acaraAktif.slice(0, 6).map((ac) => (
              <div
                key={ac.id}
                className={`rounded-2xl p-5 border-2 flex flex-col justify-between gap-3 ${
                  ac.status === 'panggilan'
                    ? 'bg-amber-500/15 border-amber-400'
                    : ac.status === 'berjalan'
                      ? 'bg-emerald-500/15 border-emerald-400'
                      : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-bold text-slate-300">
                      ACARA {ac.no_acara}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                        ac.status === 'panggilan'
                          ? 'bg-amber-400 text-slate-950 animate-pulse'
                          : ac.status === 'berjalan'
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {ac.status === 'panggilan'
                        ? 'BILIK PANGGILAN'
                        : ac.status === 'berjalan'
                          ? 'SEDANG BERJALAN'
                          : 'SETERUSNYA'}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white">
                    {ac.nama_acara} ({ac.kategori})
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">{ac.peringkat_pusingan}</p>
                </div>

                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <Clock className="w-3.5 h-3.5" />
                    {ac.masa_jadual
                      ? new Date(ac.masa_jadual).toLocaleTimeString('ms-MY', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '-'}
                  </span>
                  {ac.rekod_nilai && (
                    <span className="font-bold text-amber-300">
                      Rekod: {formatNilai(ac.rekod_nilai, ac.unit)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SLAID 5: PENGHARGAAN KHAS PENAJA & RAKAN STRATEGIK */}
        {slaid === 5 && penajaSlaid.length > 0 && (
          <div className="max-w-6xl w-full mx-auto space-y-5">
            <div className="text-center">
              <span className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-widest">
                <Handshake className="w-4 h-4" /> Setinggi-tinggi Penghargaan & Terima Kasih
              </span>
            </div>

            {/* Penaja Utama (Platinum) */}
            {penajaUtama.length > 0 && (
              <div
                className={`grid gap-4 ${
                  penajaUtama.length === 1 ? 'max-w-3xl mx-auto' : 'lg:grid-cols-2'
                }`}
              >
                {penajaUtama.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-3xl bg-gradient-to-r from-amber-500/20 via-blue-950/90 to-slate-900 border-2 border-amber-400 p-6 flex items-center gap-6 shadow-2xl"
                  >
                    {p.media_url && (
                      <div className="bg-white rounded-2xl p-3 w-36 h-28 flex items-center justify-center shrink-0 shadow-lg">
                        <img
                          src={p.media_url}
                          alt={p.nama_penaja}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase mb-2">
                        <Crown className="w-3.5 h-3.5" /> PENAJA UTAMA
                      </div>
                      <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">
                        {p.nama_penaja}
                      </h2>
                      <p className="text-sm font-bold text-amber-300 mt-1">{p.jenis_sumbangan}</p>
                      {p.slogan && (
                        <p className="text-sm text-slate-200 italic mt-1">"{p.slogan}"</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Penaja Rasmi & Rakan Strategik */}
            {penajaLain.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {penajaLain.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-slate-900/90 border border-slate-700 p-4 flex items-center gap-4"
                  >
                    {p.media_url && (
                      <div className="bg-white rounded-xl p-2 w-20 h-16 flex items-center justify-center shrink-0">
                        <img
                          src={p.media_url}
                          alt={p.nama_penaja}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                        {p.tahap_tajaan === 'rasmi' ? 'PENAJA RASMI' : 'RAKAN STRATEGIK'}
                      </div>
                      <div className="text-base font-black text-white truncate">
                        {p.nama_penaja}
                      </div>
                      <div className="text-xs text-slate-300 truncate">{p.jenis_sumbangan}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* KOD QR STATIK PENJURU KANAN */}
      {pautanLive && (
        <div className="hidden lg:flex fixed right-5 bottom-32 z-30 flex-col items-center bg-white text-slate-950 p-2.5 rounded-2xl shadow-2xl border-2 border-amber-400">
          <QRCodeSVG value={pautanLive} size={102} level="M" />
          <span className="text-[10px] font-black uppercase tracking-tight mt-1.5">
            IMBAS LIVE SKOR
          </span>
          <span className="text-[9px] text-slate-600 font-semibold">Keputusan di Telefon</span>
        </div>
      )}

      {/* BAHAGIAN BAWAH: PENUNJUK SLAID + JALUR PENAJA KEKAL + LIVE NEWS TICKER */}
      <footer className="shrink-0">
        <div className="flex justify-center gap-2 pb-1.5">
          {Array.from({ length: jumlahSlaid }).map((_, i) => (
            <button
              key={i}
              onClick={() => setSlaid(i)}
              className={`h-2 rounded-full transition-all ${
                slaid === i ? 'w-10 bg-amber-400' : 'w-2.5 bg-slate-700'
              }`}
              aria-label={`Slaid ${i + 1}`}
            />
          ))}
        </div>

        {/* JALUR PENGHARGAAN PENAJA KEKAL (SENTIASA TERPAPAR) */}
        {penajaBar.length > 0 && (
          <div className="bg-slate-900/95 border-t border-amber-500/40 py-2 px-4 flex items-center gap-4 overflow-hidden">
            <div className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black uppercase tracking-wider">
              <Handshake className="w-3.5 h-3.5" /> DITAJA OLEH
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="animate-sponsor-marquee items-center">
                {[...penajaBar, ...penajaBar].map((p, idx) => (
                  <div
                    key={`${p.id}-${idx}`}
                    className="inline-flex items-center gap-2.5 mx-4 px-3 py-1 rounded-xl bg-white/95 text-slate-950 shadow-sm border border-amber-300/60"
                  >
                    {p.media_url ? (
                      <img
                        src={p.media_url}
                        alt={p.nama_penaja}
                        className="h-7 max-w-[96px] object-contain"
                      />
                    ) : (
                      <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <div className="leading-tight pr-1">
                      <div className="text-xs font-black text-slate-950">{p.nama_penaja}</div>
                      <div className="text-[10px] font-bold text-blue-900">{p.jenis_sumbangan}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LIVE NEWS TICKER */}
        <div className="bg-amber-400 text-slate-950 py-2.5 overflow-hidden border-t-2 border-amber-200">
          <div className="animate-tv-marquee text-base lg:text-lg font-extrabold">
            {(tickerItems.length > 0
              ? [...tickerItems, ...tickerItems]
              : [
                  {
                    id: 'default',
                    tajuk: 'e-OLAHRAGA PRO LIVE',
                    mesej: 'Selamat datang ke siaran langsung rasmi kejohanan olahraga tanpa kertas.',
                  },
                ]
            ).map((item, idx) => (
              <span key={`${item.id}-${idx}`} className="inline-flex items-center mx-10">
                <Megaphone className="w-5 h-5 mr-2.5 shrink-0" />
                <span className="font-black uppercase mr-2">[{item.tajuk}]</span>
                <span>{item.mesej}</span>
              </span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function SkrinBesarPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen bg-slate-950 text-white flex items-center justify-center text-xl font-bold">
          Memuatkan paparan skrin besar padang...
        </div>
      }
    >
      <SkrinBesarContent />
    </Suspense>
  );
}