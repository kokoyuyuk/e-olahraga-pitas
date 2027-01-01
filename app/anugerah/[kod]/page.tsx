'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useEffect, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Award, Flame, Printer, Trophy, Tv, Home, RefreshCw } from 'lucide-react';

interface ButiranPingat {
  no_acara: string;
  nama_acara: string;
  kedudukan: number;
  catatan_nilai: number | null;
  unit: string;
  is_pecah_rekod: boolean;
}

interface CalonAnugerah {
  atlet_id: string;
  nama_penuh: string;
  jantina: 'L' | 'P';
  kategori: string;
  no_bib: string | null;
  nama_kontinjen: string;
  warna_hex: string;
  emas: number;
  perak: number;
  gangsa: number;
  pecah_rekod: number;
  butiran_pingat: ButiranPingat[];
}

interface DataAnugerah {
  kejohanan: {
    nama_kejohanan: string;
    kod_url: string;
    penganjur: string;
    lokasi: string | null;
  };
  olahragawan: CalonAnugerah | null;
  olahragawati: CalonAnugerah | null;
  terbaikKategori: Array<{ kategori: string; pemenang: CalonAnugerah }>;
  cartaAtlet: CalonAnugerah[];
}

function formatCatatan(nilai: number | null, unit: string) {
  if (nilai === null || nilai === undefined) return '';
  const n = Number(nilai);
  if (unit === 'saat') return `${n.toFixed(2)}s`;
  if (unit === 'meter') return `${n.toFixed(2)}m`;
  return `${n.toFixed(1)}`;
}

function KadAnugerahUtama({
  gelaran,
  pemenang,
}: {
  gelaran: string;
  pemenang: CalonAnugerah | null;
}) {
  return (
    <div className="rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 shadow-xl print:bg-white print:text-black print:border-slate-900">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider">
          <Award className="w-4 h-4" /> {gelaran}
        </span>
        {pemenang && pemenang.pecah_rekod > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-black">
            <Flame className="w-3.5 h-3.5" /> {pemenang.pecah_rekod} REKOD BARU
          </span>
        )}
      </div>

      {pemenang ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-black text-white print:text-black">
              {pemenang.nama_penuh}
            </h2>
            <p className="text-sm text-amber-200 print:text-slate-700 font-semibold mt-0.5">
              {pemenang.nama_kontinjen} • Kategori {pemenang.kategori} • Bib {pemenang.no_bib}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 py-2">
              <div className="text-[10px] font-bold text-amber-300 print:text-black">EMAS</div>
              <div className="text-2xl font-black text-amber-400 print:text-black">
                {pemenang.emas}
              </div>
            </div>
            <div className="rounded-xl bg-slate-700/30 border border-slate-600/40 py-2">
              <div className="text-[10px] font-bold text-slate-300 print:text-black">PERAK</div>
              <div className="text-2xl font-black text-slate-100 print:text-black">
                {pemenang.perak}
              </div>
            </div>
            <div className="rounded-xl bg-orange-500/15 border border-orange-500/40 py-2">
              <div className="text-[10px] font-bold text-orange-300 print:text-black">GANGSA</div>
              <div className="text-2xl font-black text-orange-400 print:text-black">
                {pemenang.gangsa}
              </div>
            </div>
            <div className="rounded-xl bg-red-500/15 border border-red-500/40 py-2">
              <div className="text-[10px] font-bold text-red-300 print:text-black">REKOD</div>
              <div className="text-2xl font-black text-red-400 print:text-black">
                {pemenang.pecah_rekod}
              </div>
            </div>
          </div>

          <div className="space-y-1 pt-2 border-t border-white/10 print:border-slate-300">
            {pemenang.butiran_pingat.map((b, i) => (
              <div key={i} className="text-xs flex items-center justify-between gap-2">
                <span className="text-slate-200 print:text-black font-semibold">
                  {b.kedudukan === 1 ? '🥇' : b.kedudukan === 2 ? '🥈' : '🥉'} {b.nama_acara}
                </span>
                <span className="font-mono font-bold text-amber-300 print:text-black">
                  {formatCatatan(b.catatan_nilai, b.unit)} {b.is_pecah_rekod ? '(REKOD BARU)' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-400 py-6 text-center">
          Belum ada keputusan rasmi acara individu yang disahkan.
        </p>
      )}
    </div>
  );
}

function AnugerahContent() {
  const params = useParams<{ kod: string }>();
  const kod = params?.kod || 'demo-pitas';

  const [data, setData] = useState<DataAnugerah | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/anugerah/${encodeURIComponent(kod)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, [kod]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center gap-3">
        <RefreshCw className="w-6 h-6 text-amber-400 animate-spin" />
        <span className="text-sm">Mengira kedudukan Olahragawan & Olahragawati MSSM...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
        <p className="text-slate-300 mb-4">Kejohanan tidak ditemui.</p>
        <Link href="/" className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm">
          Kembali ke Lobi
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:text-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/40 px-4 py-5 print:bg-white print:border-slate-900">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 print:text-black text-xs font-extrabold uppercase tracking-wider">
              <Trophy className="w-4 h-4" /> Keputusan Rasmi Anugerah Khas MSSM
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-xl sm:text-2xl font-black text-white print:text-black mt-0.5">
              {data.kejohanan.nama_kejohanan}
            </h1>
            </div>
            <p className="text-xs text-slate-300 print:text-slate-700">
              Hierarki Rasmi: Emas Individu → Pecah Rekod → Perak → Gangsa (Acara Berpasukan dikecualikan)
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
            >
              <Printer className="w-4 h-4" /> Cetak Rasmi A4
            </button>
            <Link
              href={`/live/${kod}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Tv className="w-3.5 h-3.5 text-amber-400" /> Live
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-6 space-y-8">
        {/* Olahragawan & Olahragawati Keseluruhan */}
        <section className="grid md:grid-cols-2 gap-5">
          <KadAnugerahUtama gelaran="Olahragawan Kejohanan" pemenang={data.olahragawan} />
          <KadAnugerahUtama gelaran="Olahragawati Kejohanan" pemenang={data.olahragawati} />
        </section>

        {/* Atlet Terbaik Mengikut Kategori */}
        {data.terbaikKategori.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-300 print:text-black">
              Atlet Terbaik Mengikut Kategori Umur
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.terbaikKategori.map(({ kategori, pemenang }) => (
                <div
                  key={kategori}
                  className="rounded-xl bg-slate-900 border border-slate-800 p-4 print:bg-white print:border-slate-400"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-black px-2 py-0.5 rounded bg-blue-600/30 text-blue-300 print:text-black print:border print:border-black">
                      TERBAIK {kategori}
                    </span>
                    <span className="text-xs font-bold text-amber-300 print:text-black">
                      {pemenang.emas}E {pemenang.perak}P {pemenang.gangsa}G
                      {pemenang.pecah_rekod > 0 ? ` • ${pemenang.pecah_rekod} RB` : ''}
                    </span>
                  </div>
                  <div className="font-bold text-white print:text-black text-sm">
                    {pemenang.nama_penuh}
                  </div>
                  <div className="text-xs text-slate-400 print:text-slate-700">
                    {pemenang.nama_kontinjen} ({pemenang.no_bib})
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Carta Penuh Calon Individu */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden print:bg-white print:border-slate-400">
          <div className="px-5 py-3.5 border-b border-slate-800 print:border-slate-400">
            <h2 className="text-sm font-black text-white print:text-black">
              Senarai Penuh Pemenang Pingat Individu ({data.cartaAtlet.length} Atlet)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-950/70 text-slate-400 print:bg-slate-200 print:text-black uppercase text-xs border-b border-slate-800">
                  <th className="py-3 px-4 w-10 text-center">#</th>
                  <th className="py-3 px-4">Atlet & Kontinjen</th>
                  <th className="py-3 px-3 text-center">Kat</th>
                  <th className="py-3 px-3 text-center text-amber-400 print:text-black">Emas</th>
                  <th className="py-3 px-3 text-center text-red-400 print:text-black">Rekod</th>
                  <th className="py-3 px-3 text-center">Perak</th>
                  <th className="py-3 px-3 text-center">Gangsa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 print:divide-slate-300">
                {data.cartaAtlet.map((at, idx) => (
                  <tr key={at.atlet_id}>
                    <td className="py-3 px-4 text-center font-bold">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white print:text-black">{at.nama_penuh}</div>
                      <div className="text-xs text-slate-400 print:text-slate-700">
                        {at.nama_kontinjen} • Bib {at.no_bib}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-bold">{at.kategori}</td>
                    <td className="py-3 px-3 text-center font-black text-amber-400 print:text-black">
                      {at.emas}
                    </td>
                    <td className="py-3 px-3 text-center font-black text-red-400 print:text-black">
                      {at.pecah_rekod}
                    </td>
                    <td className="py-3 px-3 text-center font-bold">{at.perak}</td>
                    <td className="py-3 px-3 text-center font-bold">{at.gangsa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function AnugerahPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan pengiraan anugerah MSSM...
        </div>
      }
    >
      <AnugerahContent />
    </Suspense>
  );
}