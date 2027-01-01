'use client';

import { Printer, X, FileSpreadsheet, Award } from 'lucide-react';
import LogoCetakRasmi from '@/components/LogoCetakRasmi';
import { JenisAcaraHakim } from '@/lib/penghakimanFasaA';
import {
  CalonRankingRasmi,
  MetaTeknikalFasaB,
  analisisBacaanAngin,
  isAcaraKenaAngin,
  kesanSpesifikasiAlatanMSSM,
  semakPecahRekod,
  susunKedudukanRasmi,
} from '@/lib/penghakimanFasaB';

interface Props {
  buka: boolean;
  mod: 'kosong' | 'rasmi';
  kodKejohanan: string;
  kodAcara: string;
  namaAcara: string;
  jenis: JenisAcaraHakim;
  meta: MetaTeknikalFasaB;
  peserta: CalonRankingRasmi[];
  onTukarMod: (modBaru: 'kosong' | 'rasmi') => void;
  onTutup: () => void;
}

export default function BorangHakimCetakA4({
  buka,
  mod,
  kodKejohanan,
  kodAcara,
  namaAcara,
  jenis,
  meta,
  peserta,
  onTukarMod,
  onTutup,
}: Props) {
  if (!buka) return null;

  const alatan = kesanSpesifikasiAlatanMSSM(namaAcara, jenis);
  const kenaAngin = isAcaraKenaAngin(namaAcara, jenis);
  const angin = analisisBacaanAngin(meta.bacaan_angin);
  const senaraiRanking = susunKedudukanRasmi(peserta, jenis);
  const tarikhCetak = new Date().toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-4 print:static print:bg-white print:p-0 print:overflow-visible">
      <div className="max-w-[900px] mx-auto space-y-4 print:max-w-none print:space-y-0">
        {/* Bar Kawalan Pratonton (Sembunyi semasa cetak PDF) */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-2xl p-3 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onTukarMod('kosong')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black ${
                mod === 'kosong'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Borang Kosong Sedia Isi (A4)
            </button>
            <button
              type="button"
              onClick={() => onTukarMod('rasmi')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black ${
                mod === 'rasmi'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Award className="w-3.5 h-3.5" /> Borang Keputusan Rasmi (A4)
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
              onClick={onTutup}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Tutup borang cetak"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* KANVAS KERTAS A4 RASMI */}
        <div
          className="bg-white text-slate-950 p-6 sm:p-8 rounded-xl shadow-2xl print:shadow-none print:rounded-none print:p-4"
          style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
        >
          {/* Kepala Surat Rasmi 3-Kolum */}
          <div className="flex items-center justify-between gap-4 border-b-2 border-slate-950 pb-3.5 mb-4">
            <LogoCetakRasmi varian="resit" kod={kodKejohanan} />

            <div className="flex-1 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-600">
                JAWATANKUASA TEKNIKAL &amp; PENGHAKIMAN OLAHRAGA
              </div>
              <h1 className="text-base sm:text-lg font-black uppercase text-slate-950 mt-0.5">
                {mod === 'kosong'
                  ? 'BORANG PENGHAKIMAN LAPANGAN RASMI (START LIST)'
                  : 'BORANG KEPUTUSAN RASMI ACARA (AUDIT REFRI)'}
              </h1>
              <div className="text-xs font-bold text-slate-700 uppercase">
                {namaAcara} • KOD: {kodAcara}
              </div>
            </div>

            <div className="text-right shrink-0 border border-slate-900 rounded-lg px-2.5 py-1.5 bg-slate-50">
              <div className="text-[9px] font-bold uppercase text-slate-500">Kategori</div>
              <div className="text-sm font-black font-mono text-slate-950">{alatan.kategori}</div>
              <div className="text-[9px] font-semibold text-slate-600 uppercase">
                {jenis.replace('_', ' ')}
              </div>
            </div>
          </div>

          {/* Kotak Rujukan Teknikal WA / MSSM */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 text-[11px]">
            <div className="border border-slate-400 rounded-lg p-2 bg-slate-50">
              <div className="text-[9px] font-bold uppercase text-slate-500">Spesifikasi Alatan</div>
              <div className="font-black text-slate-900">{alatan.ringkas}</div>
            </div>

            <div className="border border-slate-400 rounded-lg p-2 bg-slate-50">
              <div className="text-[9px] font-bold uppercase text-slate-500">Rekod Kejohanan</div>
              <div className="font-black text-slate-900 font-mono">
                {meta.rekod_nilai
                  ? `${meta.rekod_nilai}${jenis === 'balapan' ? 's' : 'm'}`
                  : '—'}
              </div>
              {meta.rekod_pemegang && (
                <div className="text-[9px] text-slate-600 truncate">{meta.rekod_pemegang}</div>
              )}
            </div>

            <div className="border border-slate-400 rounded-lg p-2 bg-slate-50">
              <div className="text-[9px] font-bold uppercase text-slate-500">
                Bacaan Angin (WA)
              </div>
              <div className="font-black text-slate-900 font-mono">
                {mod === 'kosong' && !angin.adaBacaan
                  ? '_______ m/s'
                  : angin.adaBacaan
                  ? angin.paparan
                  : kenaAngin
                  ? 'Tiada Bacaan'
                  : 'N/A'}
              </div>
              {kenaAngin && angin.adaBacaan && angin.dibantuAngin && (
                <div className="text-[9px] font-extrabold text-red-700">
                  &gt; +2.0 m/s (Tidak Sah RB)
                </div>
              )}
            </div>

            <div className="border border-slate-400 rounded-lg p-2 bg-slate-50">
              <div className="text-[9px] font-bold uppercase text-slate-500">
                Lokasi &amp; Tarikh Cetak
              </div>
              <div className="font-black text-slate-900 truncate">
                {meta.lokasi_sektor || 'Padang Utama Kejohanan'}
              </div>
              <div className="text-[9px] text-slate-600">{tarikhCetak}</div>
            </div>
          </div>

          {/* JADUAL UTAMA A4 */}
          {mod === 'kosong' ? (
            <table className="w-full border-collapse border border-slate-900 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-950 uppercase text-[10px]">
                  <th className="border border-slate-900 px-2 py-2 w-10 text-center">
                    {jenis === 'balapan' ? 'Lor' : 'Gil'}
                  </th>
                  <th className="border border-slate-900 px-2 py-2 w-16 text-center">Bib</th>
                  <th className="border border-slate-900 px-2 py-2 text-left">
                    Nama Penuh Atlet &amp; Sekolah/Kontinjen
                  </th>
                  {jenis === 'balapan' && (
                    <>
                      <th className="border border-slate-900 px-2 py-2 w-20 text-center">Call Room</th>
                      <th className="border border-slate-900 px-2 py-2 w-24 text-center">Masa Rasmi</th>
                      <th className="border border-slate-900 px-2 py-2 w-14 text-center">Ked.</th>
                      <th className="border border-slate-900 px-2 py-2 w-24 text-center">Nota / WA</th>
                    </>
                  )}
                  {jenis === 'padang_jarak' && (
                    <>
                      <th className="border border-slate-900 px-1.5 py-2 w-12 text-center">P1</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-12 text-center">P2</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-12 text-center">P3</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-12 text-center">P4</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-12 text-center">P5</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-12 text-center">P6</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-16 text-center">Terbaik</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-10 text-center">Ked</th>
                    </>
                  )}
                  {jenis === 'lompat_tinggi' && (
                    <>
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <th key={n} className="border border-slate-900 px-1 py-2 w-12 text-center">
                          ___m
                        </th>
                      ))}
                      <th className="border border-slate-900 px-1.5 py-2 w-16 text-center">Terbaik</th>
                      <th className="border border-slate-900 px-1.5 py-2 w-10 text-center">Ked</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {peserta.map((p) => {
                  const isDns = p.status_call_room === 'DNS' || p.status_wa === 'DNS';
                  return (
                    <tr key={p.id} className={isDns ? 'bg-slate-100 text-slate-500' : ''}>
                      <td className="border border-slate-900 px-2 py-2.5 text-center font-mono font-black">
                        {p.lorong_giliran}
                      </td>
                      <td className="border border-slate-900 px-2 py-2.5 text-center font-mono font-black">
                        {p.no_bib}
                      </td>
                      <td className="border border-slate-900 px-2 py-2.5">
                        <div className={`font-black leading-tight ${isDns ? 'line-through' : ''}`}>
                          {p.nama_atlet}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-600">{p.kontinjen}</div>
                      </td>

                      {jenis === 'balapan' && (
                        <>
                          <td className="border border-slate-900 px-2 py-2.5 text-center font-bold text-[10px]">
                            {p.status_call_room === 'HADIR'
                              ? 'HADIR'
                              : p.status_call_room === 'DNS'
                              ? 'DNS'
                              : 'BELUM'}
                          </td>
                          <td className="border border-slate-900 px-2 py-2.5 text-center font-mono font-bold">
                            {isDns ? 'DNS' : ''}
                          </td>
                          <td className="border border-slate-900 px-2 py-2.5 text-center" />
                          <td className="border border-slate-900 px-2 py-2.5 text-center" />
                        </>
                      )}

                      {jenis === 'padang_jarak' && (
                        <>
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <td key={n} className="border border-slate-900 px-1 py-2.5 text-center text-[10px]">
                              {isDns && n === 1 ? 'DNS' : ''}
                            </td>
                          ))}
                          <td className="border border-slate-900 px-1 py-2.5 text-center" />
                          <td className="border border-slate-900 px-1 py-2.5 text-center" />
                        </>
                      )}

                      {jenis === 'lompat_tinggi' && (
                        <>
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <td key={n} className="border border-slate-900 px-1 py-2.5 text-center text-[10px]">
                              {isDns && n === 1 ? 'DNS' : ''}
                            </td>
                          ))}
                          <td className="border border-slate-900 px-1 py-2.5 text-center" />
                          <td className="border border-slate-900 px-1 py-2.5 text-center" />
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            /* JADUAL KEPUTUSAN RASMI TERSUSUN (KEDUDUKAN 1 HINGGA AKHIR) */
            <table className="w-full border-collapse border border-slate-900 text-[11px]">
              <thead>
                <tr className="bg-slate-900 text-white uppercase text-[10px]">
                  <th className="border border-slate-900 px-2 py-2 w-12 text-center">Ked.</th>
                  <th className="border border-slate-900 px-2 py-2 w-12 text-center">
                    {jenis === 'balapan' ? 'Lor' : 'Gil'}
                  </th>
                  <th className="border border-slate-900 px-2 py-2 w-16 text-center">Bib</th>
                  <th className="border border-slate-900 px-2 py-2 text-left">Nama Penuh Atlet</th>
                  <th className="border border-slate-900 px-2 py-2 text-left">Sekolah / Kontinjen</th>
                  <th className="border border-slate-900 px-2 py-2 w-24 text-center">
                    {jenis === 'balapan' ? 'Masa Rasmi' : 'Jarak / Tinggi'}
                  </th>
                  <th className="border border-slate-900 px-2 py-2 w-36 text-center">
                    Pengesahan / Nota WA
                  </th>
                </tr>
              </thead>
              <tbody>
                {senaraiRanking.map(({ atlet, kedudukan }) => {
                  const rb =
                    atlet.status_wa === 'OK'
                      ? semakPecahRekod(
                          jenis,
                          atlet.catatan,
                          meta.rekod_nilai,
                          meta.bacaan_angin,
                          kenaAngin
                        )
                      : { melepasi: false, sahRekod: false, label: '' };

                  return (
                    <tr
                      key={atlet.id}
                      className={
                        kedudukan === 1
                          ? 'bg-amber-50'
                          : atlet.status_wa !== 'OK'
                          ? 'bg-slate-50 text-slate-500'
                          : ''
                      }
                    >
                      <td className="border border-slate-900 px-2 py-2 text-center font-mono font-black text-sm">
                        {kedudukan ?? '—'}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 text-center font-mono">
                        {atlet.lorong_giliran}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 text-center font-mono font-bold">
                        {atlet.no_bib}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 font-black text-slate-950">
                        {atlet.nama_atlet}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 font-semibold text-slate-700">
                        {atlet.kontinjen}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 text-center font-mono font-black">
                        {atlet.status_wa === 'OK'
                          ? atlet.catatan.trim()
                            ? `${atlet.catatan}${jenis === 'balapan' ? '' : ' m'}`
                            : '—'
                          : atlet.status_wa}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 text-center text-[10px] font-bold">
                        {atlet.status_wa === 'DQ' ? (
                          <span className="text-red-700">DQ ({atlet.kod_dq || 'WA'})</span>
                        ) : rb.melepasi ? (
                          <span className={rb.sahRekod ? 'text-red-700 font-black' : 'text-amber-700'}>
                            {rb.sahRekod ? 'REKOD BAHARU (RB)' : 'w (Angin > +2.0)'}
                          </span>
                        ) : atlet.status_wa === 'OK' && kedudukan && kedudukan <= 3 ? (
                          <span className="text-slate-900">
                            {kedudukan === 1 ? 'EMAS' : kedudukan === 2 ? 'PERAK' : 'GANGSA'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* Nota Peraturan WA TR 8 */}
          <div className="mt-3 text-[9.5px] text-slate-600 flex flex-wrap justify-between gap-2">
            <span>
              Petunjuk WA: <strong>DNS</strong> = Tidak Mula • <strong>DNF</strong> = Tidak Tamat •{' '}
              <strong>NM</strong> = Tiada Catatan Sah • <strong>DQ</strong> = Batal •{' '}
              <strong>RB</strong> = Rekod Baharu
            </span>
            <span className="font-bold text-slate-800">
              Tempoh Bantahan Rasmi: 30 Minit selepas pengumuman (WA TR 8)
            </span>
          </div>

          {/* Blok Tandatangan Audit 3 Pegawai Rasmi */}
          <div className="grid grid-cols-3 gap-6 mt-8 pt-2 text-center text-[10px]">
            <div>
              <div className="h-12 border-b border-slate-900" />
              <div className="font-black uppercase mt-1 text-slate-950">
                {meta.nama_ketua_hakim || 'Ketua Hakim Acara'}
              </div>
              <div className="text-slate-600">Ketua Hakim Balapan / Padang</div>
            </div>

            <div>
              <div className="h-12 border-b border-slate-900" />
              <div className="font-black uppercase mt-1 text-slate-950">
                Ketua Pencatat Masa / Juruukur
              </div>
              <div className="text-slate-600">Semakan Catatan &amp; Bacaan Angin</div>
            </div>

            <div>
              <div className="h-12 border-b border-slate-900" />
              <div className="font-black uppercase mt-1 text-slate-950">
                {meta.nama_refri || 'Refri Kejohanan'}
              </div>
              <div className="text-slate-600">Pengesahan Rasmi &amp; Masa Sah: _____:_____</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}