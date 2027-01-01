/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useState } from 'react';
import { muatAsetJenama } from '@/lib/jenamaClient';

interface LogoMssdPitasProps {
  saiz?: 'sm' | 'md' | 'lg';
  logoUrl?: string | null;
  kod?: string;
  className?: string;
}

const KELAS_SAIZ = {
  sm: 'h-9 w-auto rounded-lg px-1.5 py-0.5',
  md: 'h-14 w-auto rounded-xl px-2.5 py-1',
  lg: 'h-20 w-auto rounded-2xl px-3 py-1.5',
};

export default function LogoMssdPitas({
  saiz = 'md',
  logoUrl,
  kod,
  className = '',
}: LogoMssdPitasProps) {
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

  return (
    <div
      className={`inline-flex items-center justify-center bg-white/95 border border-amber-400/60 shadow-md print:shadow-none shrink-0 ${KELAS_SAIZ[saiz]} ${className}`}
    >
      <img
        src={srcAkhir}
        alt="Logo Rasmi Kejohanan"
        className="h-full w-auto object-contain"
      />
    </div>
  );
}