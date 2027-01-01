/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Upload,
  Lock,
  Save,
  RotateCcw,
  Image as ImageIcon,
  PenTool,
  FileBadge,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Settings,
  Eye,
} from 'lucide-react';
import { kompresFailImej, JenisBucketImej } from '@/lib/kompresImej';
import { kosongkanCacheJenama } from '@/lib/jenamaClient';
import TemplatSijilA4 from '@/components/TemplatSijilA4';

interface InfoKejohananRingkas {
  kod_url: string;
  nama_kejohanan: string;
  penganjur: string;
}

interface DataJenamaPenuh extends InfoKejohananRingkas {
  lokasi: string | null;
  tarikh_mula: string;
  tarikh_tamat: string | null;
  nama_penandatangan: string;
  jawatan_penandatangan: string;
  logo_url: string | null;
  tandatangan_url: string | null;
  templat_sijil_url: string | null;
  warna_teks_templat: 'gelap' | 'cerah';
  templat_sembunyi_logo: boolean;
}

function AdminJenamaContent() {
  const searchParams = useSearchParams();
  const [kodUrl, setKodUrl] = useState(searchParams.get('kod') || 'demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [senaraiKejohanan, setSenaraiKejohanan] = useState<InfoKejohananRingkas[]>([]);
  const [dataKj, setDataKj] = useState<DataJenamaPenuh | null>(null);

  // Keadaan 3 Bucket Aset
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [tandatanganUrl, setTandatanganUrl] = useState<string | null>(null);
  const [templatUrl, setTemplatUrl] = useState<string | null>(null);
  const [warnaTeks, setWarnaTeks] = useState<'gelap' | 'cerah'>('gelap');
  const [sembunyiLogo, setSembunyiLogo] = useState(false);
  const [modPratonton, setModPratonton] = useState<'jimat' | 'eksekutif'>('jimat');
  const [autoLutsinarLogo, setAutoLutsinarLogo] = useState(true);
  const [autoLutsinarTtd, setAutoLutsinarTtd] = useState(true);

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatJenama = useCallback(async (kodSasaran: string, pinGuna: string) => {
    const res = await fetch('/api/jenama', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodSasaran, pin: pinGuna, action: 'muat' }),
    });
    if (!res.ok) return false;
    const json = await res.json();
    const kj: DataJenamaPenuh = json.kejohanan;
    setDataKj(kj);
    setKodUrl(kj.kod_url);
    setSenaraiKejohanan(json.senaraiKejohanan || []);
    setLogoUrl(kj.logo_url || null);
    setTandatanganUrl(kj.tandatangan_url || null);
    setTemplatUrl(kj.templat_sijil_url || null);
    setWarnaTeks(kj.warna_teks_templat === 'cerah' ? 'cerah' : 'gelap');
    setSembunyiLogo(Boolean(kj.templat_sembunyi_logo));
    return true;
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalatLogin('');
    const ok = await muatJenama(kodUrl, pin);
    if (ok) {
      setSudahLogin(true);
    } else {
      setRalatLogin('PIN Admin (123456) atau Kod Kejohanan tidak sah.');
    }
  };

  const handleMuatNaikFail = async (
    e: React.ChangeEvent<HTMLInputElement>,
    jenis: JenisBucketImej
  ) => {
    const fail = e.target.files?.[0];
    e.target.value = '';
    if (!fail) return;

    setNotis(null);
    try {
      const autoLutsinar = jenis === 'logo' ? autoLutsinarLogo : jenis === 'tandatangan' ? autoLutsinarTtd : false;
      const hasil = await kompresFailImej(fail, jenis, { autoLutsinar });
      if (jenis === 'logo') setLogoUrl(hasil.dataUrl);
      if (jenis === 'tandatangan') setTandatanganUrl(hasil.dataUrl);
      if (jenis === 'templat') setTemplatUrl(hasil.dataUrl);

      setNotis({
        ok: true,
        teks: `Imej berjaya diproses (${hasil.lebar}×${hasil.tinggi}px • ${hasil.saizKb} KB). Klik "Simpan Semua Aset" untuk mengaktifkan ke seluruh sistem.`,
      });
    } catch (err) {
      setNotis({
        ok: false,
        teks: err instanceof Error ? err.message : 'Gagal memproses gambar.',
      });
    }
  };

  const handleSimpan = async () => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/jenama', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'simpan',
        logo_url: logoUrl,
        tandatangan_url: tandatanganUrl,
        templat_sijil_url: templatUrl,
        warna_teks_templat: warnaTeks,
        templat_sembunyi_logo: sembunyiLogo,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      kosongkanCacheJenama();
      setNotis({ ok: true, teks: json.mesej });
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menyimpan aset jenama.' });
    }
  };

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Bucket Jenama & Aset Sijil</h1>
            <p className="text-xs text-slate-400 mt-1">
              Muat naik Logo Sekolah/PPD/JPN, Tandatangan Digital & Templat Sijil A4 (PIN Admin:{' '}
              <span className="text-amber-300 font-mono">123456</span>)
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Kod Kejohanan</label>
              <input
                type="text"
                value={kodUrl}
                onChange={(e) => setKodUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">PIN Admin</label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm tracking-widest"
                required
              />
            </div>
          </div>
          {ralatLogin && (
            <div className="rounded-lg bg-red-500/15 border border-red-500/40 px-3 py-2 text-xs text-red-300">
              {ralatLogin}
            </div>
          )}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Buka Bucket Penjenamaan
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24">
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" /> Bucket Penjenamaan Multi-Sekolah / PPD / JPN
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white mt-0.5">
              {dataKj?.nama_kejohanan || 'Penjenamaan Kejohanan'}
            </h1>
            <p className="text-xs text-slate-300">
              Ubah logo global, tandatangan digital, dan templat sijil A4 tanpa ubah kod sistem.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {senaraiKejohanan.length > 1 && (
              <select
                value={kodUrl}
                onChange={(e) => muatJenama(e.target.value, pin)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
              >
                {senaraiKejohanan.map((k) => (
                  <option key={k.kod_url} value={k.kod_url}>
                    {k.nama_kejohanan} ({k.kod_url})
                  </option>
                ))}
              </select>
            )}
            <Link
              href="/admin/kejohanan"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Settings className="w-3.5 h-3.5" /> Tetapan Kejohanan
            </Link>
            <button
              type="button"
              disabled={sedangProses}
              onClick={handleSimpan}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs"
            >
              <Save className="w-4 h-4" />
              {sedangProses ? 'Menyimpan...' : 'Simpan Semua Aset'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
        {notis && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border ${
              notis.ok
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {notis.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notis.teks}</span>
          </div>
        )}

        {/* 3 BUCKET MUAT NAIK UTAMA */}
        <section className="grid lg:grid-cols-3 gap-5">
          {/* BUCKET 1: LOGO KEJOHANAN / SEKOLAH / PPD */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-black uppercase">
                <ImageIcon className="w-4 h-4" /> 1. Bucket Logo Rasmi Global
              </div>
              <p className="text-xs text-slate-400">
                Menggantikan logo di semua halaman web, TV Screen 16:9, e-Sijil A4, dan Resit
                Bantahan secara automatik.
              </p>

              <div className="h-36 rounded-xl border-2 border-dashed border-slate-600 flex items-center justify-center p-3 overflow-hidden" style={{ backgroundImage: 'repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%)', backgroundSize: '16px 16px' }}>
                <img
                  src={logoUrl || '/logo-mssd-pitas.png'}
                  alt="Pratonton Logo"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="text-[11px] text-slate-400 text-center">
                {logoUrl
                  ? 'Aktif: Logo Muat Naik Tersuai'
                  : 'Aktif: Logo Lalai (e-Olahraga Pro MSSD Pitas)'}
              </div>
            </div>

            <div className="flex gap-2">
              <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">
                <Upload className="w-4 h-4" /> Muat Naik Logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleMuatNaikFail(e, 'logo')}
                  className="hidden"
                />
              </label>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl(null)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-xs font-bold"
                  title="Kembali ke logo lalai"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* BUCKET 2: TANDATANGAN DIGITAL PENANDATANGAN */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-black uppercase">
                <PenTool className="w-4 h-4" /> 2. Bucket Tandatangan Digital
              </div>
              <p className="text-xs text-slate-400">
                Muat naik imej tandatangan berlatar lutsinar (<strong>PNG</strong>) untuk dicetak
                terus di atas nama <strong>{dataKj?.nama_penandatangan || 'Penandatangan'}</strong>.
              </p>

              <div className="h-36 rounded-xl border-2 border-dashed border-slate-600 flex flex-col items-center justify-center p-3 overflow-hidden" style={{ backgroundImage: 'repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%)', backgroundSize: '16px 16px' }}>
                {tandatanganUrl ? (
                  <img
                    src={tandatanganUrl}
                    alt="Pratonton Tandatangan"
                    className="max-h-24 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold text-slate-500 text-center">
                    Tiada tandatangan dimuat naik (guna ikon anugerah lalai)
                  </span>
                )}
                <div className="w-44 border-t border-slate-900 mt-2 pt-0.5 text-[10px] font-bold text-slate-700 text-center truncate">
                  {dataKj?.nama_penandatangan || 'Nama Penandatangan'}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                <Upload className="w-4 h-4" /> Muat Naik Tandatangan
                <input
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  onChange={(e) => handleMuatNaikFail(e, 'tandatangan')}
                  className="hidden"
                />
              </label>
              {tandatanganUrl && (
                <button
                  type="button"
                  onClick={() => setTandatanganUrl(null)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-xs font-bold"
                  title="Padam tandatangan digital"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* BUCKET 3: TEMPLAT SIJIL A4 TERSUAI */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-cyan-400 text-xs font-black uppercase">
                <FileBadge className="w-4 h-4" /> 3. Bucket Templat Sijil A4
              </div>
              <p className="text-xs text-slate-400">
                Muat naik latar sijil rekaan sendiri (<strong>A4 Potret • JPG/PNG</strong>). Teks
                penerima, kod QR dan tandatangan akan ditindih kemas di atasnya.
              </p>

              <div className="h-36 rounded-xl bg-slate-950 border-2 border-dashed border-slate-700 flex items-center justify-center p-2 overflow-hidden">
                {templatUrl ? (
                  <img
                    src={templatUrl}
                    alt="Pratonton Templat Sijil"
                    className="h-full w-auto object-contain rounded shadow"
                  />
                ) : (
                  <span className="text-xs text-slate-500 text-center px-3">
                    Guna Bingkai Sistem Lalai (Mod Cetak Putih / Eksekutif Emas)
                  </span>
                )}
              </div>

              {/* Pilihan Teks Gelap/Cerah & Sembunyi Logo */}
              {templatUrl && (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWarnaTeks('gelap')}
                      className={`py-1.5 rounded-lg text-[11px] font-black border ${
                        warnaTeks === 'gelap'
                          ? 'bg-white text-slate-950 border-white'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      Teks Gelap (Latar Cerah)
                    </button>
                    <button
                      type="button"
                      onClick={() => setWarnaTeks('cerah')}
                      className={`py-1.5 rounded-lg text-[11px] font-black border ${
                        warnaTeks === 'cerah'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      Teks Cerah (Latar Gelap)
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sembunyiLogo}
                      onChange={(e) => setSembunyiLogo(e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <span>Sembunyikan logo sistem (templat sudah ada logo sendiri)</span>
                  </label>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs">
                <Upload className="w-4 h-4" /> Muat Naik Templat A4
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleMuatNaikFail(e, 'templat')}
                  className="hidden"
                />
              </label>
              {templatUrl && (
                <button
                  type="button"
                  onClick={() => setTemplatUrl(null)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-xs font-bold"
                  title="Kembali ke templat sistem"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* PRATONTON LANGSUNG SIJIL A4 */}
        {dataKj && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-black uppercase">
                <Eye className="w-4 h-4" /> Pratonton Langsung e-Sijil A4 (Masa Nyata)
              </div>

              {!templatUrl && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModPratonton('jimat')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                      modPratonton === 'jimat'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    Mod Cetak Putih
                  </button>
                  <button
                    type="button"
                    onClick={() => setModPratonton('eksekutif')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                      modPratonton === 'eksekutif'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    Mod Eksekutif Emas
                  </button>
                </div>
              )}
            </div>

            <TemplatSijilA4
              modWarna={modPratonton}
              asetOverride={{
                logo_url: logoUrl,
                tandatangan_url: tandatanganUrl,
                templat_sijil_url: templatUrl,
                warna_teks_templat: warnaTeks,
                templat_sembunyi_logo: sembunyiLogo,
              }}
              sijil={{
                id: 'demo-preview',
                no_siri: 'OLH-2027-CONTOH-001',
                kategori_sijil: 'atlet_pencapaian',
                gelaran_protokol: '',
                nama_penerima: 'AISYAH HUMAIRA BINTI ABDULLAH',
                no_kp_atau_kod: '090925120662',
                organisasi_kontinjen: 'SMK PINGGAN-PINGGAN',
                peranan_atau_pencapaian: 'PINGAT EMAS • LOMPAT JAUH (P18)',
                butiran_tambahan: 'Catatan Rasmi: 4.92 meter • Kategori P18 Akhir',
                is_pecah_rekod: true,
                tarikh_dikeluarkan: new Date().toISOString(),
                nama_kejohanan: dataKj.nama_kejohanan,
                penganjur: dataKj.penganjur,
                lokasi: dataKj.lokasi,
                tarikh_mula: dataKj.tarikh_mula,
                tarikh_tamat: dataKj.tarikh_tamat,
                nama_penandatangan: dataKj.nama_penandatangan,
                jawatan_penandatangan: dataKj.jawatan_penandatangan,
              }}
            />
          </section>
        )}
      </main>
    </div>
  );
}

export default function AdminJenamaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
          Memuatkan Bucket Penjenamaan & Aset Sijil...
        </div>
      }
    >
      <AdminJenamaContent />
    </Suspense>
  );
}