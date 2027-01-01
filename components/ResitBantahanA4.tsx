'use client';
import LogoCetakRasmi from '@/components/LogoCetakRasmi';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Scale, ShieldCheck, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';

export interface DataResitBantahan {
  id: string;
  no_resit: string;
  nama_pelapor: string;
  peranan_pelapor: string;
  no_telefon: string | null;
  lokasi_stesen: string;
  tajuk: string;
  butiran: string;
  dalam_tempoh_30m: boolean | null;
  wang_pertaruhan_status: string;
  jumlah_pertaruhan: string | number;
  kaedah_bayaran: string;
  masa_bayaran: string | null;
  diterima_oleh: string | null;
  masa_pulangan: string | null;
  catatan_kewangan: string | null;
  status_tiket: string;
  keputusan_rasmi: string | null;
  tindakan_oleh: string | null;
  created_at: string;
  no_acara: string | null;
  nama_acara: string | null;
  kategori: string | null;
  nama_kontinjen: string | null;
  kod_kontinjen: string | null;
  nama_kejohanan: string;
  kod_url: string;
  penganjur: string;
  lokasi: string | null;
}

const SATU = ['', 'SATU', 'DUA', 'TIGA', 'EMPAT', 'LIMA', 'ENAM', 'TUJUH', 'LAPAN', 'SEMBILAN'];

function tukarBawahSeribu(n: number): string {
  const bahagian: string[] = [];
  const ratus = Math.floor(n / 100);
  const baki = n % 100;

  if (ratus > 0) {
    bahagian.push(ratus === 1 ? 'SERATUS' : `${SATU[ratus]} RATUS`);
  }

  if (baki >= 10 && baki <= 19) {
    if (baki === 10) bahagian.push('SEPULUH');
    else if (baki === 11) bahagian.push('SEBELAS');
    else bahagian.push(`${SATU[baki - 10]} BELAS`);
  } else {
    const puluh = Math.floor(baki / 10);
    const sa = baki % 10;
    if (puluh > 0) bahagian.push(`${SATU[puluh]} PULUH`);
    if (sa > 0) bahagian.push(SATU[sa]);
  }

  return bahagian.join(' ');
}

function angkaKePerkataanMYR(nilai: number): string {
  if (!Number.isFinite(nilai) || nilai < 0) return 'SIFAR RINGGIT MALAYSIA SAHAJA';
  const ringgit = Math.floor(nilai);
  const sen = Math.round((nilai - ringgit) * 100);

  let teksRinggit = '';
  if (ringgit === 0) {
    teksRinggit = 'SIFAR';
  } else {
    const ribu = Math.floor(ringgit / 1000);
    const baki = ringgit % 1000;
    const bahagian: string[] = [];
    if (ribu > 0) {
      bahagian.push(ribu === 1 ? 'SERIBU' : `${tukarBawahSeribu(ribu)} RIBU`);
    }
    if (baki > 0) {
      bahagian.push(tukarBawahSeribu(baki));
    }
    teksRinggit = bahagian.join(' ');
  }

  if (sen > 0) {
    return `${teksRinggit} RINGGIT MALAYSIA ${tukarBawahSeribu(sen)} SEN SAHAJA`;
  }
  return `${teksRinggit} RINGGIT MALAYSIA SAHAJA`;
}

function formatTarikhMasa(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function ResitBantahanA4({ resit }: { resit: DataResitBantahan }) {
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const jumlah = Number(resit.jumlah_pertaruhan || 200);
  const pautanSah = `${origin || 'https://e-olahraga-pro.vercel.app'}/resit/${encodeURIComponent(
    resit.no_resit
  )}`;

  const statusCop =
    resit.wang_pertaruhan_status === 'dipulangkan'
      ? {
          teks: 'WANG DIPULANGKAN (BANTAHAN DITERIMA)',
          warna: 'border-emerald-700 text-emerald-800 bg-emerald-50',
          icon: RotateCcw,
        }
      : resit.wang_pertaruhan_status === 'dilucuthak'
        ? {
            teks: 'WANG DILUCUTHAK (BANTAHAN DITOLAK)',
            warna: 'border-red-700 text-red-800 bg-red-50',
            icon: XCircle,
          }
        : {
            teks: 'BAYARAN DITERIMA — DALAM SIASATAN JURI',
            warna: 'border-blue-800 text-blue-900 bg-blue-50',
            icon: CheckCircle2,
          };

  const StatusIcon = statusCop.icon;

  return (
    <div
      className="w-full max-w-[820px] mx-auto bg-white text-slate-900 p-6 sm:p-10 shadow-2xl border border-slate-300 print:shadow-none print:border-0 print:max-w-none print:p-6"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* KEPALA RESIT RASMI */}
      <div className="border-b-4 border-[#0B1F3A] pb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-amber-700">
            <Scale className="w-4 h-4" /> JAWATANKUASA PENGELOLA & JURI RAYUAN
          </div>
          <div className="flex flex-col items-center justify-center gap-2 mb-2">
        <LogoCetakRasmi varian="resit" />
        <h1 className="text-xl sm:text-2xl font-black uppercase text-[#0B1F3A] leading-tight">
            {resit.nama_kejohanan}
          </h1>
      </div>
          <p className="text-xs text-slate-600 font-semibold">
            {resit.penganjur} {resit.lokasi ? `• ${resit.lokasi}` : ''}
          </p>
        </div>

        <div className="text-right space-y-1">
          <div className="inline-block px-3 py-1 bg-[#0B1F3A] text-amber-400 text-xs font-black tracking-wider uppercase rounded">
            RESIT RASMI PERTARUHAN
          </div>
          <div className="text-sm font-mono font-black text-slate-950">{resit.no_resit}</div>
          <div className="text-[11px] text-slate-600">
            Ruj. Tiket: <strong className="font-mono">#{resit.id.slice(0, 6).toUpperCase()}</strong>
          </div>
        </div>
      </div>

      {/* COP STATUS KEWANGAN & MASA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border-2 text-xs font-black uppercase tracking-wide ${statusCop.warna}`}
        >
          <StatusIcon className="w-4 h-4 shrink-0" />
          {statusCop.teks}
        </div>
        <div className="text-xs text-slate-600">
          Tarikh & Masa Bayaran:{' '}
          <strong className="text-slate-950">{formatTarikhMasa(resit.masa_bayaran)}</strong>
        </div>
      </div>

      {/* MAKLUMAT PEMBAYAR / KONTINJEN & ACARA */}
      <div className="mt-5 grid sm:grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-300 rounded-xl p-4">
        <div className="space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
            Diterima Daripada (Kontinjen Membantah)
          </div>
          <div className="text-sm font-black text-slate-950">
            {resit.nama_kontinjen
              ? `[${resit.kod_kontinjen}] ${resit.nama_kontinjen}`
              : 'Kontinjen Rasmi'}
          </div>
          <div>
            <strong>Nama Pengurus / Wakil:</strong> {resit.nama_pelapor} ({resit.peranan_pelapor})
          </div>
          {resit.no_telefon && (
            <div>
              <strong>No. Telefon:</strong> <span className="font-mono">{resit.no_telefon}</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5 sm:border-l sm:border-slate-300 sm:pl-4">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
            Butiran Bantahan Teknikal (WA TR 8 / MSSM)
          </div>
          <div className="text-sm font-black text-[#0B1F3A]">
            {resit.nama_acara
              ? `[${resit.no_acara}] ${resit.nama_acara} (${resit.kategori})`
              : resit.lokasi_stesen}
          </div>
          <div>
            <strong>Perkara:</strong> {resit.tajuk}
          </div>
          <div>
            <strong>Pematuhan Tempoh 30 Minit:</strong>{' '}
            <span
              className={`font-black ${
                resit.dalam_tempoh_30m ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {resit.dalam_tempoh_30m ? 'SAH (≤ 30 MINIT)' : 'MELEBIHI 30 MINIT'}
            </span>
          </div>
        </div>
      </div>

      {/* JADUAL BAYARAN */}
      <div className="mt-5">
        <table className="w-full text-xs border-collapse border border-slate-400">
          <thead>
            <tr className="bg-[#0B1F3A] text-white uppercase">
              <th className="border border-slate-400 py-2.5 px-3 text-left">Butiran Bayaran</th>
              <th className="border border-slate-400 py-2.5 px-3 text-center w-32">Kaedah</th>
              <th className="border border-slate-400 py-2.5 px-3 text-right w-36">Jumlah (RM)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-400 py-3 px-3">
                <div className="font-bold text-slate-950">
                  Wang Pertaruhan Bantahan Rasmi (Peraturan World Athletics TR 8 / MSSM)
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                  Asas Bantahan: {resit.butiran}
                </div>
                {resit.catatan_kewangan && (
                  <div className="text-[11px] font-mono text-blue-900 mt-1">
                    Rujukan Bayaran: {resit.catatan_kewangan}
                  </div>
                )}
              </td>
              <td className="border border-slate-400 py-3 px-3 text-center font-bold">
                {resit.kaedah_bayaran || 'Tunai'}
              </td>
              <td className="border border-slate-400 py-3 px-3 text-right font-mono text-base font-black text-slate-950">
                RM {jumlah.toFixed(2)}
              </td>
            </tr>
            <tr className="bg-amber-50">
              <td colSpan={2} className="border border-slate-400 py-2.5 px-3">
                <span className="text-[10px] font-bold uppercase text-slate-600 block">
                  Ringgit Malaysia (Dalam Perkataan):
                </span>
                <span className="font-black text-xs text-[#0B1F3A]">
                  {angkaKePerkataanMYR(jumlah)}
                </span>
              </td>
              <td className="border border-slate-400 py-2.5 px-3 text-right font-mono text-lg font-black text-[#0B1F3A]">
                RM {jumlah.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* KEPUTUSAN RASMI JURI RAYUAN (JIKA SUDAH DIPUTUSKAN) */}
      {resit.keputusan_rasmi && (
        <div className="mt-4 rounded-xl border border-slate-400 bg-slate-50 p-3.5 text-xs space-y-1">
          <div className="font-black uppercase text-[#0B1F3A]">
            Keputusan Rasmi Juri Rayuan ({resit.tindakan_oleh || 'Juri Rayuan'}):
          </div>
          <p className="text-slate-800 leading-relaxed">{resit.keputusan_rasmi}</p>
          {resit.masa_pulangan && (
            <p className="text-[11px] font-bold text-emerald-700 pt-1">
              Tarikh/Masa Pemulangan Wang Pertaruhan: {formatTarikhMasa(resit.masa_pulangan)}
            </p>
          )}
        </div>
      )}

      {/* BAHAGIAN A: PENGESAHAN PENERIMAAN WANG PERTARUHAN */}
      <div className="mt-6 grid grid-cols-2 gap-8 text-xs">
        <div className="space-y-10">
          <div className="font-bold text-slate-700">
            A1. Diserahkan Oleh (Pengurus Pasukan / Wakil):
          </div>
          <div className="border-t border-slate-900 pt-1.5">
            <div className="font-bold uppercase">{resit.nama_pelapor}</div>
            <div className="text-[11px] text-slate-600">
              {resit.nama_kontinjen || 'Kontinjen Membantah'}
            </div>
          </div>
        </div>

        <div className="space-y-10">
          <div className="font-bold text-slate-700">
            A2. Diterima Oleh (Bendahari / Urus Setia):
          </div>
          <div className="border-t border-slate-900 pt-1.5">
            <div className="font-bold uppercase">
              {resit.diterima_oleh || resit.tindakan_oleh || 'Urus Setia / Bendahari Kejohanan'}
            </div>
            <div className="text-[11px] text-slate-600">
              Tarikh: {formatTarikhMasa(resit.masa_bayaran)}
            </div>
          </div>
        </div>
      </div>

      {/* BAHAGIAN B: PENGESAHAN PEMULANGAN / PELUPUSAN WANG (UNTUK AUDIT KEWANGAN) */}
      <div className="mt-6 pt-4 border-t-2 border-dashed border-slate-400">
        <div className="text-[11px] font-black uppercase text-[#0B1F3A] mb-3">
          Bahagian B: Pengesahan Pelupusan / Pemulangan Wang Pertaruhan (Keputusan Juri Rayuan)
        </div>
        <div className="grid grid-cols-2 gap-8 text-xs">
          <div className="space-y-8">
            <div className="text-[11px] text-slate-700">
              [ {resit.wang_pertaruhan_status === 'dipulangkan' ? '✓' : ' '} ] Wang Pertaruhan{' '}
              <strong>RM {jumlah.toFixed(2)}</strong> telah dipulangkan kepada saya (Bantahan
              Diterima).
            </div>
            <div className="border-t border-slate-900 pt-1">
              Tandatangan Penerima Pulangan & Tarikh
            </div>
          </div>
          <div className="space-y-8">
            <div className="text-[11px] text-slate-700">
              [ {resit.wang_pertaruhan_status === 'dilucuthak' ? '✓' : ' '} ] Wang Pertaruhan
              dilucuthak ke Tabung Kejohanan (Bantahan Ditolak — WA TR 8).
            </div>
            <div className="border-t border-slate-900 pt-1">
              Tandatangan Pengerusi Juri Rayuan / Bendahari
            </div>
          </div>
        </div>
      </div>

      {/* PENGESAHAN DIGITAL QR DI BAHAGIAN BAWAH */}
      <div className="mt-6 pt-4 border-t border-slate-300 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-1 bg-white border border-slate-300 rounded-lg shrink-0">
            <QRCodeSVG value={pautanSah} size={62} level="M" />
          </div>
          <div className="text-[10px] text-slate-600 space-y-0.5">
            <div className="inline-flex items-center gap-1 font-black text-emerald-700 uppercase">
              <ShieldCheck className="w-3.5 h-3.5" /> RESIT DIGITAL DISAHKAN e-OLAHRAGA PRO
            </div>
            <div>
              Imbas Kod QR untuk menyemak status terkini bayaran & keputusan rasmi Juri Rayuan.
            </div>
            <div className="font-mono text-slate-800">No. Resit: {resit.no_resit}</div>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 text-right">
          Salinan: Kontinjen / Fail Audit Urus Setia
          <br />
          Dijana automatik oleh Sistem e-Olahraga Pro
        </div>
      </div>
    </div>
  );
}