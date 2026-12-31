'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Printer, Receipt, Home, AlertCircle } from 'lucide-react';
import ResitBantahanA4, { DataResitBantahan } from '@/components/ResitBantahanA4';

function ResitContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id || '';

  const [resit, setResit] = useState<DataResitBantahan | null>(null);
  const [loading, setLoading] = useState(true);
  const [ralat, setRalat] = useState('');

  useEffect(() => {
    if (!id) return;
    fetch(`/api/resit/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then(async (r) => {
        const json = await r.json();
        if (r.ok && json.resit) {
          setResit(json.resit);
        } else {
          setRalat(json.error || 'Resit tidak ditemui.');
        }
      })
      .catch(() => setRalat('Gagal menyambung ke pelayan.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Memuatkan Resit Rasmi Wang Pertaruhan Bantahan...
      </div>
    );
  }

  if (!resit) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-6 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-lg font-black text-white">Resit Rasmi Belum Tersedia</h1>
          <p className="text-xs text-slate-400">{ralat}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
          >
            <Home className="w-3.5 h-3.5" /> Kembali ke Lobi Utama
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 py-6 px-4 print:bg-white print:p-0">
      {/* Bar Tindakan (Disembunyikan semasa cetak) */}
      <div className="max-w-[820px] mx-auto mb-4 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase">
          <Receipt className="w-4 h-4" /> Resit Rasmi: {resit.no_resit}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
          >
            <Printer className="w-4 h-4" /> Cetak / Simpan PDF A4
          </button>
          <Link
            href="/admin/aduan"
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
          >
            Bilik Kawalan
          </Link>
        </div>
      </div>

      {/* Dokumen Resit A4 */}
      <ResitBantahanA4 resit={resit} />
    </div>
  );
}

export default function ResitPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Menyediakan Resit Rasmi...
        </div>
      }
    >
      <ResitContent />
    </Suspense>
  );
}