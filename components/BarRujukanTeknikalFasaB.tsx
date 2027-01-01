'use client';

import { useState } from 'react';
import {
  Trophy,
  Wrench,
  Wind,
  Printer,
  FileSpreadsheet,
  Flame,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Save,
} from 'lucide-react';
import { JenisAcaraHakim } from '@/lib/penghakimanFasaA';
import {
  MetaTeknikalFasaB,
  analisisBacaanAngin,
  isAcaraKenaAngin,
  kesanSpesifikasiAlatanMSSM,
} from '@/lib/penghakimanFasaB';

interface Props {
  namaAcara: string;
  jenis: JenisAcaraHakim;
  meta: MetaTeknikalFasaB;
  bilPecahRekod: number;
  sedangSimpanMeta?: boolean;
  onUbahMeta: (perubahan: Partial<MetaTeknikalFasaB>) => void;
  onSimpanMeta: () => void;
  onBukaCetak: (mod: 'kosong' | 'rasmi') => void;
}

export default function BarRujukanTeknikalFasaB({
  namaAcara,
  jenis,
  meta,
  bilPecahRekod,
  sedangSimpanMeta = false,
  onUbahMeta,
  onSimpanMeta,
  onBukaCetak,
}: Props) {
  const [bukaPegawai, setBukaPegawai] = useState(false);

  const alatan = kesanSpesifikasiAlatanMSSM(namaAcara, jenis);
  const kenaAngin = isAcaraKenaAngin(namaAcara, jenis);
  const angin = analisisBacaanAngin(meta.bacaan_angin);

  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#0B1F3A] via-slate-900 to-slate-950 border border-amber-400/40 p-4 space-y-3.5 shadow-xl print:hidden">
      {/* Bar Atas: Tajuk Fasa B + Butang Cetak A4 Hybrid */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/50 text-amber-300 text-[11px] font-black uppercase tracking-wider">
            <Wrench className="w-3.5 h-3.5" /> Rujukan Teknikal WA / MSSM (Fasa B)
          </span>

          {bilPecahRekod > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-black uppercase animate-pulse">
              <Flame className="w-3.5 h-3.5" /> {bilPecahRekod} Catatan Melepasi Rekod!
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onBukaCetak('kosong')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-black"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-300" /> Cetak Borang Kosong A4
          </button>

          <button
            type="button"
            onClick={() => onBukaCetak('rasmi')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak Keputusan Rasmi A4
          </button>
        </div>
      </div>

      {/* 3 Kad Utama: Spesifikasi Alatan, Rekod Kejohanan, Bacaan Angin */}
      <div className="grid lg:grid-cols-3 gap-3">
        {/* 1. SPESIFIKASI ALATAN MSSM */}
        <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
            <Wrench className="w-3.5 h-3.5" /> Spesifikasi Rasmi Alatan ({alatan.kategori})
          </div>
          <div className="text-sm font-black text-white">{alatan.ringkas}</div>
          <div className="text-[11px] text-slate-400 leading-snug">{alatan.perincian}</div>
        </div>

        {/* 2. REKOD KEJOHANAN SEMASA (MSSD/MSSN) */}
        <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
              <Trophy className="w-3.5 h-3.5" /> Rekod Kejohanan Semasa
            </span>
            <span className="text-[10px] text-slate-400 font-semibold">
              {jenis === 'balapan' ? 'Unit: saat / m:ss.xx' : 'Unit: meter'}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            <input
              type="text"
              value={meta.rekod_nilai}
              onChange={(e) => onUbahMeta({ rekod_nilai: e.target.value })}
              placeholder={jenis === 'balapan' ? '11.18' : '4.90'}
              className="col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs font-black text-amber-300 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="text"
              value={meta.rekod_pemegang}
              onChange={(e) => onUbahMeta({ rekod_pemegang: e.target.value })}
              placeholder="Pemegang & Tahun (cth: SMK Pitas 2024)"
              className="col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        {/* 3. MEDAN BACAAN ANGIN (WIND GAUGE) */}
        <div
          className={`rounded-xl p-3 space-y-2 border ${
            kenaAngin
              ? angin.dibantuAngin
                ? 'bg-amber-950/35 border-amber-400/70'
                : 'bg-slate-950/75 border-emerald-500/40'
              : 'bg-slate-950/50 border-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
              <Wind className="w-3.5 h-3.5" /> Bacaan Angin (m/s)
            </span>
            <span className="text-[10px] font-bold text-slate-400">
              {kenaAngin ? 'WA TR 17.13 / 29.10' : 'Tidak Wajib Acara Ini'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={meta.bacaan_angin}
              onChange={(e) => onUbahMeta({ bacaan_angin: e.target.value })}
              placeholder={kenaAngin ? 'cth: +1.4 atau -0.3' : 'Opsyenal'}
              className="w-32 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs font-black text-white focus:border-emerald-400 focus:outline-none"
            />

            <div className="flex-1 text-[11px] font-bold leading-tight">
              {angin.ralatFormat ? (
                <span className="text-red-300">Format tidak sah (cth: +1.2)</span>
              ) : !angin.adaBacaan ? (
                <span className="text-slate-400">
                  {kenaAngin ? 'Had sah rekod: <= +2.0 m/s' : 'Tiada had angin bagi acara ini'}
                </span>
              ) : angin.dibantuAngin && kenaAngin ? (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {angin.paparan} — Sah Pingat, Tidak Sah Rekod
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {angin.paparan} — Sah Rekod &amp; Pingat
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bar Bawah: Butiran Pegawai Cetak A4 (Boleh Lipat) & Simpan Meta */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
        <button
          type="button"
          onClick={() => setBukaPegawai((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 hover:text-amber-300"
        >
          {bukaPegawai ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          Tetapan Nama Ketua Hakim, Refri &amp; Sektor (Untuk Cetakan Borang A4)
        </button>

        <button
          type="button"
          disabled={sedangSimpanMeta}
          onClick={onSimpanMeta}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-black"
        >
          <Save className="w-3 h-3" />
          {sedangSimpanMeta ? 'Menyimpan...' : 'Simpan Rekod & Angin'}
        </button>
      </div>

      {bukaPegawai && (
        <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Nama Ketua Hakim Acara
            </label>
            <input
              type="text"
              value={meta.nama_ketua_hakim}
              onChange={(e) => onUbahMeta({ nama_ketua_hakim: e.target.value })}
              placeholder="cth: En. Norman bin Lantayan"
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Nama Refri Balapan / Padang
            </label>
            <input
              type="text"
              value={meta.nama_refri}
              onChange={(e) => onUbahMeta({ nama_refri: e.target.value })}
              placeholder="cth: En. Alfreoddin bin Mait"
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Lokasi / Sektor / No. Acara
            </label>
            <input
              type="text"
              value={meta.lokasi_sektor}
              onChange={(e) => onUbahMeta({ lokasi_sektor: e.target.value })}
              placeholder="cth: Padang Utama • Sektor A"
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>
        </div>
      )}
    </section>
  );
}