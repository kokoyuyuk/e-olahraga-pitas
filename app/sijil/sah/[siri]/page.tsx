'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, XCircle, Flame, Award, Home } from 'lucide-react';

interface SijilSahData {
  no_siri: string;
  gelaran_protokol: string;
  nama_penerima: string;
  organisasi_kontinjen: string;
  peranan_atau_pencapaian: string;
  butiran_tambahan: string;
  is_pecah_rekod: boolean;
  tarikh_dikeluarkan: string;
  nama_kejohanan: string;
  kod_url: string;
  penganjur: string;
  nama_penandatangan: string;
}

function SemakSijilContent() {
  const params = useParams<{ siri: string }>();
  const siri = params?.siri || '';

  const [loading, setLoading] = useState(true);
  const [sijil, setSijil] = useState<SijilSahData | null>(null);

  useEffect(() => {
    if (!siri) return;
    fetch(`/api/sijil/sah/${encodeURIComponent(siri)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.sah) setSijil(json.sijil);
      })
      .finally(() => setLoading(false));
  }, [siri]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Menyemak ketulenan e-Sijil dalam pangkalan data rasmi...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
        {sijil ? (
          <>
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-9 h-9 text-emerald-400" />
              </div>
              <div className="inline-block px-3 py-1 rounded-full bg-emerald-500 text-slate-950 font-black text-xs uppercase tracking-wider">
                SIJIL RASMI DISAHKAN TULEN
              </div>
              <p className="text-xs font-mono text-amber-300">No. Siri: {sijil.no_siri}</p>
            </div>

            <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-5 space-y-3 text-sm">
              <div>
                <div className="text-[11px] text-slate-400 uppercase font-bold">Nama Penerima</div>
                <div className="text-lg font-black text-white">
                  {sijil.gelaran_protokol ? `${sijil.gelaran_protokol} ` : ''}
                  {sijil.nama_penerima}
                </div>
                <div className="text-xs text-blue-300 font-semibold">
                  {sijil.organisasi_kontinjen}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <div className="text-[11px] text-slate-400 uppercase font-bold">
                  Pencapaian / Peranan Rasmi
                </div>
                <div className="font-bold text-amber-300 mt-0.5 flex items-center gap-1.5">
                  <Award className="w-4 h-4 shrink-0" /> {sijil.peranan_atau_pencapaian}
                </div>
                {sijil.butiran_tambahan && (
                  <div className="text-xs text-slate-300 mt-1">{sijil.butiran_tambahan}</div>
                )}
                {sijil.is_pecah_rekod && (
                  <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-black">
                    <Flame className="w-3.5 h-3.5" /> PEMECAH REKOD KEJOHANAN
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 text-xs text-slate-300 space-y-1">
                <div>
                  <strong>Kejohanan:</strong> {sijil.nama_kejohanan}
                </div>
                <div>
                  <strong>Penganjur:</strong> {sijil.penganjur}
                </div>
                <div>
                  <strong>Disahkan Oleh:</strong> {sijil.nama_penandatangan}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs">
              <Link
                href={`/sijil/${sijil.kod_url}`}
                className="text-amber-300 hover:underline font-bold"
              >
                ← Portal e-Sijil Kejohanan
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
              >
                <Home className="w-3.5 h-3.5" /> Lobi Utama
              </Link>
            </div>
          </>
        ) : (
          <div className="text-center space-y-4 py-4">
            <XCircle className="w-16 h-16 text-red-500 mx-auto" />
            <h1 className="text-xl font-black text-white">Sijil Tidak Ditemui / Tidak Sah</h1>
            <p className="text-xs text-slate-400">
              Nombor siri <span className="font-mono text-red-300">{decodeURIComponent(siri)}</span>{' '}
              tiada dalam rekod rasmi sistem e-Olahraga Pro.
            </p>
            <Link
              href="/"
              className="inline-block px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-white"
            >
              Kembali ke Lobi
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SemakSijilPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Menyemak ketulenan e-Sijil...
        </div>
      }
    >
      <SemakSijilContent />
    </Suspense>
  );
}