/* eslint-disable @next/next/no-img-element */
'use client';

interface LogoMssdPitasProps {
  saiz?: 'sm' | 'md' | 'lg';
  className?: string;
}

const KELAS_SAIZ = {
  sm: 'h-9 w-auto rounded-lg px-1.5 py-0.5',
  md: 'h-14 w-auto rounded-xl px-2.5 py-1',
  lg: 'h-20 w-auto rounded-2xl px-3 py-1.5',
};

export default function LogoMssdPitas({ saiz = 'md', className = '' }: LogoMssdPitasProps) {
  return (
    <div
      className={`inline-flex items-center justify-center bg-white/95 border border-amber-400/60 shadow-md print:shadow-none shrink-0 ${KELAS_SAIZ[saiz]} ${className}`}
    >
      <img
        src="/logo-mssd-pitas.png"
        alt="Logo e-Olahraga Pro MSSD Pitas"
        className="h-full w-auto object-contain"
      />
    </div>
  );
}