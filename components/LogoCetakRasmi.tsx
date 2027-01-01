/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useState } from 'react';
import { muatAsetJenama } from '@/lib/jenamaClient';

interface LogoCetakRasmiProps {
  varian?: 'sijil' | 'resit';
  latarGelap?: boolean;
  logoUrl?: string | null;
  kod?: string;
  className?: string;
}

export default function LogoCetakRasmi({
  varian = 'sijil',
  latarGelap = false,
  logoUrl,
  kod,
  className = '',
}: LogoCetakRasmiProps) {
  const [sumberDinamik, setSumberDinamik] = useState<string | null>(null);

  useEffect(() => {
    if (logoUrl !== undefined) return;
    let aktif = true;
    muatAsetJenama(kod).then((aset) => {
      if (aktif && aset?.logo_url) {
        setSumberDinamik(aset.logo_url);
      }
    });
    return () => {
      aktif = false;
    };
  }, [logoUrl, kod]);

  const srcAkhir = logoUrl || sumberDinamik || '/logo-mssd-pitas.png';
  const saiz = varian === 'sijil' ? 'h-24 sm:h-28 w-auto' : 'h-16 sm:h-20 w-auto';
  const adaLogoKhas = Boolean(logoUrl || sumberDinamik);
  const bingkai = latarGelap
    ? adaLogoKhas
      ? 'bg-transparent drop-shadow-[0_2px_10px_rgba(255,255,255,0.28)]'
      : 'bg-white rounded-xl px-2.5 py-1.5 border border-amber-400/70'
    : 'bg-transparent';

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${bingkai} ${className}`}
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      <img
        src={srcAkhir}
        alt="Logo Rasmi Kejohanan"
        className={`${saiz} object-contain`}
      />
    </div>
  );
}