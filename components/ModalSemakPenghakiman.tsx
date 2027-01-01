'use client';

import { useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, Send, ShieldCheck, X } from 'lucide-react';
import { ItemSemakPenghakiman, JenisAcaraHakim } from '@/lib/penghakimanFasaA';

interface Props {
  buka: boolean;
  namaAcara: string;
  jenis: JenisAcaraHakim;
  senarai: ItemSemakPenghakiman[];
  sedangSimpan?: boolean;
  onTutup: () => void;
  onSahkanHantar: () => void;
}

export default function ModalSemakPenghakiman({
  buka,
  namaAcara,
  jenis,
  senarai,
  sedangSimpan = false,
  onTutup,
  onSahkanHantar,
}: Props) {
  const [sahkanAmaran, setSahkanAmaran] = useState(false);

  if (!buka) return null;

  const senaraiRalat = senarai.filter(
    (a) => a.status_wa === 'OK' && a.amaran_typo.tahap === 'ralat'
  );
  const senaraiAmaran = senarai.filter(
    (a) => a.status_wa === 'OK' && a.amaran_typo.tahap === 'amaran'
  );
  const senaraiTertinggal = senarai.filter(
    (a) =>
      a.status_wa === 'OK' &&
      !a.catatan_paparan.trim() &&
      a.status_call_room !== 'DNS'
  );

  const bilSah = senarai.filter((a) => a.status_wa === 'OK' && a.catatan_paparan.trim()).length;
  const bilDns = senarai.filter((a) => a.status_wa === 'DNS').length;
  const bilDnfNm = senarai.filter((a) => a.status_wa === 'DNF' || a.status_wa === 'NM').length;
  const bilDq = senarai.filter((a) => a.status_wa === 'DQ').length;

  const perluTandakanAmaran = senaraiAmaran.length > 0 || senaraiTertinggal.length > 0;
  const butangDisekat =
    sedangSimpan || senaraiRalat.length > 0 || (perluTandakanAmaran && !sahkanAmaran);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden">
        {/* Kepala Modal */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0B1F3A] to-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-[11px] font-black uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> Semakan Pra-Simpan Hakim (Fasa A)
            </div>
            <h2 className="text-base sm:text-lg font-black text-white mt-0.5">{namaAcara}</h2>
          </div>
          <button
            type="button"
            onClick={onTutup}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            aria-label="Tutup semakan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Isi Modal */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Ringkasan Angka */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-center">
              <div className="text-xl font-black text-emerald-400">{bilSah}</div>
              <div className="text-[10px] font-bold uppercase text-slate-300">Catatan Sah</div>
            </div>
            <div className="rounded-xl bg-slate-800 border border-slate-700 p-3 text-center">
              <div className="text-xl font-black text-slate-200">{bilDns}</div>
              <div className="text-[10px] font-bold uppercase text-slate-400">DNS</div>
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-center">
              <div className="text-xl font-black text-amber-300">{bilDnfNm}</div>
              <div className="text-[10px] font-bold uppercase text-slate-300">
                {jenis === 'balapan' ? 'DNF' : 'NM'}
              </div>
            </div>
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-center">
              <div className="text-xl font-black text-red-400">{bilDq}</div>
              <div className="text-[10px] font-bold uppercase text-slate-300">DQ (Batal)</div>
            </div>
          </div>

          {/* Sekatan Ralat Format */}
          {senaraiRalat.length > 0 && (
            <div className="rounded-xl bg-red-500/15 border border-red-500/50 p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-red-300">
                <Ban className="w-4 h-4" /> RALAT FORMAT WAJIB DIBETULKAN ({senaraiRalat.length})
              </div>
              {senaraiRalat.map((a) => (
                <div key={a.id} className="text-xs text-red-200">
                  • <strong>[{a.no_bib}] {a.nama_atlet}</strong>: {a.amaran_typo.mesej}
                </div>
              ))}
            </div>
          )}

          {/* Amaran Typo Luar Biasa */}
          {senaraiAmaran.length > 0 && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-300">
                <AlertTriangle className="w-4 h-4" /> AMARAN CATATAN LUAR BIASA ({senaraiAmaran.length})
              </div>
              {senaraiAmaran.map((a) => (
                <div key={a.id} className="text-xs text-amber-100">
                  • <strong>[{a.no_bib}] {a.nama_atlet}</strong>: {a.amaran_typo.mesej}
                </div>
              ))}
            </div>
          )}

          {/* Atlet Aktif Belum Ada Catatan / Status */}
          {senaraiTertinggal.length > 0 && (
            <div className="rounded-xl bg-yellow-500/10 border border-yellow-500/40 p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-yellow-300">
                <AlertTriangle className="w-4 h-4" /> {senaraiTertinggal.length} Atlet Belum Diisi Catatan atau Status DNS/DNF/NM
              </div>
              <div className="text-xs text-yellow-100">
                {senaraiTertinggal.map((a) => `[${a.no_bib}] ${a.nama_atlet}`).join(', ')}
              </div>
            </div>
          )}

          {/* Jadual Ringkas Senarai Penuh */}
          <div className="rounded-xl border border-slate-800 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="px-3 py-2">Lor/Gil</th>
                  <th className="px-3 py-2">Bib &amp; Nama Atlet</th>
                  <th className="px-3 py-2">Kontinjen</th>
                  <th className="px-3 py-2 text-right">Catatan / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/60">
                {senarai.map((a, idx) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-mono text-slate-400">
                      {a.lorong_atau_giliran ?? idx + 1}
                    </td>
                    <td className="px-3 py-2 font-bold text-white">
                      <span className="font-mono text-amber-300 mr-1.5">[{a.no_bib}]</span>
                      {a.nama_atlet}
                    </td>
                    <td className="px-3 py-2 text-slate-300">{a.kontinjen}</td>
                    <td className="px-3 py-2 text-right font-mono font-black">
                      {a.status_wa === 'OK' ? (
                        <span className="text-emerald-300">
                          {a.catatan_paparan.trim() || '—'}
                        </span>
                      ) : (
                        <span className="text-red-300">
                          {a.status_wa}
                          {a.status_wa === 'DQ' && a.kod_dq ? ` (${a.kod_dq})` : ''}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {perluTandakanAmaran && senaraiRalat.length === 0 && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 cursor-pointer text-xs text-amber-200">
              <input
                type="checkbox"
                checked={sahkanAmaran}
                onChange={(e) => setSahkanAmaran(e.target.checked)}
                className="mt-0.5 rounded accent-amber-500"
              />
              <span>
                Saya telah menyemak semua amaran catatan/atlet di atas dan mengesahkan maklumat
                ini tepat untuk disimpan.
              </span>
            </label>
          )}
        </div>

        {/* Kaki Modal */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onTutup}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
          >
            Kembali Semak
          </button>
          <button
            type="button"
            disabled={butangDisekat}
            onClick={onSahkanHantar}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs"
          >
            {sedangSimpan ? (
              'Menyimpan...'
            ) : (
              <>
                {senaraiRalat.length === 0 && !perluTandakanAmaran ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Sahkan &amp; Simpan Keputusan
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}