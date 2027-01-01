'use client';

import { Lock, Unlock, ShieldAlert, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import {
  HasilSemakTypo,
  JenisAcaraHakim,
  SENARAI_KOD_DQ_WA,
  StatusKehadiranCallRoom,
  StatusKeputusanWA,
} from '@/lib/penghakimanFasaA';

interface Props {
  jenis: JenisAcaraHakim;
  statusCallRoom?: StatusKehadiranCallRoom;
  statusWA: StatusKeputusanWA;
  kodDQ?: string;
  amaranTypo?: HasilSemakTypo;
  onTukarStatus: (status: StatusKeputusanWA, kodDQBaru?: string) => void;
  onBukaKunciDNS?: () => void;
}

export default function KawalanStatusWA({
  jenis,
  statusCallRoom = 'BELUM_LAPOR',
  statusWA,
  kodDQ = '',
  amaranTypo,
  onTukarStatus,
  onBukaKunciDNS,
}: Props) {
  const pilihanStatus: StatusKeputusanWA[] =
    jenis === 'balapan' ? ['OK', 'DNS', 'DNF', 'DQ'] : ['OK', 'DNS', 'NM', 'DQ'];

  const senaraiDQ = SENARAI_KOD_DQ_WA.filter((k) =>
    jenis === 'balapan'
      ? k.kategori === 'balapan' || k.kategori === 'umum'
      : k.kategori === 'padang' || k.kategori === 'umum'
  );

  const lencanaCallRoom = () => {
    if (statusCallRoom === 'HADIR') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-black">
          <CheckCircle2 className="w-3 h-3" /> HADIR CALL ROOM
        </span>
      );
    }
    if (statusCallRoom === 'DNS') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-700/80 border border-slate-500 text-slate-200 text-[10px] font-black">
          <Lock className="w-3 h-3" /> DNS CALL ROOM
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-500/15 border border-yellow-500/40 text-yellow-300 text-[10px] font-black">
        <Clock className="w-3 h-3" /> BELUM LAPOR
      </span>
    );
  };

  const warnaButang = (s: StatusKeputusanWA) => {
    const aktif = statusWA === s;
    if (!aktif) return 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white';
    if (s === 'OK') return 'bg-emerald-500 border-emerald-400 text-slate-950';
    if (s === 'DQ') return 'bg-red-600 border-red-400 text-white';
    if (s === 'DNS') return 'bg-slate-500 border-slate-400 text-white';
    return 'bg-amber-500 border-amber-400 text-slate-950';
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {lencanaCallRoom()}

        {statusWA === 'DNS' && statusCallRoom === 'DNS' && onBukaKunciDNS && (
          <button
            type="button"
            onClick={onBukaKunciDNS}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-300 hover:bg-amber-500/25 text-[10px] font-bold"
            title="Atlet sebenarnya hadir di padang? Buka kunci baris ini."
          >
            <Unlock className="w-3 h-3" /> Buka Kunci
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {pilihanStatus.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() =>
              onTukarStatus(s, s === 'DQ' ? kodDQ || senaraiDQ[0]?.kod || 'TR 16.8' : '')
            }
            className={`px-2 py-1 rounded-lg border text-[10px] font-black tracking-wide transition ${warnaButang(
              s
            )}`}
          >
            {s === 'OK' ? 'SAH' : s}
          </button>
        ))}
      </div>

      {statusWA === 'DQ' && (
        <div className="flex items-center gap-1.5 pt-0.5">
          <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <select
            value={kodDQ || senaraiDQ[0]?.kod || ''}
            onChange={(e) => onTukarStatus('DQ', e.target.value)}
            className="w-full max-w-[260px] px-2 py-1 rounded-lg bg-red-950/60 border border-red-500/50 text-[11px] font-bold text-red-200 focus:outline-none"
          >
            {senaraiDQ.map((item) => (
              <option key={item.kod} value={item.kod} className="bg-slate-900 text-white">
                {item.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {amaranTypo && amaranTypo.tahap !== 'ok' && statusWA === 'OK' && (
        <div
          className={`inline-flex items-start gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
            amaranTypo.tahap === 'ralat'
              ? 'bg-red-500/15 border-red-500/50 text-red-300'
              : 'bg-amber-500/15 border-amber-400/50 text-amber-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{amaranTypo.mesej}</span>
        </div>
      )}
    </div>
  );
}