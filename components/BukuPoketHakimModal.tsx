'use client';

import { X, BookOpen, ShieldAlert, Ruler, CheckCircle2 } from 'lucide-react';

export interface RujukanAcara {
  nama_acara: string;
  kategori: string;
  spesifikasi_alatan: string | null;
  kod_rujukan_wa: string | null;
  ringkasan_peraturan: string[] | string | null;
  kod_dq_lazim: string[] | string | null;
}

interface Props {
  terbuka: boolean;
  tutup: () => void;
  acara: RujukanAcara | null;
}

function parseSenarai(data: string[] | string | null | undefined): string[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  try {
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function BukuPoketHakimModal({ terbuka, tutup, acara }: Props) {
  if (!terbuka || !acara) return null;

  const senaraiPeraturan = parseSenarai(acara.ringkasan_peraturan);
  const senaraiDq = parseSenarai(acara.kod_dq_lazim);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl bg-slate-900 border border-amber-400/50 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-950 to-slate-900 px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="text-base font-black text-white">
                Buku Poket Hakim — {acara.nama_acara} ({acara.kategori})
              </h2>
              <p className="text-xs text-amber-300 font-semibold">
                Piawaian KOM / MSSM • {acara.kod_rujukan_wa || 'Peraturan Am MSSM'}
              </p>
            </div>
          </div>
          <button
            onClick={tutup}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Kandungan */}
        <div className="p-5 space-y-5 text-sm">
          {/* Spesifikasi Teknikal */}
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3.5">
            <div className="flex items-center gap-2 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-1.5">
              <Ruler className="w-4 h-4" />
              Spesifikasi Teknikal Alatan / Pagar
            </div>
            <p className="text-white font-semibold leading-relaxed">
              {acara.spesifikasi_alatan ||
                'Rujuk ketetapan rasmi Peraturan Pertandingan Olahraga MSSM bagi kategori ini.'}
            </p>
          </div>

          {/* Senarai Semak Penghakiman */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 mb-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Syarat Sah & Panduan Penghakiman
            </h3>
            {senaraiPeraturan.length > 0 ? (
              <ul className="space-y-2">
                {senaraiPeraturan.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 bg-slate-950/60 border border-slate-800 rounded-lg p-3 text-slate-200"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-400 text-xs italic">
                Tiada nota khusus didaftarkan dalam templat acara ini.
              </p>
            )}
          </div>

          {/* Kod Pembatalan (DQ) Rasmi */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-red-400 mb-2.5 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              Kod Pembatalan Rasmi (DQ / Batal)
            </h3>
            {senaraiDq.length > 0 ? (
              <div className="space-y-2">
                {senaraiDq.map((kod, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-red-200 font-medium text-xs"
                  >
                    {kod}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-xs italic">
                Gunakan kod batal standard WA TR (salah mula, keluar lorong, atau batal teknikal).
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            onClick={tutup}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
          >
            Faham & Kembali Mengadili
          </button>
        </div>
      </div>
    </div>
  );
}