'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Radio,
  Tv,
  Award,
  ClipboardCheck,
  QrCode,
  Users,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Flame,
  Calendar,
  Handshake,
  ShieldAlert,
  UserCheck,
  Package,
  Shield,
  BarChart3,
  Settings,
  FileBadge,
} from 'lucide-react';

interface KejohananRingkas {
  id: string;
  nama_kejohanan: string;
  kod_url: string;
  peringkat: 'sekolah' | 'mssd' | 'mssn';
  penganjur: string;
  lokasi: string | null;
  tarikh_mula: string;
  status_pendaftaran: string;
  bil_kontinjen: number;
  bil_acara: number;
  bil_atlet: number;
  bil_rekod: number;
}

export default function LobiUtamaPage() {
  const [senarai, setSenarai] = useState<KejohananRingkas[]>([]);
  const [kodAktif, setKodAktif] = useState('demo-pitas');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/kejohanan', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { senarai: [] }))
      .then((json) => {
        const list: KejohananRingkas[] = json.senarai || [];
        setSenarai(list);
        if (list.length > 0) {
          setKodAktif(list[0].kod_url);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const kejohananAktif = senarai.find((k) => k.kod_url === kodAktif) || null;

  const seksyenModul = [
    {
      tajukSeksyen: '1. Zon Penonton, Siaran TV & e-Sijil Awam',
      perihalanSeksyen: 'Akses terus tanpa log masuk untuk ibu bapa, penonton, guru dan atlet.',
      senarai: [
        {
          tajuk: 'Portal Penonton Live',
          perihalan: 'Papan pingat, carian keputusan atlet, jadual acara & jalur pengumuman.',
          href: `/live/${kodAktif}`,
          icon: Radio,
          warna: 'from-red-600/20 to-slate-900 border-red-500/40 text-red-400',
          lencana: 'AWAM',
        },
        {
          tajuk: 'TV Screen Padang (16:9 Pro)',
          perihalan: '6 slaid automatik, Podium, Jalur Penaja Kekal, Kod QR & Fail-Safe Offline.',
          href: `/skrin/${kodAktif}`,
          icon: Tv,
          warna: 'from-amber-500/20 to-slate-900 border-amber-400/40 text-amber-400',
          lencana: 'TV LED',
        },
        {
          tajuk: 'Olahragawan & Olahragawati',
          perihalan: 'Kiraan automatik piawaian MSSM (Emas → Rekod → Perak → Gangsa) & cetak A4.',
          href: `/anugerah/${kodAktif}`,
          icon: Award,
          warna: 'from-yellow-500/20 to-slate-900 border-yellow-400/40 text-yellow-300',
          lencana: 'MSSM',
        },
        {
          tajuk: 'Portal Muat Turun e-Sijil QR',
          perihalan: 'Carian & cetakan PDF A4 sijil rasmi Atlet, Pegawai, KOR, Penaja & Agensi.',
          href: `/sijil/${kodAktif}`,
          icon: FileBadge,
          warna: 'from-emerald-500/20 to-slate-900 border-emerald-400/40 text-emerald-400',
          lencana: 'e-SIJIL QR',
        },
      ],
    },
    {
      tajukSeksyen: '2. Zon Operasi Padang & Lapangan (Masa Nyata)',
      perihalanSeksyen: 'Digunakan oleh Hakim, Pengurus Pasukan, Pegawai Bertugas dan Pasukan KOR.',
      senarai: [
        {
          tajuk: 'Panel Hakim & Buku Poket',
          perihalan: 'Input masa/jarak, auto-susun kedudukan, kod DQ & Buku Poket WA/KOM.',
          href: '/hakim',
          icon: ClipboardCheck,
          warna: 'from-emerald-500/20 to-slate-900 border-emerald-400/40 text-emerald-400',
          lencana: 'HAKIM',
        },
        {
          tajuk: 'Hakim Padang (3+3 • Top-8)',
          perihalan: 'Peluru, Cakera, Lembing, Lompat Jauh/Kijang — P1-P6 terbalik & Tie-Breaker WA.',
          href: '/hakim/padang-jarak',
          icon: Trophy,
          warna: 'from-lime-500/20 to-slate-900 border-lime-400/40 text-lime-300',
          lencana: 'WA TR 25',
        },
        {
          tajuk: 'Lompat Tinggi & Bergalah',
          perihalan: 'Matriks palang O/X/-, pengesan 3x gagal berturut & Auto-Countback WA TR 26.8.',
          href: '/hakim/lompat-tinggi',
          icon: Flame,
          warna: 'from-fuchsia-500/20 to-slate-900 border-fuchsia-400/40 text-fuchsia-300',
          lencana: 'WA TR 26',
        },
        {
          tajuk: 'Bilik Panggilan Gelang QR',
          perihalan: 'Imbas kamera gelang Tyvek, sahkan kategori umur & padanan Scan-to-Bind.',
          href: '/hakim/bilik-panggilan',
          icon: QrCode,
          warna: 'from-cyan-500/20 to-slate-900 border-cyan-400/40 text-cyan-400',
          lencana: 'KAMERA QR',
        },
        {
          tajuk: 'Portal Daftar Kontinjen',
          perihalan: 'Import pukal APDM, semak No. KP, had 3+2 MSSM & cetak Borang M01/R01.',
          href: '/daftar',
          icon: Users,
          warna: 'from-blue-600/20 to-slate-900 border-blue-400/40 text-blue-400',
          lencana: 'PENGURUS',
        },
        {
          tajuk: 'Kaunter Lapor SOS & Bantahan',
          perihalan: 'Kecemasan perubatan SOS, Bantahan 30-Minit WA TR 8, Resit & Logistik.',
          href: `/lapor?kod=${encodeURIComponent(kodAktif)}`,
          icon: ShieldAlert,
          warna: 'from-red-600/20 to-slate-900 border-red-400/40 text-red-400',
          lencana: 'SOS / TR 8',
        },
        {
          tajuk: 'Lapor Diri Pegawai (SPLKPM)',
          perihalan: 'Semak stesen tugas & sahkan kehadiran harian menggunakan PIN dinamik.',
          href: `/pegawai?kod=${encodeURIComponent(kodAktif)}`,
          icon: UserCheck,
          warna: 'from-teal-500/20 to-slate-900 border-teal-400/40 text-teal-300',
          lencana: 'PIN HARIAN',
        },
        {
          tajuk: 'Portal Operasi Pasukan KOR',
          perihalan: 'Ambil/pulang alatan stor atas arahan pegawai, sahut tugas & lapor diri PAJSK.',
          href: `/kor?kod=${encodeURIComponent(kodAktif)}`,
          icon: Shield,
          warna: 'from-sky-500/20 to-slate-900 border-sky-400/40 text-sky-300',
          lencana: 'KOR PADANG',
        },
      ],
    },
    {
      tajukSeksyen: '3. Zon Bilik Kawalan Urus Setia, Stor & Pasca-Kejohanan',
      perihalanSeksyen: 'Kawalan penuh pentadbir (PIN Admin), pengesahan, inventori, e-Sijil & postmortem.',
      senarai: [
        {
          tajuk: 'Bilik Kawalan Keputusan',
          perihalan: 'Sahkan keputusan hakim 1-klik, kawal Live Ticker & cetus Breaking Alert.',
          href: '/admin',
          icon: ShieldCheck,
          warna: 'from-indigo-600/20 to-slate-900 border-indigo-400/40 text-indigo-300',
          lencana: 'ADMIN',
        },
        {
          tajuk: 'Cipta Kejohanan & Kontinjen',
          perihalan: 'Bina kejohanan Sekolah/MSSD, jana PIN pengurus & tetapan penandatangan.',
          href: '/admin/kejohanan',
          icon: Settings,
          warna: 'from-slate-700/40 to-slate-900 border-slate-500/50 text-slate-200',
          lencana: 'INDUK',
        },
        {
          tajuk: 'Penjana Acara KOM / MSSM',
          perihalan: 'Jana puluhan acara piawai 1-klik, rekod lama & kunci pendaftaran.',
          href: '/admin/acara',
          icon: Sparkles,
          warna: 'from-purple-600/20 to-slate-900 border-purple-400/40 text-purple-300',
          lencana: '1-KLIK',
        },
        {
          tajuk: 'Pengurusan Penaja TV Screen',
          perihalan: 'Muat naik logo/sepanduk penaja untuk Jalur Kekal & Slaid Penghargaan.',
          href: '/admin/penaja',
          icon: Handshake,
          warna: 'from-amber-500/20 to-slate-900 border-amber-400/40 text-amber-300',
          lencana: 'SPONSOR',
        },
        {
          tajuk: 'Pusat Pengeluaran e-Sijil QR',
          perihalan: 'Jana 1-klik sijil Atlet, Penaja, Pegawai, Perasmi VIP & Polis/APM/Hospital/NGO.',
          href: '/admin/sijil',
          icon: Award,
          warna: 'from-yellow-500/20 to-slate-900 border-yellow-400/40 text-yellow-300',
          lencana: '5 KATEGORI',
        },
        {
          tajuk: 'Bucket Logo, Tandatangan & Sijil',
          perihalan: 'Muat naik logo sekolah/PPD, tandatangan digital PNG & templat sijil A4 tersuai.',
          href: '/admin/jenama',
          icon: Trophy,
          warna: 'from-cyan-500/20 to-slate-900 border-cyan-400/40 text-cyan-300',
          lencana: 'WHITE-LABEL',
        },
        {
          tajuk: 'Kawalan SOS, Aduan & Resit',
          perihalan: 'Pantau siren SOS, keputusan Juri Rayuan & jana Resit Rasmi Pertaruhan A4.',
          href: '/admin/aduan',
          icon: ShieldAlert,
          warna: 'from-rose-600/20 to-slate-900 border-rose-400/40 text-rose-300',
          lencana: 'JURI + RESIT',
        },
        {
          tajuk: 'Jadual Pegawai & SPLKPM',
          perihalan: 'Import Excel, Poster QR PIN Harian, amaran stesen, Relief & eksport SPLKPM.',
          href: '/admin/pegawai',
          icon: Users,
          warna: 'from-emerald-600/20 to-slate-900 border-emerald-400/40 text-emerald-300',
          lencana: 'SPLKPM',
        },
        {
          tajuk: 'Kawalan Pasukan KOR',
          perihalan: 'Daftar KOR, Papan Arahan Dispatch, pantau alatan, e-Sijil & CSV PAJSK.',
          href: '/admin/kor',
          icon: Shield,
          warna: 'from-cyan-600/20 to-slate-900 border-cyan-400/40 text-cyan-300',
          lencana: 'KOR + PAJSK',
        },
        {
          tajuk: 'Stor & Keluar-Masuk Alatan',
          perihalan: 'Inventori aset, timbangan teknikal, keluar-masuk KOR/Pegawai & audit defisit.',
          href: '/admin/peralatan',
          icon: Package,
          warna: 'from-orange-500/20 to-slate-900 border-orange-400/40 text-orange-300',
          lencana: 'STOR ASET',
        },
        {
          tajuk: 'Postmortem, Rekod & PAJSK',
          perihalan: 'Analitik penuh kejohanan, SWOT, cetakan OPR A4, Buku Rekod Induk & CSV PAJSK.',
          href: '/admin/postmortem',
          icon: BarChart3,
          warna: 'from-blue-600/25 to-slate-900 border-amber-400/50 text-amber-300',
          lencana: 'OPR + REKOD',
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Hero Banner */}
      <header className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 border-b border-amber-500/30">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-extrabold uppercase tracking-wider mb-3">
            <Trophy className="w-4 h-4" /> Sistem Operasi Kejohanan Olahraga Tanpa Kertas • KOM & MSSM
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="lg" />
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
            e-Olahraga <span className="text-amber-400">Pro</span>
          </h1>
            </div>
          <p className="text-slate-300 text-sm sm:text-base max-w-3xl mt-2.5 leading-relaxed">
            Platform digital hujung-ke-hujung untuk Hari Sukan Sekolah, MSSD dan MSSN — meliputi
            pendaftaran, gelang QR, penghakiman WA, TV Screen berpenaja, pasukan KOR & stor alatan,
            SOS & Resit Bantahan, e-Sijil QR, SPLKPM/PAJSK, hingga Laporan Postmortem automatik.
          </p>

          {/* Pemilih Kejohanan Aktif */}
          <div className="mt-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5">
            {loading ? (
              <p className="text-xs text-slate-400">Menyambung ke pangkalan data Neon...</p>
            ) : kejohananAktif ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-black uppercase">
                      KEJOHANAN AKTIF • {kejohananAktif.peringkat}
                    </span>
                    <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(kejohananAktif.tarikh_mula).toLocaleDateString('ms-MY')}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-white mt-1">
                    {kejohananAktif.nama_kejohanan}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {kejohananAktif.penganjur}
                    {kejohananAktif.lokasi ? ` • ${kejohananAktif.lokasi}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-center">
                  <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-lg font-black text-white">{kejohananAktif.bil_kontinjen}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Kontinjen</div>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-lg font-black text-white">{kejohananAktif.bil_acara}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Acara</div>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-lg font-black text-white">{kejohananAktif.bil_atlet}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Atlet</div>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40">
                    <div className="text-lg font-black text-amber-400 inline-flex items-center gap-1">
                      <Flame className="w-4 h-4" /> {kejohananAktif.bil_rekod}
                    </div>
                    <div className="text-[10px] font-bold text-amber-300 uppercase">Rekod Baru</div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-300">
                Belum ada kejohanan ditemui. Cipta kejohanan baharu di modul Cipta Kejohanan.
              </p>
            )}

            {senarai.length > 1 && (
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2">
                <label className="text-xs font-bold text-slate-400">Tukar Kejohanan:</label>
                <select
                  value={kodAktif}
                  onChange={(e) => setKodAktif(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {senarai.map((s) => (
                    <option key={s.id} value={s.kod_url}>
                      {s.nama_kejohanan} ({s.kod_url})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Grid Semua Modul Mengikut Zon Kerja */}
      <main className="max-w-6xl mx-auto px-4 mt-8 space-y-10">
        {seksyenModul.map((sek) => (
          <section key={sek.tajukSeksyen} className="space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-black text-amber-400">{sek.tajukSeksyen}</h2>
              <p className="text-xs text-slate-400">{sek.perihalanSeksyen}</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {sek.senarai.map((m) => {
                const Icon = m.icon;
                return (
                  <Link
                    key={m.href}
                    href={m.href}
                    className={`group rounded-2xl border bg-gradient-to-br p-4 flex flex-col justify-between gap-3.5 hover:scale-[1.01] transition ${m.warna}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="w-9 h-9 rounded-xl bg-slate-950/70 border border-white/10 flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-950/80 text-slate-200 border border-white/10">
                          {m.lencana}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-black text-white text-sm sm:text-base">{m.tajuk}</h3>
                        <p className="text-[11px] sm:text-xs text-slate-300 mt-1 leading-relaxed">
                          {m.perihalan}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs font-extrabold text-white inline-flex items-center gap-1 group-hover:translate-x-1 transition">
                      Buka Modul <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

        {/* Panduan PIN Akses Simulasi */}
        <section className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <div className="font-bold text-amber-300">Panduan PIN Akses ({kodAktif}):</div>
          <div className="flex flex-wrap gap-3 font-mono">
            <span>
              Admin: <strong className="text-white">123456</strong>
            </span>
            <span>
              Hakim / QR: <strong className="text-white">2027</strong>
            </span>
            <span>
              Pengurus: <strong className="text-white">1001</strong>–
              <strong className="text-white">1004</strong>
            </span>
            <span>
              Pegawai & KOR: <strong className="text-amber-300">PIN Harian Automatik</strong>
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}