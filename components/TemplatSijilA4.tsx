'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, Flame, ShieldCheck, Trophy } from 'lucide-react';

export interface DataSijilPaparan {
  id: string;
  no_siri: string;
  kategori_sijil:
    | 'atlet_pencapaian'
    | 'atlet_penyertaan'
    | 'pegawai_petugas'
    | 'perasmi_vip'
    | 'penaja_sponsor'
    | 'agensi_ngo';
  gelaran_protokol: string;
  nama_penerima: string;
  no_kp_atau_kod: string;
  organisasi_kontinjen: string;
  peranan_atau_pencapaian: string;
  butiran_tambahan: string;
  is_pecah_rekod: boolean;
  tarikh_dikeluarkan: string;
  nama_kejohanan: string;
  penganjur: string;
  lokasi: string | null;
  tarikh_mula: string;
  tarikh_tamat: string | null;
  nama_penandatangan: string;
  jawatan_penandatangan: string;
}

interface Props {
  sijil: DataSijilPaparan;
  modWarna?: 'eksekutif' | 'jimat';
}

const KONFIG_KATEGORI: Record<
  DataSijilPaparan['kategori_sijil'],
  { tajuk: string; subTajuk: string; ayatPengenalan: string; ayatPenghargaan: string }
> = {
  atlet_pencapaian: {
    tajuk: 'SIJIL PENCAPAIAN',
    subTajuk: 'ANUGERAH KECEMERLANGAN ATLET',
    ayatPengenalan: 'Dengan ini diperakui bahawa',
    ayatPenghargaan: 'telah mencapai kecemerlangan rasmi sebagai',
  },
  atlet_penyertaan: {
    tajuk: 'SIJIL PENYERTAAN',
    subTajuk: 'PENYERTAAN RASMI ATLET',
    ayatPengenalan: 'Dengan ini diperakui bahawa',
    ayatPenghargaan: 'telah mengambil bahagian dengan penuh semangat kesukanan dalam',
  },
  pegawai_petugas: {
    tajuk: 'SIJIL KEHADIRAN & LANTIKAN',
    subTajuk: 'PEGAWAI TEKNIKAL & PETUGAS KEJOHANAN',
    ayatPengenalan: 'Dengan ini diperakui dan dirakamkan setinggi-tinggi penghargaan kepada',
    ayatPenghargaan: 'atas komitmen dan khidmat bakti rasmi sebagai',
  },
  perasmi_vip: {
    tajuk: 'SIJIL PENGHARGAAN',
    subTajuk: 'TETAMU KEHORMAT & PERASMI KEJOHANAN',
    ayatPengenalan: 'Jawatankuasa Pengelola merakamkan setinggi-tinggi penghargaan dan terima kasih kepada',
    ayatPenghargaan: 'atas kesudian menyempurnakan dan menjayakan majlis sebagai',
  },
  penaja_sponsor: {
    tajuk: 'SIJIL PENGHARGAAN PENAJA',
    subTajuk: 'RAKAN TAJAAN & SUMBANGAN KEJOHANAN',
    ayatPengenalan: 'Jawatankuasa Pengelola merakamkan setinggi-tinggi penghargaan dan ucapan terima kasih kepada',
    ayatPenghargaan: 'atas keprihatinan serta sumbangan tajaan yang amat bermakna sebagai',
  },
  agensi_ngo: {
    tajuk: 'SIJIL PENGHARGAAN KHAS',
    subTajuk: 'AGENSI KESELAMATAN, PERUBATAN & RAKAN NGO',
    ayatPengenalan: 'Jawatankuasa Pengelola merakamkan setinggi-tinggi penghargaan dan terima kasih kepada',
    ayatPenghargaan: 'atas kerjasama padu dalam menjamin keselamatan, kebajikan dan kelancaran kejohanan sebagai',
  },
};

function formatTarikhMelayu(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function TemplatSijilA4({ sijil, modWarna = 'jimat' }: Props) {
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const konfig = KONFIG_KATEGORI[sijil.kategori_sijil] || KONFIG_KATEGORI.atlet_pencapaian;
  const pautanSah = `${origin || 'https://e-olahraga-pro.vercel.app'}/sijil/sah/${encodeURIComponent(
    sijil.no_siri
  )}`;

  const isEksekutif = modWarna === 'eksekutif';
  const namaPenuhPapar = sijil.gelaran_protokol
    ? `${sijil.gelaran_protokol} ${sijil.nama_penerima}`
    : sijil.nama_penerima;

  const julatTarikh =
    sijil.tarikh_tamat && sijil.tarikh_tamat !== sijil.tarikh_mula
      ? `${formatTarikhMelayu(sijil.tarikh_mula)} hingga ${formatTarikhMelayu(sijil.tarikh_tamat)}`
      : formatTarikhMelayu(sijil.tarikh_mula);

  return (
    <div
      className={`w-full max-w-[820px] mx-auto aspect-[210/297] p-6 sm:p-8 relative overflow-hidden shadow-2xl print:shadow-none print:max-w-none print:w-[210mm] print:h-[297mm] print:m-0 ${
        isEksekutif
          ? 'bg-gradient-to-br from-slate-950 via-[#0B1F3A] to-slate-950 text-white'
          : 'bg-white text-slate-900'
      }`}
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Bingkai Berganda Emas */}
      <div
        className={`h-full w-full border-4 p-2 flex flex-col justify-between relative ${
          isEksekutif ? 'border-amber-400' : 'border-[#0B1F3A]'
        }`}
      >
        <div
          className={`h-full w-full border-2 p-6 sm:p-8 flex flex-col justify-between ${
            isEksekutif ? 'border-amber-300/60' : 'border-amber-500'
          }`}
        >
          {/* Bahagian Atas: Identiti Penganjur & Tajuk Sijil */}
          <div className="text-center space-y-2">
            <div className="flex justify-center mb-2">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center border-2 ${
                  isEksekutif
                    ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                    : 'bg-[#0B1F3A] border-amber-400 text-amber-400'
                }`}
              >
                <Trophy className="w-8 h-8" />
              </div>
            </div>

            <div
              className={`text-xs font-extrabold uppercase tracking-[0.22em] ${
                isEksekutif ? 'text-amber-300' : 'text-[#0B1F3A]'
              }`}
            >
              {sijil.penganjur}
            </div>

            <h1
              className={`text-3xl sm:text-4xl font-black tracking-wide uppercase pt-1 ${
                isEksekutif ? 'text-amber-400' : 'text-[#0B1F3A]'
              }`}
            >
              {konfig.tajuk}
            </h1>

            <div className="inline-block px-4 py-1 rounded-full bg-amber-500/20 border border-amber-500/60 text-[11px] font-black tracking-widest uppercase text-amber-600 dark:text-amber-300">
              <span className={isEksekutif ? 'text-amber-200' : 'text-[#0B1F3A]'}>
                {konfig.subTajuk}
              </span>
            </div>
          </div>

          {/* Bahagian Tengah: Penerima & Pencapaian */}
          <div className="text-center space-y-4 my-auto py-4">
            <p className={`text-sm italic ${isEksekutif ? 'text-slate-300' : 'text-slate-600'}`}>
              {konfig.ayatPengenalan}
            </p>

            <div className="space-y-1">
              <h2
                className={`text-2xl sm:text-3xl font-black uppercase tracking-tight leading-snug ${
                  isEksekutif ? 'text-white' : 'text-slate-950'
                }`}
              >
                {namaPenuhPapar}
              </h2>
              {sijil.no_kp_atau_kod && (
                <div
                  className={`text-xs font-mono font-bold tracking-widest ${
                    isEksekutif ? 'text-amber-200' : 'text-slate-600'
                  }`}
                >
                  ({sijil.no_kp_atau_kod})
                </div>
              )}
              <div
                className={`text-sm font-extrabold uppercase tracking-wide ${
                  isEksekutif ? 'text-blue-200' : 'text-blue-900'
                }`}
              >
                {sijil.organisasi_kontinjen}
              </div>
            </div>

            <p
              className={`text-sm max-w-lg mx-auto leading-relaxed ${
                isEksekutif ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {konfig.ayatPenghargaan}
            </p>

            {/* Kotak Sorotan Pencapaian / Peranan */}
            <div
              className={`max-w-xl mx-auto rounded-2xl px-5 py-4 border-2 ${
                isEksekutif
                  ? 'bg-amber-400/10 border-amber-400/70'
                  : 'bg-amber-50 border-amber-500'
              }`}
            >
              <div
                className={`text-lg sm:text-xl font-black uppercase ${
                  isEksekutif ? 'text-amber-300' : 'text-[#0B1F3A]'
                }`}
              >
                {sijil.peranan_atau_pencapaian}
              </div>
              {sijil.butiran_tambahan && (
                <div
                  className={`text-xs sm:text-sm font-semibold mt-1 ${
                    isEksekutif ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  {sijil.butiran_tambahan}
                </div>
              )}
              {sijil.is_pecah_rekod && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white text-xs font-black tracking-wider uppercase">
                  <Flame className="w-3.5 h-3.5" /> PEMECAH REKOD BAHARU KEJOHANAN
                </div>
              )}
            </div>

            {/* Maklumat Kejohanan */}
            <div className="pt-2 space-y-0.5">
              <div
                className={`text-xs uppercase font-bold ${
                  isEksekutif ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                sempena
              </div>
              <div
                className={`text-base sm:text-lg font-black uppercase ${
                  isEksekutif ? 'text-white' : 'text-[#0B1F3A]'
                }`}
              >
                {sijil.nama_kejohanan}
              </div>
              <div className={`text-xs font-semibold ${isEksekutif ? 'text-slate-300' : 'text-slate-600'}`}>
                {julatTarikh} {sijil.lokasi ? `• ${sijil.lokasi}` : ''}
              </div>
            </div>
          </div>

          {/* Bahagian Bawah: Kod QR Verifikasi + Tandatangan Rasmi */}
          <div
            className={`pt-4 border-t flex items-end justify-between gap-4 ${
              isEksekutif ? 'border-amber-400/30' : 'border-slate-300'
            }`}
          >
            {/* Pengesahan Digital QR */}
            <div className="flex items-center gap-3 text-left">
              <div className="bg-white p-1.5 rounded-lg border border-slate-300 shrink-0">
                <QRCodeSVG value={pautanSah} size={68} level="M" />
              </div>
              <div className="space-y-0.5">
                <div
                  className={`inline-flex items-center gap-1 text-[10px] font-black uppercase ${
                    isEksekutif ? 'text-emerald-400' : 'text-emerald-700'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> e-SIJIL DISAHKAN DIGITAL
                </div>
                <div
                  className={`text-[10px] font-mono font-bold ${
                    isEksekutif ? 'text-amber-200' : 'text-slate-800'
                  }`}
                >
                  No. Siri: {sijil.no_siri}
                </div>
                <div className={`text-[9px] ${isEksekutif ? 'text-slate-400' : 'text-slate-500'}`}>
                  Imbas QR untuk pengesahan ketulenan & rekod PAJSK / SPLKPM.
                </div>
                <div className={`text-[9px] ${isEksekutif ? 'text-slate-400' : 'text-slate-500'}`}>
                  Tarikh Keluar: {formatTarikhMelayu(sijil.tarikh_dikeluarkan)}
                </div>
              </div>
            </div>

            {/* Ruang Penandatangan */}
            <div className="text-center min-w-[200px]">
              <div className="flex justify-center mb-2">
                <Award
                  className={`w-7 h-7 ${isEksekutif ? 'text-amber-400/80' : 'text-amber-600'}`}
                />
              </div>
              <div
                className={`border-t pt-1.5 ${
                  isEksekutif ? 'border-amber-300/60' : 'border-slate-900'
                }`}
              >
                <div
                  className={`text-xs font-black uppercase ${
                    isEksekutif ? 'text-white' : 'text-slate-950'
                  }`}
                >
                  {sijil.nama_penandatangan}
                </div>
                <div
                  className={`text-[10px] font-semibold leading-tight mt-0.5 ${
                    isEksekutif ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {sijil.jawatan_penandatangan}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}