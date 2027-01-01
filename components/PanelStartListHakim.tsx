'use client';

import {
  Users,
  UserCheck,
  Clock,
  UserX,
  AlertTriangle,
  Megaphone,
} from 'lucide-react';
import {
  CalonGiliranPadang,
  StatusKehadiranCallRoom,
  StatusKeputusanWA,
} from '@/lib/penghakimanFasaA';

export type PenapisStartList = 'SEMUA' | 'HADIR' | 'BELUM_LAPOR' | 'DNS' | 'AMARAN';

export interface RingkasanAtletStartList {
  id: string;
  status_call_room?: StatusKehadiranCallRoom;
  status_wa?: StatusKeputusanWA;
  ada_amaran_typo?: boolean;
}

interface Props {
  senarai: RingkasanAtletStartList[];
  penapis: PenapisStartList;
  onTukarPenapis: (p: PenapisStartList) => void;
  atletSemasa?: CalonGiliranPadang | null;
  atletSeterusnya?: CalonGiliranPadang | null;
  onLompatGiliranSeterusnya?: () => void;
}

export default function PanelStartListHakim({
  senarai,
  penapis,
  onTukarPenapis,
  atletSemasa,
  atletSeterusnya,
  onLompatGiliranSeterusnya,
}: Props) {
  const jumlah = senarai.length;
  const bilHadir = senarai.filter(
    (a) => a.status_call_room === 'HADIR' && a.status_wa !== 'DNS'
  ).length;
  const bilBelum = senarai.filter(
    (a) => (!a.status_call_room || a.status_call_room === 'BELUM_LAPOR') && a.status_wa !== 'DNS'
  ).length;
  const bilDns = senarai.filter(
    (a) => a.status_call_room === 'DNS' || a.status_wa === 'DNS'
  ).length;
  const bilAmaran = senarai.filter((a) => a.ada_amaran_typo).length;

  const butangKelas = (aktif: boolean, warnaAktif: string) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border transition ${
      aktif
        ? warnaAktif
        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
    }`;

  return (
    <div className="space-y-3 print:hidden">
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-400">
            <Users className="w-4 h-4" /> Senarai Penuh Atlet Bertanding (Start List)
          </div>
          <span className="text-[11px] font-semibold text-slate-400">
            Baris bertanda DNS dikunci automatik untuk elak salah taip markah
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onTukarPenapis('SEMUA')}
            className={butangKelas(
              penapis === 'SEMUA',
              'bg-amber-500 text-slate-950 border-amber-400'
            )}
          >
            <Users className="w-3.5 h-3.5" /> Semua ({jumlah})
          </button>

          <button
            type="button"
            onClick={() => onTukarPenapis('HADIR')}
            className={butangKelas(
              penapis === 'HADIR',
              'bg-emerald-500 text-slate-950 border-emerald-400'
            )}
          >
            <UserCheck className="w-3.5 h-3.5" /> Hadir Bilik Panggilan ({bilHadir})
          </button>

          <button
            type="button"
            onClick={() => onTukarPenapis('BELUM_LAPOR')}
            className={butangKelas(
              penapis === 'BELUM_LAPOR',
              'bg-yellow-400 text-slate-950 border-yellow-300'
            )}
          >
            <Clock className="w-3.5 h-3.5" /> Belum Lapor ({bilBelum})
          </button>

          <button
            type="button"
            onClick={() => onTukarPenapis('DNS')}
            className={butangKelas(
              penapis === 'DNS',
              'bg-slate-600 text-white border-slate-500'
            )}
          >
            <UserX className="w-3.5 h-3.5" /> DNS / Tidak Hadir ({bilDns})
          </button>

          {bilAmaran > 0 && (
            <button
              type="button"
              onClick={() => onTukarPenapis('AMARAN')}
              className={butangKelas(
                penapis === 'AMARAN',
                'bg-red-500 text-white border-red-400 animate-pulse'
              )}
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Semak Typo ({bilAmaran})
            </button>
          )}
        </div>
      </div>

      {atletSemasa && (
        <div className="rounded-2xl bg-gradient-to-r from-[#0B1F3A] via-blue-950 to-slate-900 border-2 border-amber-400/70 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
                <Megaphone className="w-3.5 h-3.5" /> Giliran Semasa (Dipanggil)
              </div>
              <div className="text-sm sm:text-base font-black text-white mt-0.5">
                <span className="inline-block px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono mr-2">
                  {atletSemasa.no_bib}
                </span>
                {atletSemasa.nama_atlet}{' '}
                <span className="text-xs font-bold text-blue-200">({atletSemasa.kontinjen})</span>
              </div>
            </div>

            {atletSeterusnya && (
              <div className="border-l border-slate-700 pl-4">
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                  Seterusnya (On Deck)
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5">
                  <span className="font-mono text-emerald-300 mr-1.5">
                    [{atletSeterusnya.no_bib}]
                  </span>
                  {atletSeterusnya.nama_atlet} ({atletSeterusnya.kontinjen})
                </div>
              </div>
            )}
          </div>

          {onLompatGiliranSeterusnya && (
            <button
              type="button"
              onClick={onLompatGiliranSeterusnya}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0"
            >
              Panggil Seterusnya -&gt;
            </button>
          )}
        </div>
      )}
    </div>
  );
}