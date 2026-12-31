'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export interface KejohananLive {
  id: string;
  nama_kejohanan: string;
  kod_url: string;
  peringkat: string;
  penganjur: string;
  lokasi: string | null;
  tarikh_mula: string;
  tarikh_tamat: string | null;
  logo_url: string | null;
  status_pendaftaran: string;
}

export interface KontinjenLive {
  id: string;
  kod_kontinjen: string;
  nama: string;
  warna_hex: string;
  emas: number;
  perak: number;
  gangsa: number;
  mata_sukantara: number;
  mata_acara: number;
  mata_bonus: number;
  jumlah_mata: number;
}

export interface AcaraLive {
  id: string;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  peringkat_pusingan: string;
  masa_jadual: string | null;
  status: string;
  rekod_nilai: string | null;
  rekod_pemegang: string | null;
  rekod_tahun: number | null;
  unit: string;
}

export interface KeputusanLive {
  id: string;
  kedudukan: number | null;
  catatan_nilai: string | null;
  status_atlet: string;
  kod_dq: string | null;
  is_pecah_rekod: boolean;
  disahkan_pada: string | null;
  no_acara: string;
  nama_acara: string;
  kategori: string;
  unit: string;
  rekod_lama_nilai: string | null;
  rekod_lama_pemegang: string | null;
  rekod_lama_tahun: number | null;
  nama_atlet: string | null;
  no_bib: string | null;
  nama_kontinjen: string;
  warna_hex: string;
}

export interface PengumumanLive {
  id: string;
  tajuk: string;
  mesej: string;
  jenis: string;
  papar_di_ticker: boolean;
  papar_skrin_penuh: boolean;
  created_at: string;
}

export interface PenajaLive {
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
}

export interface LivePayload {
  kejohanan: KejohananLive;
  kontinjen: KontinjenLive[];
  acaraAktif: AcaraLive[];
  keputusanTerkini: KeputusanLive[];
  pengumuman: PengumumanLive[];
  penaja: PenajaLive[];
  dikemaskiniPada: string;
}

export function useLiveKejohanan(kod: string, intervalMs = 6000) {
  const [data, setData] = useState<LivePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [breakingAlert, setBreakingAlert] = useState<PengumumanLive | null>(null);

  const dilihatIdsRef = useRef<Set<string>>(new Set());
  const timerAlertRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tutupAlert = useCallback(() => {
    setBreakingAlert(null);
    if (timerAlertRef.current) {
      clearTimeout(timerAlertRef.current);
      timerAlertRef.current = null;
    }
  }, []);

  useEffect(() => {
    let dibatalkan = false;

    const tarikData = async () => {
      try {
        const res = await fetch(`/api/live/${encodeURIComponent(kod)}`, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json: LivePayload = await res.json();
        if (dibatalkan) return;

        setData(json);
        setError(null);
        setLoading(false);

        // Semak jika ada pengumuman Breaking Alert baharu (papar 15 saat)
        const alertBaharu = (json.pengumuman || []).find(
          (p) => p.papar_skrin_penuh && !dilihatIdsRef.current.has(p.id)
        );

        if (alertBaharu) {
          dilihatIdsRef.current.add(alertBaharu.id);
          setBreakingAlert(alertBaharu);
          if (timerAlertRef.current) clearTimeout(timerAlertRef.current);
          timerAlertRef.current = setTimeout(() => {
            setBreakingAlert(null);
          }, 15000);
        }
      } catch (err) {
        if (dibatalkan) return;
        setError(err instanceof Error ? err.message : 'Sambungan terputus');
        setLoading(false);
      }
    };

    tarikData();
    const interval = setInterval(tarikData, intervalMs);

    return () => {
      dibatalkan = true;
      clearInterval(interval);
      if (timerAlertRef.current) clearTimeout(timerAlertRef.current);
    };
  }, [kod, intervalMs]);

  return { data, loading, error, breakingAlert, tutupAlert };
}