'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  LayoutGrid,
  X,
  Radio,
  Tv,
  Award,
  ClipboardCheck,
  QrCode,
  Users,
  ShieldAlert,
  UserCheck,
  Shield,
  ShieldCheck,
  Package,
  BarChart3,
  FileBadge,
  Settings,
  Handshake,
} from 'lucide-react';

const PAUTAN_PANTAS = [
  { label: 'Lobi Utama', href: '/', icon: Home, kumpulan: 'Utama' },
  { label: 'Portal Live', href: '/live/demo-pitas', icon: Radio, kumpulan: 'Awam' },
  { label: 'TV Screen 16:9', href: '/skrin/demo-pitas', icon: Tv, kumpulan: 'Awam' },
  { label: 'Olahragawan/wati', href: '/anugerah/demo-pitas', icon: Award, kumpulan: 'Awam' },
  { label: 'Portal e-Sijil', href: '/sijil/demo-pitas', icon: FileBadge, kumpulan: 'Awam' },
  { label: 'Panel Hakim', href: '/hakim', icon: ClipboardCheck, kumpulan: 'Padang' },
  { label: 'Hakim Padang (3+3)', href: '/hakim/padang-jarak', icon: ClipboardCheck, kumpulan: 'Padang' },
  { label: 'Lompat Tinggi (WA)', href: '/hakim/lompat-tinggi', icon: Award, kumpulan: 'Padang' },
  { label: 'Bilik Panggilan QR', href: '/hakim/bilik-panggilan', icon: QrCode, kumpulan: 'Padang' },
  { label: 'Daftar Kontinjen', href: '/daftar', icon: Users, kumpulan: 'Padang' },
  { label: 'Lapor SOS / Bantahan', href: '/lapor', icon: ShieldAlert, kumpulan: 'Padang' },
  { label: 'Lapor Diri Pegawai', href: '/pegawai', icon: UserCheck, kumpulan: 'Padang' },
  { label: 'Portal Pasukan KOR', href: '/kor', icon: Shield, kumpulan: 'Padang' },
  { label: 'Admin Keputusan', href: '/admin', icon: ShieldCheck, kumpulan: 'Admin' },
  { label: 'Admin Kejohanan', href: '/admin/kejohanan', icon: Settings, kumpulan: 'Admin' },
  { label: 'Admin Penaja TV', href: '/admin/penaja', icon: Handshake, kumpulan: 'Admin' },
  { label: 'Admin e-Sijil', href: '/admin/sijil', icon: Award, kumpulan: 'Admin' },
  { label: 'Bucket Jenama/Logo', href: '/admin/jenama', icon: Settings, kumpulan: 'Admin' },
  { label: 'Hakim Start List (Fasa A)', href: '/hakim/startlist', icon: Award, kumpulan: 'Hakim' },
  { label: 'Admin SOS & Resit', href: '/admin/aduan', icon: ShieldAlert, kumpulan: 'Admin' },
  { label: 'Admin Pegawai', href: '/admin/pegawai', icon: Users, kumpulan: 'Admin' },
  { label: 'Admin KOR', href: '/admin/kor', icon: Shield, kumpulan: 'Admin' },
  { label: 'Admin Peralatan', href: '/admin/peralatan', icon: Package, kumpulan: 'Admin' },
  { label: 'Admin Postmortem', href: '/admin/postmortem', icon: BarChart3, kumpulan: 'Admin' },
];

function ButangLobiDalaman() {
  const pathname = usePathname() || '/';
  const [bukaMenu, setBukaMenu] = useState(false);

  // Sembunyi apabila sudah berada di Lobi Utama
  if (pathname === '/') return null;

  // Pada TV Screen 16:9, sembunyikan secara halus kecuali tetikus lalu di penjuru bawah kiri
  const isSkrinTv = pathname.startsWith('/skrin');

  return (
    <div
      className={`fixed bottom-4 left-4 z-50 print:hidden transition-opacity duration-300 ${
        isSkrinTv && !bukaMenu ? 'opacity-10 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Menu Pantas Tukar Modul */}
      {bukaMenu && (
        <div className="mb-2.5 w-72 sm:w-80 max-h-[70vh] overflow-y-auto rounded-2xl bg-slate-900/95 backdrop-blur-md border border-amber-400/50 shadow-2xl p-3 space-y-3 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-black uppercase tracking-wider text-amber-400">
              Navigasi Pantas e-Olahraga Pro
            </span>
            <button
              type="button"
              onClick={() => setBukaMenu(false)}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              aria-label="Tutup menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {(['Awam', 'Padang', 'Admin'] as const).map((kumpulan) => (
            <div key={kumpulan} className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                {kumpulan === 'Awam'
                  ? 'Zon Awam & Siaran'
                  : kumpulan === 'Padang'
                    ? 'Zon Operasi Padang'
                    : 'Zon Urus Setia (Admin)'}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {PAUTAN_PANTAS.filter((p) => p.kumpulan === kumpulan).map((item) => {
                  const Icon = item.icon;
                  const aktif = pathname === item.href || pathname.startsWith(item.href + '/');
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setBukaMenu(false)}
                      className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-bold transition ${
                        aktif
                          ? 'bg-amber-500 text-slate-950 font-black'
                          : 'bg-slate-950/70 hover:bg-slate-800 text-slate-200 border border-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bar Pil Terapung Eksekutif (Lobi Utama + Menu Modul) */}
      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#0B1F3A]/95 backdrop-blur-md border-2 border-amber-400/70 shadow-2xl shadow-black/60">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Lobi Utama</span>
        </Link>
        <button
          type="button"
          onClick={() => setBukaMenu((v) => !v)}
          className={`inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-bold transition ${
            bukaMenu
              ? 'bg-white text-slate-950'
              : 'bg-slate-900/80 hover:bg-slate-800 text-amber-300'
          }`}
          title="Tukar Modul Pantas"
        >
          {bukaMenu ? <X className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">Modul</span>
        </button>
      </div>
    </div>
  );
}

export default function ButangLobiGlobal() {
  return (
    <Suspense fallback={null}>
      <ButangLobiDalaman />
    </Suspense>
  );
}