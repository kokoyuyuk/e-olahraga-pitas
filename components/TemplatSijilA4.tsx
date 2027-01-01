/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, Flame, ShieldCheck } from 'lucide-react';
import LogoCetakRasmi from '@/components/LogoCetakRasmi';
import { AsetJenama, muatAsetJenama } from '@/lib/jenamaClient';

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
  kodKejohanan?: string;
  asetOverride?: Partial<AsetJenama>;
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
    ayatPengenalan:
      'Jawatankuasa Pengelola merakamkan setinggi-tinggi penghargaan dan terima kasih kepada',
    ayatPenghargaan: 'atas kesudian menyempurnakan dan menjayakan majlis sebagai',
  },
  penaja_sponsor: {
    tajuk: 'SIJIL PENGHARGAAN PENAJA',
    subTajuk: 'RAKAN TAJAAN & SUMBANGAN KEJOHANAN',
    ayatPengenalan:
      'Jawatankuasa Pengelola merakamkan setinggi-tinggi penghargaan dan ucapan terima kasih kepada',
    ayatPenghargaan: 'atas keprihatinan serta sumbangan tajaan yang amat bermakna sebagai',
  },
  agensi_ngo: {
    tajuk: 'SIJIL PENGHARGAAN KHAS',
    subTajuk: 'AGENSI KESELAMATAN, PERUBATAN & RAKAN NGO',
    ayatPengenalan:
      'Jawatankuasa Pengelola merakamkan setinggi-tinggi penghargaan dan terima kasih kepada',
    ayatPenghargaan:
      'atas kerjasama padu dalam menjamin keselamatan, kebajikan dan kelancaran kejohanan sebagai',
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

export default function TemplatSijilA4({
  sijil,
  modWarna = 'jimat',
  kodKejohanan,
  asetOverride,
}: Props) {
  const [origin, setOrigin] = useState('');
  const [asetDb, setAsetDb] = useState<AsetJenama | null>(null);
  const [gunaTemplatMuatNaik, setGunaTemplatMuatNaik] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
    if (asetOverride) return;
    let aktif = true;
    muatAsetJenama(kodKejohanan).then((data) => {
      if (aktif && data) setAsetDb(data);
    });
    return () => {
      aktif = false;
    };
  }, [kodKejohanan, asetOverride]);

  const logoUrl = asetOverride !== undefined ? asetOverride.logo_url ?? null : asetDb?.logo_url ?? null;
  const tandatanganUrl =
    asetOverride !== undefined
      ? asetOverride.tandatangan_url ?? null
      : asetDb?.tandatangan_url ?? null;
  const templatUrl =
    asetOverride !== undefined
      ? asetOverride.templat_sijil_url ?? null
      : asetDb?.templat_sijil_url ?? null;
  const warnaTeksTemplat =
    asetOverride !== undefined
      ? asetOverride.warna_teks_templat || 'gelap'
      : asetDb?.warna_teks_templat || 'gelap';
  const sembunyiLogoTemplat =
    asetOverride !== undefined
      ? Boolean(asetOverride.templat_sembunyi_logo)
      : Boolean(asetDb?.templat_sembunyi_logo);

  const aktifTemplatKhas = Boolean(templatUrl) && gunaTemplatMuatNaik;
  const teksCerah = aktifTemplatKhas
    ? warnaTeksTemplat === 'cerah'
    : modWarna === 'eksekutif';

  const konfig = KONFIG_KATEGORI[sijil.kategori_sijil] || KONFIG_KATEGORI.atlet_pencapaian;
  const pautanSah = `${origin || 'https://e-olahraga-pitas.vercel.app'}/sijil/sah/${encodeURIComponent(
    sijil.no_siri
  )}`;

  const namaPenuhPapar = sijil.gelaran_protokol
    ? `${sijil.gelaran_protokol} ${sijil.nama_penerima}`
    : sijil.nama_penerima;

  const julatTarikh =
    sijil.tarikh_tamat && sijil.tarikh_tamat !== sijil.tarikh_mula
      ? `${formatTarikhMelayu(sijil.tarikh_mula)} hingga ${formatTarikhMelayu(sijil.tarikh_tamat)}`
      : formatTarikhMelayu(sijil.tarikh_mula);

  return (
    <div className="space-y-2 print:space-y-0">
      {/* Penukar Pantas jika Templat Tersuai telah dimuat naik (tersembunyi semasa cetakan) */}
      {templatUrl && !asetOverride && (
        <div className="max-w-[820px] mx-auto flex justify-end print:hidden">
          <button
            type="button"
            onClick={() => setGunaTemplatMuatNaik((v) => !v)}
            className="px-3 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-[11px] font-bold text-amber-300"
          >
            {aktifTemplatKhas
              ? 'Sedang Guna: Templat Muat Naik (Klik tukar ke Bingkai Sistem)'
              : 'Sedang Guna: Bingkai Sistem (Klik guna Templat Muat Naik)'}
          </button>
        </div>
      )}

      <div
        className={`w-full max-w-[820px] mx-auto aspect-[210/297] relative overflow-hidden shadow-2xl print:shadow-none print:max-w-none print:w-[210mm] print:h-[297mm] print:m-0 ${
          aktifTemplatKhas
            ? 'p-8 sm:p-10'
            : `p-6 sm:p-8 ${
                teksCerah
                  ? 'bg-gradient-to-br from-slate-950 via-[#0B1F3A] to-slate-950 text-white'
                  : 'bg-white text-slate-900'
              }`
        }`}
        style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
      >
        {/* Latar Belakang Templat Sijil A4 Muat Naik */}
        {aktifTemplatKhas && templatUrl && (
          <img
            src={templatUrl}
            alt="Templat Latar Sijil"
            className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none"
          />
        )}

        {/* Wrapper Bingkai (Bingkai berganda hanya muncul jika guna templat sistem) */}
        <div
          className={`relative z-10 h-full w-full flex flex-col justify-between ${
            aktifTemplatKhas
              ? ''
              : `border-4 p-2 ${teksCerah ? 'border-amber-400' : 'border-[#0B1F3A]'}`
          }`}
        >
          <div
            className={`h-full w-full flex flex-col justify-between ${
              aktifTemplatKhas
                ? 'p-3 sm:p-5'
                : `border-2 p-5 sm:p-7 ${teksCerah ? 'border-amber-300/60' : 'border-amber-500'}`
            }`}
          >
            {/* Bahagian Atas: Logo Dinamik, Penganjur & Tajuk Sijil */}
            <div className="text-center space-y-1.5">
              {(!aktifTemplatKhas || !sembunyiLogoTemplat) && (
                <div className="flex justify-center mb-1.5">
                  <LogoCetakRasmi
                    varian="sijil"
                    latarGelap={teksCerah && !aktifTemplatKhas}
                    logoUrl={logoUrl}
                  />
                </div>
              )}

              <div
                className={`text-xs font-extrabold uppercase tracking-[0.22em] ${
                  teksCerah ? 'text-amber-300' : 'text-[#0B1F3A]'
                }`}
              >
                {sijil.penganjur}
              </div>

              <h1
                className={`text-3xl sm:text-4xl font-black tracking-wide uppercase pt-0.5 ${
                  teksCerah ? 'text-amber-400' : 'text-[#0B1F3A]'
                }`}
              >
                {konfig.tajuk}
              </h1>

              <div className="inline-block px-4 py-1 rounded-full bg-amber-500/20 border border-amber-500/60 text-[11px] font-black tracking-widest uppercase">
                <span className={teksCerah ? 'text-amber-200' : 'text-[#0B1F3A]'}>
                  {konfig.subTajuk}
                </span>
              </div>
            </div>

            {/* Bahagian Tengah: Penerima & Pencapaian */}
            <div className="text-center space-y-3.5 my-auto py-3">
              <p className={`text-sm italic ${teksCerah ? 'text-slate-200' : 'text-slate-700'}`}>
                {konfig.ayatPengenalan}
              </p>

              <div className="space-y-1">
                <h2
                  className={`text-2xl sm:text-3xl font-black uppercase tracking-tight leading-snug ${
                    teksCerah ? 'text-white' : 'text-slate-950'
                  }`}
                >
                  {namaPenuhPapar}
                </h2>
                {sijil.no_kp_atau_kod && (
                  <div
                    className={`text-xs font-mono font-bold tracking-widest ${
                      teksCerah ? 'text-amber-200' : 'text-slate-700'
                    }`}
                  >
                    ({sijil.no_kp_atau_kod})
                  </div>
                )}
                <div
                  className={`text-sm font-extrabold uppercase tracking-wide ${
                    teksCerah ? 'text-blue-200' : 'text-blue-900'
                  }`}
                >
                  {sijil.organisasi_kontinjen}
                </div>
              </div>

              <p
                className={`text-sm max-w-lg mx-auto leading-relaxed ${
                  teksCerah ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                {konfig.ayatPenghargaan}
              </p>

              {/* Kotak Sorotan Pencapaian / Peranan */}
              <div
                className={`max-w-xl mx-auto rounded-2xl px-5 py-3.5 border-2 ${
                  teksCerah
                    ? 'bg-slate-950/45 border-amber-400/70'
                    : 'bg-amber-50/90 border-amber-500'
                }`}
              >
                <div
                  className={`text-lg sm:text-xl font-black uppercase ${
                    teksCerah ? 'text-amber-300' : 'text-[#0B1F3A]'
                  }`}
                >
                  {sijil.peranan_atau_pencapaian}
                </div>
                {sijil.butiran_tambahan && (
                  <div
                    className={`text-xs sm:text-sm font-semibold mt-1 ${
                      teksCerah ? 'text-slate-100' : 'text-slate-700'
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
              <div className="pt-1.5 space-y-0.5">
                <div
                  className={`text-xs uppercase font-bold ${
                    teksCerah ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  sempena
                </div>
                <div
                  className={`text-base sm:text-lg font-black uppercase ${
                    teksCerah ? 'text-white' : 'text-[#0B1F3A]'
                  }`}
                >
                  {sijil.nama_kejohanan}
                </div>
                <div
                  className={`text-xs font-semibold ${
                    teksCerah ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  {julatTarikh} {sijil.lokasi ? `• ${sijil.lokasi}` : ''}
                </div>
              </div>
            </div>

            {/* Bahagian Bawah: Kod QR Verifikasi + Tandatangan Digital Rasmi */}
            <div
              className={`pt-4 border-t flex items-end justify-between gap-4 ${
                teksCerah ? 'border-amber-400/35' : 'border-slate-400/70'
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
                      teksCerah ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> e-SIJIL DISAHKAN DIGITAL
                  </div>
                  <div
                    className={`text-[10px] font-mono font-bold ${
                      teksCerah ? 'text-amber-200' : 'text-slate-800'
                    }`}
                  >
                    No. Siri: {sijil.no_siri}
                  </div>
                  <div className={`text-[9px] ${teksCerah ? 'text-slate-300' : 'text-slate-600'}`}>
                    Imbas QR untuk pengesahan ketulenan & rekod PAJSK / SPLKPM.
                  </div>
                  <div className={`text-[9px] ${teksCerah ? 'text-slate-300' : 'text-slate-600'}`}>
                    Tarikh Keluar: {formatTarikhMelayu(sijil.tarikh_dikeluarkan)}
                  </div>
                </div>
              </div>

              {/* Ruang Penandatangan & Tandatangan Digital Muat Naik */}
              <div className="text-center min-w-[210px]">
                <div className="h-16 flex items-end justify-center pb-1">
                  {tandatanganUrl ? (
                    <img
                      src={tandatanganUrl}
                      alt="Tandatangan Digital Rasmi"
                      className={`max-h-16 max-w-[200px] w-auto object-contain ${teksCerah ? 'brightness-0 invert opacity-95' : ''}`}
                    />
                  ) : (
                    <Award
                      className={`w-7 h-7 mb-1 ${teksCerah ? 'text-amber-400/80' : 'text-amber-600'}`}
                    />
                  )}
                </div>
                <div
                  className={`border-t pt-1.5 ${
                    teksCerah ? 'border-amber-300/70' : 'border-slate-900'
                  }`}
                >
                  <div
                    className={`text-xs font-black uppercase ${
                      teksCerah ? 'text-white' : 'text-slate-950'
                    }`}
                  >
                    {sijil.nama_penandatangan}
                  </div>
                  <div
                    className={`text-[10px] font-semibold leading-tight mt-0.5 ${
                      teksCerah ? 'text-slate-200' : 'text-slate-700'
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
    </div>
  );
}