'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Handshake,
  Upload,
  Trash2,
  Tv,
  Home,
  Lock,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Crown,
  Award,
  Sparkles,
} from 'lucide-react';

interface PenajaItem {
  id: string;
  nama_penaja: string;
  tahap_tajaan: 'utama' | 'rasmi' | 'rakan';
  jenis_sumbangan: string;
  slogan: string;
  media_url: string;
  jenis_media: 'logo' | 'banner';
  papar_di_bar: boolean;
  papar_di_slaid: boolean;
  susunan: number;
  aktif: boolean;
}

function mampatGambarKeDataUrl(file: File, maxLebar: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const skala = img.width > maxLebar ? maxLebar / img.width : 1;
        const w = Math.round(img.width * skala);
        const h = Math.round(img.height * skala);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas tidak disokong'));
        ctx.drawImage(img, 0, 0, w, h);
        // Guna WebP (kekalkan lutsinar & saiz sangat kecil) atau PNG jika perlu
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl.startsWith('data:image/webp') ? dataUrl : canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Fail gambar tidak sah'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca fail'));
    reader.readAsDataURL(file);
  });
}

export default function UrusPenajaPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [penajaList, setPenajaList] = useState<PenajaItem[]>([]);

  // Borang Tambah Penaja
  const [namaPenaja, setNamaPenaja] = useState('');
  const [tahapTajaan, setTahapTajaan] = useState<'utama' | 'rasmi' | 'rakan'>('utama');
  const [jenisSumbangan, setJenisSumbangan] = useState('Penaja Utama Kejohanan');
  const [slogan, setSlogan] = useState('');
  const [jenisMedia, setJenisMedia] = useState<'logo' | 'banner'>('logo');
  const [mediaUrl, setMediaUrl] = useState('');
  const [paparDiBar, setPaparDiBar] = useState(true);
  const [paparDiSlaid, setPaparDiSlaid] = useState(true);
  const [susunan, setSusunan] = useState(1);

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/penaja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setNamaKejohanan(json.kejohanan.nama_kejohanan);
      setPenajaList(json.penajaList || []);
      return true;
    },
    [kodUrl]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalatLogin('');
    const ok = await muatData(pin);
    if (ok) {
      setSudahLogin(true);
    } else {
      setRalatLogin('PIN Urus Setia tidak sah atau kod kejohanan salah.');
    }
  };

  const handleMuatNaikFail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setNotis(null);
      const maxLebar = jenisMedia === 'banner' ? 720 : 380;
      const compressed = await mampatGambarKeDataUrl(file, maxLebar);
      setMediaUrl(compressed);
      setNotis({ ok: true, teks: `Media "${file.name}" siap dimampatkan dan sedia disimpan.` });
    } catch {
      setNotis({ ok: false, teks: 'Gagal memproses fail gambar. Sila pilih fail PNG/JPG/WebP.' });
    }
  };

  const handleTambah = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/penaja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tambah_penaja',
        namaPenaja,
        tahapTajaan,
        jenisSumbangan,
        slogan,
        mediaUrl,
        jenisMedia,
        paparDiBar,
        paparDiSlaid,
        susunan,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setNamaPenaja('');
      setSlogan('');
      setMediaUrl('');
      setSusunan((s) => s + 1);
      await muatData(pin);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menyimpan penaja.' });
    }
  };

  const handleToggleAktif = async (p: PenajaItem) => {
    await fetch('/api/admin/penaja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'toggle_aktif',
        penajaId: p.id,
        aktif: !p.aktif,
      }),
    });
    await muatData(pin);
  };

  const handlePadam = async (penajaId: string) => {
    if (!confirm('Padam rekod penaja ini?')) return;
    await fetch('/api/admin/penaja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_penaja', penajaId }),
    });
    await muatData(pin);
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
              <Handshake className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Pengurusan Penaja TV Screen</h1>
            <p className="text-xs text-slate-400 mt-1">
              Log masuk Urus Setia (PIN Demo: <span className="text-amber-300 font-mono">123456</span>)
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
              <label className="block text-xs font-bold text-slate-300 mb-1">PIN Urus Setia</label>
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
            <Lock className="w-4 h-4" /> Buka Ruang Penaja
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <Handshake className="w-4 h-4" /> Ruang Penghargaan Penaja & Media TV Screen
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-lg sm:text-xl font-black text-white">{namaKejohanan}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/skrin/${kodUrl}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
            >
              <Tv className="w-4 h-4" /> Lihat di TV Screen
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-5">
        {notis && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border ${
              notis.ok
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {notis.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {notis.teks}
          </div>
        )}

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Borang Tambah Penaja */}
          <form
            onSubmit={handleTambah}
            className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 h-fit"
          >
            <h2 className="text-base font-black text-amber-400">+ Daftar Penaja / Rakan Strategik</h2>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Nama Syarikat / Individu / Agensi
              </label>
              <input
                type="text"
                value={namaPenaja}
                onChange={(e) => setNamaPenaja(e.target.value)}
                placeholder="cth: Bank Rakyat / Milo / PIBG / Syarikat XYZ"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Tahap Tajaan</label>
                <select
                  value={tahapTajaan}
                  onChange={(e) => setTahapTajaan(e.target.value as 'utama' | 'rasmi' | 'rakan')}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
                >
                  <option value="utama">Penaja Utama (Platinum)</option>
                  <option value="rasmi">Penaja Rasmi (Emas)</option>
                  <option value="rakan">Rakan Strategik / Agensi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Susunan</label>
                <input
                  type="number"
                  value={susunan}
                  onChange={(e) => setSusunan(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Bentuk Sumbangan / Gelaran Penghargaan
              </label>
              <input
                type="text"
                value={jenisSumbangan}
                onChange={(e) => setJenisSumbangan(e.target.value)}
                placeholder="cth: Tajaan Minuman Rasmi / Piala Pusingan / Sumbangan Kewangan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Slogan / Ucapan Penaja (Pilihan)
              </label>
              <input
                type="text"
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                placeholder="cth: Bersama Memacu Kecemerlangan Anak Pitas"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>

            {/* Muat Naik Logo atau Sepanduk */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-300">Logo / Sepanduk Media</label>
                <select
                  value={jenisMedia}
                  onChange={(e) => setJenisMedia(e.target.value as 'logo' | 'banner')}
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px]"
                >
                  <option value="logo">Format Logo</option>
                  <option value="banner">Format Sepanduk / Poster</option>
                </select>
              </div>

              <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-dashed border-slate-700 hover:border-amber-400 cursor-pointer text-xs font-bold text-slate-300 transition">
                <Upload className="w-4 h-4 text-amber-400" />
                Pilih Fail Gambar (PNG / JPG / WebP)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleMuatNaikFail}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                value={mediaUrl.startsWith('data:') ? '(Gambar dimuat naik — siap disimpan)' : mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="Atau tampal pautan URL logo (https://...)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />

              {mediaUrl && (
                <div className="bg-white rounded-xl p-3 flex items-center justify-center">
                  <img
                    src={mediaUrl}
                    alt="Pratinjau Penaja"
                    className="max-h-24 max-w-full object-contain"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2 font-bold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paparDiBar}
                  onChange={(e) => setPaparDiBar(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
                Papar sentiasa pada Jalur Penaja Kekal TV Screen
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paparDiSlaid}
                  onChange={(e) => setPaparDiSlaid(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
                Papar pada Slaid Khas Penghargaan Penaja
              </label>
            </div>

            <button
              type="submit"
              disabled={sedangProses}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm transition"
            >
              {sedangProses ? 'Menyimpan...' : 'Simpan & Siarkan di TV Screen'}
            </button>
          </form>

          {/* Senarai Penaja Semasa */}
          <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-black text-white">
              Senarai Penaja Berdaftar ({penajaList.length})
            </h2>

            {penajaList.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                Belum ada penaja didaftarkan untuk kejohanan ini.
              </p>
            ) : (
              <div className="space-y-3">
                {penajaList.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
                      p.aktif
                        ? 'bg-slate-950/80 border-slate-800'
                        : 'bg-slate-950/30 border-slate-900 opacity-55'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div className="w-20 h-14 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 border border-slate-700">
                        {p.media_url ? (
                          <img
                            src={p.media_url}
                            alt={p.nama_penaja}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] font-black text-slate-900 text-center leading-tight">
                            {p.nama_penaja.slice(0, 14)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              p.tahap_tajaan === 'utama'
                                ? 'bg-amber-400 text-slate-950'
                                : p.tahap_tajaan === 'rasmi'
                                  ? 'bg-blue-500/25 text-blue-300'
                                  : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {p.tahap_tajaan === 'utama' ? (
                              <Crown className="w-3 h-3" />
                            ) : p.tahap_tajaan === 'rasmi' ? (
                              <Award className="w-3 h-3" />
                            ) : (
                              <Sparkles className="w-3 h-3" />
                            )}
                            {p.tahap_tajaan === 'utama'
                              ? 'Penaja Utama'
                              : p.tahap_tajaan === 'rasmi'
                                ? 'Penaja Rasmi'
                                : 'Rakan Strategik'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {p.papar_di_bar ? '• Jalur Kekal' : ''}{' '}
                            {p.papar_di_slaid ? '• Slaid Khas' : ''}
                          </span>
                        </div>
                        <div className="font-bold text-white text-sm mt-1 truncate">
                          {p.nama_penaja}
                        </div>
                        <div className="text-xs text-amber-300">{p.jenis_sumbangan}</div>
                        {p.slogan && <div className="text-[11px] text-slate-400 italic">"{p.slogan}"</div>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleAktif(p)}
                        className={`p-2 rounded-lg text-xs font-bold ${
                          p.aktif
                            ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                        title={p.aktif ? 'Sembunyikan sementara' : 'Paparkan di TV'}
                      >
                        {p.aktif ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePadam(p.id)}
                        className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400"
                        title="Padam penaja"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}