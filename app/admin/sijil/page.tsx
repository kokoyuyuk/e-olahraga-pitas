'use client';
import LogoMssdPitas from '@/components/LogoMssdPitas';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Award,
  Sparkles,
  Printer,
  Trash2,
  Lock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Search,
  Home,
  X,
  Shield,
  Handshake,
  Users,
  Crown,
} from 'lucide-react';
import TemplatSijilA4, { DataSijilPaparan } from '@/components/TemplatSijilA4';

interface InfoKejohananSijil {
  id: string;
  nama_kejohanan: string;
  kod_url: string;
  penganjur: string;
  lokasi: string | null;
  tarikh_mula: string;
  tarikh_tamat: string | null;
  nama_penandatangan: string;
  jawatan_penandatangan: string;
  no_rujukan_sijil: string;
}

interface SijilRow {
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

const LABEL_KATEGORI: Record<SijilRow['kategori_sijil'], string> = {
  atlet_pencapaian: 'Atlet (Pingat)',
  atlet_penyertaan: 'Atlet (Penyertaan)',
  pegawai_petugas: 'Pegawai / Petugas',
  perasmi_vip: 'Perasmi (VIP)',
  penaja_sponsor: 'Penaja (Sponsor)',
  agensi_ngo: 'Agensi / NGO',
};

export default function AdminSijilPage() {
  const [kodUrl, setKodUrl] = useState('demo-pitas');
  const [pin, setPin] = useState('');
  const [sudahLogin, setSudahLogin] = useState(false);
  const [ralatLogin, setRalatLogin] = useState('');

  const [kejohanan, setKejohanan] = useState<InfoKejohananSijil | null>(null);
  const [sijilList, setSijilList] = useState<SijilRow[]>([]);

  // Penapis & Pratinjau
  const [tapisKat, setTapisKat] = useState<string>('semua');
  const [carian, setCarian] = useState('');
  const [sijilPratinjau, setSijilPratinjau] = useState<SijilRow | null>(null);
  const [modWarna, setModWarna] = useState<'eksekutif' | 'jimat'>('eksekutif');

  // Borang Tambah Manual (VIP, Agensi PDRM/APM/Hospital/NGO, Pegawai, Penaja)
  const [kategoriSijil, setKategoriSijil] =
    useState<SijilRow['kategori_sijil']>('perasmi_vip');
  const [gelaranProtokol, setGelaranProtokol] = useState('Yang Berbahagia Tuan');
  const [namaPenerima, setNamaPenerima] = useState('');
  const [noKpAtauKod, setNoKpAtauKod] = useState('');
  const [organisasiKontinjen, setOrganisasiKontinjen] = useState('');
  const [perananAtauPencapaian, setPerananAtauPencapaian] = useState(
    'PERASMI MAJLIS PENUTUPAN RASMI KEJOHANAN'
  );
  const [butiranTambahan, setButiranTambahan] = useState('');

  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState<{ ok: boolean; teks: string } | null>(null);

  const muatData = useCallback(
    async (pinGuna: string) => {
      const res = await fetch('/api/admin/sijil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kod: kodUrl, pin: pinGuna, action: 'muat_data' }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      setKejohanan(json.kejohanan);
      setSijilList(json.sijilList || []);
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

  const jalankanJanaPukal = async (
    action: 'jana_sijil_atlet' | 'jana_sijil_penaja' | 'jana_sijil_pegawai'
  ) => {
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/sijil', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      await muatData(pin);
    } else {
      setNotis({ ok: false, teks: json.error || 'Gagal menjana sijil.' });
    }
  };

  const isiPratetapAgensi = (jenis: 'pdrm' | 'apm' | 'hospital' | 'ngo' | 'vip') => {
    if (jenis === 'pdrm') {
      setKategoriSijil('agensi_ngo');
      setGelaranProtokol('');
      setNamaPenerima('KETUA POLIS DAERAH / PASUKAN PDRM PITAS');
      setOrganisasiKontinjen('Polis Diraja Malaysia (PDRM) Daerah Pitas');
      setPerananAtauPencapaian('PASUKAN KESELAMATAN & KAWALAN LALU LINTAS RASMI');
      setButiranTambahan('Khidmat kawalan keselamatan sepanjang kejohanan berlangsung');
    } else if (jenis === 'apm') {
      setKategoriSijil('agensi_ngo');
      setGelaranProtokol('');
      setNamaPenerima('ANGKATAN PERTAHANAN AWAM MALAYSIA (APM) PITAS');
      setOrganisasiKontinjen('Pejabat Pertahanan Awam Daerah Pitas');
      setPerananAtauPencapaian('PASUKAN BANTUAN KECEMASAN & PERTOLONGAN CEMAS');
      setButiranTambahan('Siap siaga perubatan kecemasan & logistik keselamatan padang');
    } else if (jenis === 'hospital') {
      setKategoriSijil('agensi_ngo');
      setGelaranProtokol('');
      setNamaPenerima('PASUKAN PERUBATAN HOSPITAL PITAS / KKM');
      setOrganisasiKontinjen('Hospital Pitas / Pejabat Kesihatan Daerah Pitas');
      setPerananAtauPencapaian('PASUKAN PERUBATAN & AMBULANS RASMI KEJOHANAN');
      setButiranTambahan('Khidmat rawatan kecemasan atlet dan pegawai di padang');
    } else if (jenis === 'ngo') {
      setKategoriSijil('agensi_ngo');
      setGelaranProtokol('');
      setNamaPenerima('PERSATUAN BULAN SABIT MERAH (PBSM) / RAKAN NGO');
      setOrganisasiKontinjen('Sukarelawan Komuniti & NGO Daerah Pitas');
      setPerananAtauPencapaian('RAKAN SUKARELAWAN & KEBAJIKAN KEJOHANAN');
      setButiranTambahan('Sumbangan tenaga sukarela dalam menjayakan acara padang & balapan');
    } else {
      setKategoriSijil('perasmi_vip');
      setGelaranProtokol('Yang Berhormat / Tuan');
      setNamaPenerima('');
      setOrganisasiKontinjen('Pejabat Pendidikan Daerah / Pejabat Daerah Pitas');
      setPerananAtauPencapaian('PERASMI MAJLIS PENUTUPAN RASMI KEJOHANAN');
      setButiranTambahan('Menyempurnakan upacara perasmian & penyampaian hadiah utama');
    }
  };

  const handleTambahManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setSedangProses(true);
    setNotis(null);
    const res = await fetch('/api/admin/sijil', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kod: kodUrl,
        pin,
        action: 'tambah_manual',
        kategoriSijil,
        gelaranProtokol,
        namaPenerima,
        noKpAtauKod,
        organisasiKontinjen,
        perananAtauPencapaian,
        butiranTambahan,
      }),
    });
    const json = await res.json();
    setSedangProses(false);
    if (res.ok) {
      setNotis({ ok: true, teks: json.mesej });
      setNamaPenerima('');
      setNoKpAtauKod('');
      await muatData(pin);
    } else {
      setNotis({ ok: false, teks: json.error });
    }
  };

  const handlePadam = async (sijilId: string) => {
    if (!confirm('Padam rekod e-Sijil ini? Kod QR sijil ini tidak lagi sah selepas dipadam.')) return;
    await fetch('/api/admin/sijil', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod: kodUrl, pin, action: 'padam_sijil', sijilId }),
    });
    await muatData(pin);
  };

  const senaraiDitapis = useMemo(() => {
    return sijilList.filter((s) => {
      if (tapisKat !== 'semua' && s.kategori_sijil !== tapisKat) return false;
      if (!carian.trim()) return true;
      const q = carian.toLowerCase();
      return (
        s.nama_penerima.toLowerCase().includes(q) ||
        s.no_siri.toLowerCase().includes(q) ||
        s.organisasi_kontinjen.toLowerCase().includes(q) ||
        s.peranan_atau_pencapaian.toLowerCase().includes(q)
      );
    });
  }, [sijilList, tapisKat, carian]);

  if (!sudahLogin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-2xl"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
              <Award className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-black">Enjin e-Sijil Pro Berverifikasi QR</h1>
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
            <Lock className="w-4 h-4" /> Buka Pusat e-Sijil
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16 print:bg-white print:pb-0">
      {/* MODAL PRATINJAU & CETAK A4 */}
      {sijilPratinjau && kejohanan && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-4 print:static print:bg-white print:p-0">
          <div className="max-w-4xl mx-auto space-y-4 print:max-w-none print:space-y-0">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-2xl p-3 print:hidden">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setModWarna('eksekutif')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                    modWarna === 'eksekutif'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Tema Eksekutif (Biru-Emas)
                </button>
                <button
                  onClick={() => setModWarna('jimat')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                    modWarna === 'jimat'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Mod Cetak Jimat Dakwat (Putih)
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                >
                  <Printer className="w-4 h-4" /> Cetak / Simpan PDF A4
                </button>
                <button
                  onClick={() => setSijilPratinjau(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <TemplatSijilA4
              modWarna={modWarna}
              sijil={{
                ...sijilPratinjau,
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

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-amber-500/30 px-4 py-4 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
              <Award className="w-4 h-4" /> Enjin e-Sijil Pro (5 Kategori + Pengesahan QR)
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <LogoMssdPitas saiz="md" />
              <h1 className="text-lg sm:text-xl font-black text-white">
              {kejohanan?.nama_kejohanan}
            </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/sijil/${kodUrl}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Portal Muat Turun Awam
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

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-6 print:hidden">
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

        {/* 3 BUTANG PENJANA PUKAL 1-KLIK */}
        <section className="grid md:grid-cols-3 gap-4">
          <button
            type="button"
            disabled={sedangProses}
            onClick={() => jalankanJanaPukal('jana_sijil_atlet')}
            className="text-left rounded-2xl bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-400/50 p-4 hover:border-amber-300 transition space-y-1.5"
          >
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-black uppercase">
              <Sparkles className="w-4 h-4" /> Jana 1-Klik Atlet
            </div>
            <div className="text-sm font-black text-white">
              Sijil Pencapaian Pingat & Penyertaan
            </div>
            <p className="text-[11px] text-slate-300">
              Sedut automatik pemenang sah (Emas/Perak/Gangsa + Pecah Rekod) & semua atlet berdaftar.
            </p>
          </button>

          <button
            type="button"
            disabled={sedangProses}
            onClick={() => jalankanJanaPukal('jana_sijil_penaja')}
            className="text-left rounded-2xl bg-gradient-to-br from-blue-600/20 to-slate-900 border border-blue-400/50 p-4 hover:border-blue-300 transition space-y-1.5"
          >
            <div className="inline-flex items-center gap-1.5 text-blue-300 text-xs font-black uppercase">
              <Handshake className="w-4 h-4" /> Jana 1-Klik Penaja
            </div>
            <div className="text-sm font-black text-white">
              Sijil Penghargaan Penaja (Sponsor)
            </div>
            <p className="text-[11px] text-slate-300">
              Sedut terus daripada senarai Penaja Utama, Rasmi & Rakan Strategik di TV Screen.
            </p>
          </button>

          <button
            type="button"
            disabled={sedangProses}
            onClick={() => jalankanJanaPukal('jana_sijil_pegawai')}
            className="text-left rounded-2xl bg-gradient-to-br from-emerald-500/20 to-slate-900 border border-emerald-400/50 p-4 hover:border-emerald-300 transition space-y-1.5"
          >
            <div className="inline-flex items-center gap-1.5 text-emerald-300 text-xs font-black uppercase">
              <Users className="w-4 h-4" /> Jana 1-Klik Pegawai
            </div>
            <div className="text-sm font-black text-white">
              Sijil Kehadiran & Lantikan Petugas
            </div>
            <p className="text-[11px] text-slate-300">
              Sedut daripada Jadual Bertugas Pegawai lengkap dengan jam bertugas (rujukan SPLKPM).
            </p>
          </button>
        </section>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* BORANG TAMBAH MANUAL (PERASMI VIP & AGENSI PDRM/APM/HOSPITAL/NGO) */}
          <form
            onSubmit={handleTambahManual}
            className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3.5 h-fit"
          >
            <h2 className="text-base font-black text-amber-400">
              + Keluarkan Sijil Perasmi / Agensi / Khas
            </h2>

            {/* Butang Pratetap Pantas */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400">Pratetap 1-Klik Lapangan:</div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => isiPratetapAgensi('vip')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold"
                >
                  <Crown className="w-3 h-3" /> Perasmi VIP
                </button>
                <button
                  type="button"
                  onClick={() => isiPratetapAgensi('pdrm')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 border border-blue-400/40 text-blue-300 text-[11px] font-bold"
                >
                  <Shield className="w-3 h-3" /> Polis (PDRM)
                </button>
                <button
                  type="button"
                  onClick={() => isiPratetapAgensi('apm')}
                  className="px-2.5 py-1 rounded-lg bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[11px] font-bold"
                >
                  APM
                </button>
                <button
                  type="button"
                  onClick={() => isiPratetapAgensi('hospital')}
                  className="px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-400/40 text-red-300 text-[11px] font-bold"
                >
                  Hospital / KKM
                </button>
                <button
                  type="button"
                  onClick={() => isiPratetapAgensi('ngo')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold"
                >
                  PBSM / NGO
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Kategori Sijil</label>
              <select
                value={kategoriSijil}
                onChange={(e) => setKategoriSijil(e.target.value as SijilRow['kategori_sijil'])}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
              >
                <option value="perasmi_vip">Sijil Penghargaan Perasmi (VIP)</option>
                <option value="agensi_ngo">Sijil Penghargaan Agensi (Polis/APM/Hospital/NGO)</option>
                <option value="penaja_sponsor">Sijil Penghargaan Penaja (Sponsor)</option>
                <option value="pegawai_petugas">Sijil Kehadiran Pegawai / Petugas</option>
                <option value="atlet_pencapaian">Sijil Pencapaian Atlet (Manual / Olahragawan)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Gelaran</label>
                <input
                  type="text"
                  value={gelaranProtokol}
                  onChange={(e) => setGelaranProtokol(e.target.value)}
                  placeholder="YB / Tuan"
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Nama Penerima / Agensi
                </label>
                <input
                  type="text"
                  value={namaPenerima}
                  onChange={(e) => setNamaPenerima(e.target.value)}
                  placeholder="Nama penuh penerima atau agensi"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Organisasi / Jabatan / Sekolah
              </label>
              <input
                type="text"
                value={organisasiKontinjen}
                onChange={(e) => setOrganisasiKontinjen(e.target.value)}
                placeholder="cth: Pejabat Pendidikan Daerah Pitas / PDRM Pitas"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Peranan / Gelaran Penghargaan / Pencapaian
              </label>
              <input
                type="text"
                value={perananAtauPencapaian}
                onChange={(e) => setPerananAtauPencapaian(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  No. KP / Kod (Pilihan)
                </label>
                <input
                  type="text"
                  value={noKpAtauKod}
                  onChange={(e) => setNoKpAtauKod(e.target.value)}
                  placeholder="Kosongkan untuk VIP/Agensi"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Butiran Tambahan
                </label>
                <input
                  type="text"
                  value={butiranTambahan}
                  onChange={(e) => setButiranTambahan(e.target.value)}
                  placeholder="cth: Sumbangan RM2,000"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sedangProses}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs transition"
            >
              Jana e-Sijil & Kod QR Sekarang
            </button>
          </form>

          {/* SENARAI e-SIJIL DIKELUARKAN */}
          <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-white">
                Daftar e-Sijil Rasmi ({senaraiDitapis.length})
              </h2>
              <select
                value={tapisKat}
                onChange={(e) => setTapisKat(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="semua">Semua Kategori ({sijilList.length})</option>
                {Object.entries(LABEL_KATEGORI).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={carian}
                onChange={(e) => setCarian(e.target.value)}
                placeholder="Cari nama penerima, no. siri, organisasi atau acara..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {senaraiDitapis.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">
                  Belum ada e-Sijil dalam kategori ini. Klik butang Jana 1-Klik di atas atau tambah
                  secara manual.
                </p>
              ) : (
                senaraiDitapis.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-blue-600/25 text-blue-300 text-[10px] font-black uppercase">
                          {LABEL_KATEGORI[s.kategori_sijil]}
                        </span>
                        <span className="text-[10px] font-mono text-amber-300">{s.no_siri}</span>
                      </div>
                      <div className="font-bold text-sm text-white mt-1 truncate">
                        {s.gelaran_protokol ? `${s.gelaran_protokol} ` : ''}
                        {s.nama_penerima}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {s.peranan_atau_pencapaian} • {s.organisasi_kontinjen}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSijilPratinjau(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold"
                      >
                        <Printer className="w-3.5 h-3.5" /> Papar / Cetak
                      </button>
                      <Link
                        href={`/sijil/sah/${encodeURIComponent(s.no_siri)}`}
                        target="_blank"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                        title="Semak halaman QR"
                      >
                        QR
                      </Link>
                      <button
                        type="button"
                        onClick={() => handlePadam(s.id)}
                        className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}