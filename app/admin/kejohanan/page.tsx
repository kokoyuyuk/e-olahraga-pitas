'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Trophy,
  PlusCircle,
  Settings,
  Users,
  Lock,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Home,
  Tv,
  Sparkles,
  Archive,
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
  dikunci_arkib: boolean;
  bil_kontinjen: number;
  bil_acara: number;
  bil_atlet: number;
}

interface KontinjenRow {
  id: string;
  kod_kontinjen: string;
  nama: string;
  warna_hex: string;
  pin_pengurus: string;
  mata_sukantara: number;
  emas: number;
  perak: number;
  gangsa: number;
  jumlah_mata: number;
}

interface ButiranKejohanan {
  id: string;
  nama_kejohanan: string;
  kod_url: string;
  peringkat: string;
  pin_hakim: string;
  bonus_pecah_rekod: number;
  nama_penandatangan: string;
  jawatan_penandatangan: string;
  no_rujukan_sijil: string;
  dikunci_arkib: boolean;
}

export default function UrusKejohananPage() {
  const [tab, setTab] = useState<'senarai' | 'cipta' | 'urus'>('senarai');
  const [senarai, setSenarai] = useState<KejohananRingkas[]>([]);
  const [loading, setLoading] = useState(true);

  // Borang Cipta Kejohanan Baharu
  const [namaKejohanan, setNamaKejohanan] = useState('');
  const [kodUrl, setKodUrl] = useState('');
  const [peringkat, setPeringkat] = useState<'sekolah' | 'mssd' | 'mssn'>('mssd');
  const [penganjur, setPenganjur] = useState('Pejabat Pendidikan Daerah Pitas');
  const [lokasi, setLokasi] = useState('Kompleks Sukan Daerah Pitas, Sabah');
  const [tarikhMula, setTarikhMula] = useState('2027-02-15');
  const [tarikhTamat, setTarikhTamat] = useState('2027-02-17');
  const [pinAdmin, setPinAdmin] = useState('123456');
  const [pinHakim, setPinHakim] = useState('2027');
  const [hadIndividu, setHadIndividu] = useState(3);
  const [hadPasukan, setHadPasukan] = useState(2);
  const [bonusPecahRekod, setBonusPecahRekod] = useState(5);
  const [namaPenandatangan, setNamaPenandatangan] = useState('Pegawai Pendidikan Daerah Pitas');
  const [jawatanPenandatangan, setJawatanPenandatangan] = useState(
    'Pengerusi Jawatankuasa Pengelola Kejohanan'
  );
  const [noRujukanSijil, setNoRujukanSijil] = useState('PPDP/OLH/2027');
  const [janaRumahSukan, setJanaRumahSukan] = useState(false);

  // State Pengurusan Kontinjen & Tetapan
  const [kodUrus, setKodUrus] = useState('demo-pitas');
  const [pinUrus, setPinUrus] = useState('');
  const [butiran, setButiran] = useState<ButiranKejohanan | null>(null);
  const [kontinjenList, setKontinjenList] = useState<KontinjenRow[]>([]);

  // Tambah Kontinjen Baharu
  const [kKod, setKKod] = useState('');
  const [kNama, setKNama] = useState('');
  const [kWarna, setKWarna] = useState('#2563EB');
  const [kPin, setKPin] = useState('');
  const [kSukantara, setKSukantara] = useState(0);

  // Edit Tetapan e-Sijil & Arkib
  const [setPenandatangan, setSetPenandatangan] = useState('');
  const [setJawatan, setSetJawatan] = useState('');
  const [setRujukan, setSetRujukan] = useState('');
  const [editPinHakim, setEditPinHakim] = useState('');
  const [setBonus, setSetBonus] = useState(5);
  const [setArkib, setSetArkib] = useState(false);

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatSenarai = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/kejohanan', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      setSenarai(json.senarai || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    muatSenarai();
  }, [muatSenarai]);

  const muatButiran = async (kod: string, pin: string) => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/kejohanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'muat_butiran', kod, pin }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setButiran(json.kejohanan);
      setKontinjenList(json.kontinjenList || []);
      setSetPenandatangan(json.kejohanan.nama_penandatangan || '');
      setSetJawatan(json.kejohanan.jawatan_penandatangan || '');
      setSetRujukan(json.kejohanan.no_rujukan_sijil || '');
      setEditPinHakim(json.kejohanan.pin_hakim || '2027');
      setSetBonus(json.kejohanan.bonus_pecah_rekod ?? 5);
      setSetArkib(Boolean(json.kejohanan.dikunci_arkib));
    } else {
      setNotis({ ok: false, teks: json.error || 'PIN Admin tidak sah.' });
    }
  };

  const handleCipta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/kejohanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'cipta_kejohanan',
        namaKejohanan,
        kodUrl,
        peringkat,
        penganjur,
        lokasi,
        tarikhMula,
        tarikhTamat,
        pinAdmin,
        pinHakim,
        hadIndividu,
        hadPasukan,
        bonusPecahRekod,
        namaPenandatangan,
        jawatanPenandatangan,
        noRujukanSijil,
        janaRumahSukan,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setKodUrus(json.kodUrl);
      setPinUrus(pinAdmin);
      setNamaKejohanan('');
      setKodUrl('');
      await muatSenarai();
      setTab('senarai');
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal mencipta kejohanan.' });
    }
  };

  const handleTambahKontinjen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!butiran) return;
    setSedangProses(true);
    const res = await fetch('/api/admin/kejohanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'tambah_kontinjen',
        kod: butiran.kod_url,
        pin: pinUrus,
        kodKontinjen: kKod,
        nama: kNama,
        warnaHex: kWarna,
        pinPengurus: kPin,
        mataSukantara: kSukantara,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setKKod('');
      setKNama('');
      setKPin('');
      setKSukantara(0);
      await muatButiran(butiran.kod_url, pinUrus);
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const handleSimpanSukantara = async (k: KontinjenRow, nilaiBaharu: number) => {
    if (!butiran) return;
    const res = await fetch('/api/admin/kejohanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'kemaskini_kontinjen',
        kod: butiran.kod_url,
        pin: pinUrus,
        kontinjenId: k.id,
        nama: k.nama,
        warnaHex: k.warna_hex,
        pinPengurus: k.pin_pengurus,
        mataSukantara: nilaiBaharu,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatButiran(butiran.kod_url, pinUrus);
    }
  };

  const handlePadamKontinjen = async (kontinjenId: string) => {
    if (!butiran || !confirm('Padam kontinjen ini beserta semua atletnya?')) return;
    await fetch('/api/admin/kejohanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'padam_kontinjen',
        kod: butiran.kod_url,
        pin: pinUrus,
        kontinjenId,
      }),
    });
    await muatButiran(butiran.kod_url, pinUrus);
  };

  const handleSimpanTetapan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!butiran) return;
    setSedangProses(true);
    const res = await fetch('/api/admin/kejohanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'kemaskini_tetapan',
        kod: butiran.kod_url,
        pin: pinUrus,
        namaPenandatangan: setPenandatangan,
        jawatanPenandatangan: setJawatan,
        noRujukanSijil: setRujukan,
        pinHakim: editPinHakim,
        bonusPecahRekod: setBonus,
        dikunciArkib: setArkib,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatSenarai();
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <Trophy className="w-4 h-4" /> Pengurusan Induk Kejohanan & Kontinjen
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="sm" />
              <h1 className="text-xl font-black text-white">Cipta & Urus Kejohanan e-Olahraga Pro</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/acara"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Penjana Acara
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
            >
              <Home className="w-3.5 h-3.5" /> Lobi Utama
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

        {/* Navigasi Tab */}
        <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setTab('senarai')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'senarai' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-4 h-4" /> Senarai Kejohanan ({senarai.length})
          </button>
          <button
            onClick={() => setTab('cipta')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'cipta' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> Cipta Kejohanan Baharu
          </button>
          <button
            onClick={() => setTab('urus')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              tab === 'urus' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Settings className="w-4 h-4" /> Urus Kontinjen & Tetapan Sijil
          </button>
        </div>

        {/* TAB 1: SENARAI KEJOHANAN */}
        {tab === 'senarai' && (
          <div className="grid md:grid-cols-2 gap-4">
            {loading ? (
              <p className="text-sm text-slate-400">Memuatkan senarai kejohanan...</p>
            ) : (
              senarai.map((kj) => (
                <div
                  key={kj.id}
                  className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded bg-blue-600/25 text-blue-300 text-[11px] font-black uppercase">
                        {kj.peringkat} • /{kj.kod_url}
                      </span>
                      {kj.dikunci_arkib ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-[10px] font-bold">
                          <Archive className="w-3 h-3" /> ARKIB KEKAL
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
                          AKTIF
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-black text-white">{kj.nama_kejohanan}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {kj.penganjur} {kj.lokasi ? `• ${kj.lokasi}` : ''}
                    </p>
                    <div className="flex gap-3 text-xs text-slate-300 mt-3 font-semibold">
                      <span>{kj.bil_kontinjen} Kontinjen</span>
                      <span>•</span>
                      <span>{kj.bil_acara} Acara</span>
                      <span>•</span>
                      <span>{kj.bil_atlet} Atlet</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
                    <button
                      onClick={() => {
                        setKodUrus(kj.kod_url);
                        setButiran(null);
                        setTab('urus');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" /> Urus Kontinjen & PIN
                    </button>
                    <Link
                      href={`/skrin/${kj.kod_url}`}
                      target="_blank"
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Tv className="w-3.5 h-3.5" /> TV Screen
                    </Link>
                    <Link
                      href={`/live/${kj.kod_url}`}
                      target="_blank"
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                    >
                      Portal Live
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: CIPTA KEJOHANAN BAHARU */}
        {tab === 'cipta' && (
          <form
            onSubmit={handleCipta}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6"
          >
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-lg font-black text-white">Cipta Kejohanan Baharu</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Menyokong Mod Hari Sukan Sekolah (Rumah Sukan), MSSD Peringkat Daerah, dan MSSN.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Rasmi Kejohanan
                </label>
                <input
                  type="text"
                  value={namaKejohanan}
                  onChange={(e) => setNamaKejohanan(e.target.value)}
                  placeholder="cth: Kejohanan Olahraga MSSD Pitas Kali Ke-58 (2027)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Kod Pautan URL (Kosong = Auto-Jana)
                </label>
                <input
                  type="text"
                  value={kodUrl}
                  onChange={(e) => setKodUrl(e.target.value)}
                  placeholder="cth: mssd-pitas-2027 atau sukan-smkpp-2027"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Peringkat / Mod Kejohanan
                </label>
                <select
                  value={peringkat}
                  onChange={(e) => {
                    const val = e.target.value as 'sekolah' | 'mssd' | 'mssn';
                    setPeringkat(val);
                    setJanaRumahSukan(val === 'sekolah');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="sekolah">Mod Sekolah (Hari Sukan / Rumah Sukan)</option>
                  <option value="mssd">Mod MSSD (Peringkat Daerah)</option>
                  <option value="mssn">Mod MSSN (Peringkat Negeri)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Penganjur Rasmi
                </label>
                <input
                  type="text"
                  value={penganjur}
                  onChange={(e) => setPenganjur(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Lokasi / Venue</label>
                <input
                  type="text"
                  value={lokasi}
                  onChange={(e) => setLokasi(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Tarikh Mula</label>
                  <input
                    type="date"
                    value={tarikhMula}
                    onChange={(e) => setTarikhMula(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Tarikh Tamat</label>
                  <input
                    type="date"
                    value={tarikhTamat}
                    onChange={(e) => setTarikhTamat(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Tetapan PIN & Peraturan MSSM */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-slate-800">
              <div>
                <label className="block text-xs font-bold text-amber-300 mb-1">PIN Admin</label>
                <input
                  type="text"
                  value={pinAdmin}
                  onChange={(e) => setPinAdmin(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-amber-300 mb-1">PIN Hakim/QR</label>
                <input
                  type="text"
                  value={pinHakim}
                  onChange={(e) => setPinHakim(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Had Individu</label>
                <input
                  type="number"
                  value={hadIndividu}
                  onChange={(e) => setHadIndividu(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Had Pasukan</label>
                <input
                  type="number"
                  value={hadPasukan}
                  onChange={(e) => setHadPasukan(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Bonus Rekod</label>
                <input
                  type="number"
                  value={bonusPecahRekod}
                  onChange={(e) => setBonusPecahRekod(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            {/* Tetapan Rasmi e-Sijil */}
            <div className="grid md:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
              <div>
                <label className="block text-xs font-bold text-emerald-300 mb-1">
                  Nama Penandatangan e-Sijil
                </label>
                <input
                  type="text"
                  value={namaPenandatangan}
                  onChange={(e) => setNamaPenandatangan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-emerald-300 mb-1">
                  Jawatan Penandatangan
                </label>
                <input
                  type="text"
                  value={jawatanPenandatangan}
                  onChange={(e) => setJawatanPenandatangan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-emerald-300 mb-1">
                  Awalan No. Siri e-Sijil
                </label>
                <input
                  type="text"
                  value={noRujukanSijil}
                  onChange={(e) => setNoRujukanSijil(e.target.value)}
                  placeholder="cth: PPDP/OLH/2027"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-bold text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={janaRumahSukan}
                onChange={(e) => setJanaRumahSukan(e.target.checked)}
                className="accent-amber-400 w-4 h-4"
              />
              Jana 4 Rumah Sukan lalai secara automatik (Merah, Biru, Hijau, Kuning — PIN 1001–1004)
            </label>

            <button
              type="submit"
              disabled={sedangProses}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm transition"
            >
              {sedangProses ? 'Mencipta...' : 'Cipta Kejohanan Sekarang'}
            </button>
          </form>
        )}

        {/* TAB 3: URUS KONTINJEN, PIN PENGURUS & TETAPAN e-SIJIL */}
        {tab === 'urus' && (
          <div className="space-y-6">
            {!butiran ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  muatButiran(kodUrus, pinUrus);
                }}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-6 max-w-md mx-auto space-y-4"
              >
                <div className="flex items-center gap-2 text-blue-400 font-black">
                  <Lock className="w-5 h-5" /> Pengesahan PIN Admin Kejohanan
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Pilih Kejohanan
                  </label>
                  <select
                    value={kodUrus}
                    onChange={(e) => setKodUrus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  >
                    {senarai.map((s) => (
                      <option key={s.id} value={s.kod_url}>
                        {s.nama_kejohanan} ({s.kod_url})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">PIN Admin</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pinUrus}
                    onChange={(e) => setPinUrus(e.target.value)}
                    placeholder="cth: 123456"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm tracking-widest"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm"
                >
                  Buka Pengurusan Kontinjen
                </button>
              </form>
            ) : (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Tambah Kontinjen + Tetapan e-Sijil */}
                <div className="space-y-5">
                  <form
                    onSubmit={handleTambahKontinjen}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3"
                  >
                    <h2 className="text-sm font-black text-amber-400">
                      + Tambah Sekolah / Rumah Sukan
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={kKod}
                        onChange={(e) => setKKod(e.target.value)}
                        placeholder="Kod (cth: P05)"
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono uppercase"
                        required
                      />
                      <input
                        type="text"
                        value={kPin}
                        onChange={(e) => setKPin(e.target.value)}
                        placeholder="PIN (cth: 1005)"
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                        required
                      />
                    </div>
                    <input
                      type="text"
                      value={kNama}
                      onChange={(e) => setKNama(e.target.value)}
                      placeholder="Nama Sekolah / Rumah Sukan"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      required
                    />
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        Warna:
                        <input
                          type="color"
                          value={kWarna}
                          onChange={(e) => setKWarna(e.target.value)}
                          className="w-8 h-8 rounded bg-transparent border-0 cursor-pointer"
                        />
                      </label>
                      <input
                        type="number"
                        value={kSukantara}
                        onChange={(e) => setKSukantara(Number(e.target.value))}
                        placeholder="Mata Sukantara"
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={sedangProses}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs"
                    >
                      Simpan Kontinjen Baharu
                    </button>
                  </form>

                  {/* Tetapan Penandatangan e-Sijil & Arkib */}
                  <form
                    onSubmit={handleSimpanTetapan}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3"
                  >
                    <h2 className="text-sm font-black text-emerald-400">
                      Tetapan e-Sijil & Arkib Kejohanan
                    </h2>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Nama Penandatangan Sijil
                      </label>
                      <input
                        type="text"
                        value={setPenandatangan}
                        onChange={(e) => setSetPenandatangan(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Jawatan Penandatangan
                      </label>
                      <input
                        type="text"
                        value={setJawatan}
                        onChange={(e) => setSetJawatan(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          Kod Siri Sijil
                        </label>
                        <input
                          type="text"
                          value={setRujukan}
                          onChange={(e) => setSetRujukan(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          PIN Hakim
                        </label>
                        <input
                          type="text"
                          value={editPinHakim}
                          onChange={(e) => setEditPinHakim(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-amber-300 font-bold pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={setArkib}
                        onChange={(e) => setSetArkib(e.target.checked)}
                        className="accent-amber-400"
                      />
                      Kunci sebagai Arkib Rasmi (Kejohanan Tamat)
                    </label>
                    <button
                      type="submit"
                      disabled={sedangProses}
                      className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" /> Simpan Tetapan
                    </button>
                  </form>
                </div>

                {/* Senarai Kontinjen Aktif & Edit Mata Sukantara */}
                <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-black text-white">{butiran.nama_kejohanan}</h2>
                      <p className="text-xs text-slate-400">
                        Senarai Kontinjen & PIN Pengurus Pasukan ({kontinjenList.length} pasukan)
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {kontinjenList.map((k) => (
                      <div
                        key={k.id}
                        className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="w-3.5 h-9 rounded-full shrink-0"
                            style={{ backgroundColor: k.warna_hex }}
                          />
                          <div>
                            <div className="font-bold text-sm text-white">
                              <span className="font-mono text-amber-300 mr-1.5">
                                [{k.kod_kontinjen}]
                              </span>
                              {k.nama}
                            </div>
                            <div className="text-xs text-slate-400">
                              PIN Pengurus:{' '}
                              <span className="font-mono font-bold text-emerald-300">
                                {k.pin_pengurus}
                              </span>{' '}
                              • Pingat: {k.emas}E {k.perak}P {k.gangsa}G • Jumlah Mata:{' '}
                              <strong className="text-white">{k.jumlah_mata}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-[11px] text-slate-400">Sukantara:</label>
                          <input
                            type="number"
                            defaultValue={k.mata_sukantara}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (val !== k.mata_sukantara) handleSimpanSukantara(k, val);
                            }}
                            className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-bold text-center text-amber-300"
                          />
                          <button
                            onClick={() => handlePadamKontinjen(k.id)}
                            className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400"
                            title="Padam kontinjen"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}