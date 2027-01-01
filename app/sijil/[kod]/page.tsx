'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Award, Search, Printer, X, Home, ShieldCheck } from 'lucide-react';
import LogoMssdPitas from '@/components/LogoMssdPitas';
import TemplatSijilA4, { DataSijilPaparan } from '@/components/TemplatSijilA4';

interface KejohananInfo {
  nama_kejohanan: string;
  penganjur: string;
  lokasi: string | null;
  tarikh_mula: string;
  tarikh_tamat: string | null;
  nama_penandatangan: string;
  jawatan_penandatangan: string;
}

interface SijilAwam {
  id: string;
  no_siri: string;
  kategori_sijil: DataSijilPaparan['kategori_sijil'];
  gelaran_protokol: string;
  nama_penerima: string;
  no_kp_atau_kod: string;
  organisasi_kontinjen: string;
  peranan_atau_pencapaian: string;
  butiran_tambahan: string;
  is_pecah_rekod: boolean;
  tarikh_dikeluarkan: string;
}

function PortalSijilContent() {
  const params = useParams<{ kod: string }>();
  const kod = params?.kod || 'demo-pitas';

  const [kejohanan, setKejohanan] = useState<KejohananInfo | null>(null);
  const [senarai, setSenarai] = useState<SijilAwam[]>([]);
  const [carian, setCarian] = useState('');
  const [loading, setLoading] = useState(true);
  const [dipilih, setDipilih] = useState<SijilAwam | null>(null);
  const [modWarna, setModWarna] = useState<'eksekutif' | 'jimat'>('jimat');

  const cariSijil = async (teks: string) => {
    setLoading(true);
    const res = await fetch(
      `/api/sijil/${encodeURIComponent(kod)}?q=${encodeURIComponent(teks)}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const json = await res.json();
      setKejohanan(json.kejohanan);
      setSenarai(json.senarai || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    cariSijil('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kod]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:pb-0">
      {dipilih && kejohanan && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-4 print:static print:bg-white print:p-0">
          <div className="max-w-4xl mx-auto space-y-4 print:max-w-none print:space-y-0">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-2xl p-3 print:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModWarna('jimat')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                    modWarna === 'jimat'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Mod Cetak Putih
                </button>
                <button
                  type="button"
                  onClick={() => setModWarna('eksekutif')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                    modWarna === 'eksekutif'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Mod Eksekutif Emas
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                >
                  <Printer className="w-4 h-4" /> Cetak / Simpan PDF A4
                </button>
                <button
                  type="button"
                  onClick={() => setDipilih(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                  aria-label="Tutup pratonton sijil"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <TemplatSijilA4
              modWarna={modWarna}
              sijil={{
                ...dipilih,
                nama_kejohanan: kejohanan.nama_kejohanan,
                penganjur: kejohanan.penganjur,
                lokasi: kejohanan.lokasi,
                tarikh_mula: kejohanan.tarikh_mula,
                tarikh_tamat: kejohanan.tarikh_tamat,
                nama_penandatangan: kejohanan.nama_penandatangan,
                jawatan_penandatangan: kejohanan.jawatan_penandatangan,
              }}
            />
          </div>
        </div>
      )}

      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-6 print:hidden">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <Award className="w-4 h-4" /> Portal Muat Turun e-Sijil Rasmi
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1.5">
              <LogoMssdPitas saiz="md" />
              <h1 className="text-xl sm:text-2xl font-black text-white">
                {kejohanan?.nama_kejohanan || 'Portal e-Sijil Kejohanan'}
              </h1>
            </div>
            <p className="text-xs text-slate-300 mt-1.5">
              Taip nama, No. KP, sekolah, atau no. siri untuk memuat turun sijil digital berverifikasi QR.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
          >
            <Home className="w-3.5 h-3.5" /> Lobi Utama
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-6 space-y-5 print:hidden">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            cariSijil(carian);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={carian}
              onChange={(e) => setCarian(e.target.value)}
              placeholder="Cari Nama Atlet / Pegawai / Penaja / Agensi / No. KP..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shrink-0"
          >
            Cari Sijil
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-slate-400 text-center py-8">Mencari rekod e-Sijil...</p>
        ) : senarai.length === 0 ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-sm text-slate-400">
            Tiada rekod e-Sijil ditemui bagi carian tersebut.
          </div>
        ) : (
          <div className="space-y-3">
            {senarai.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> {s.no_siri}
                  </div>
                  <div className="text-base font-black text-white mt-0.5">
                    {s.gelaran_protokol ? `${s.gelaran_protokol} ` : ''}
                    {s.nama_penerima}
                  </div>
                  <div className="text-xs text-slate-300">{s.peranan_atau_pencapaian}</div>
                  <div className="text-[11px] text-slate-400">{s.organisasi_kontinjen}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setDipilih(s)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0"
                >
                  <Printer className="w-4 h-4" /> Buka & Cetak PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function PortalSijilPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan portal e-Sijil rasmi...
        </div>
      }
    >
      <PortalSijilContent />
    </Suspense>
  );
}