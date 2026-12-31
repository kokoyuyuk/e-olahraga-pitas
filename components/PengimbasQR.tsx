'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, QrCode, Keyboard } from 'lucide-react';

interface Props {
  onImbas: (kodQr: string) => void;
  sedangProses?: boolean;
  labelButang?: string;
}

function bunyiBeep(berjaya = true) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = berjaya ? 920 : 320;
    gain.gain.value = 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (berjaya ? 0.12 : 0.25));
  } catch {
    // Abaikan jika pelayar menyekat audio automatik
  }
}

export default function PengimbasQR({
  onImbas,
  sedangProses = false,
  labelButang = 'Sahkan Kod',
}: Props) {
  const [kameraAktif, setKameraAktif] = useState(false);
  const [ralatKamera, setRalatKamera] = useState('');
  const [inputManual, setInputManual] = useState('');

  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const lastScanRef = useRef<{ kod: string; masa: number }>({ kod: '', masa: 0 });
  const containerId = 'pembaca-qr-olahraga';

  const hentiKamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Kamera sudah berhenti
      }
      scannerRef.current = null;
    }
    setKameraAktif(false);
  };

  const mulaKamera = async () => {
    setRalatKamera('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode(containerId);
      scannerRef.current = scanner;
      setKameraAktif(true);

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const sekarang = Date.now();
          // Elak imbasan berganda kod yang sama dalam tempoh 2.5 saat
          if (
            decodedText === lastScanRef.current.kod &&
            sekarang - lastScanRef.current.masa < 2500
          ) {
            return;
          }
          lastScanRef.current = { kod: decodedText, masa: sekarang };
          bunyiBeep(true);
          onImbas(decodedText.trim());
        },
        () => {
          // Abaikan ralat frame kosong semasa mencari QR
        }
      );
    } catch (err) {
      setKameraAktif(false);
      const msg = err instanceof Error ? err.message : '';
      setRalatKamera(
        msg.includes('Permission') || msg.includes('NotAllowed')
          ? 'Akses kamera ditolak. Sila benarkan kamera pada pelayar atau guna input manual di bawah.'
          : 'Kamera tidak dikesan (pastikan dibuka di telefon HTTPS/localhost). Anda boleh guna input manual atau pengimbas QR USB di bawah.'
      );
    }
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleHantarManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputManual.trim() || sedangProses) return;
    bunyiBeep(true);
    onImbas(inputManual.trim());
    setInputManual('');
  };

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
          <QrCode className="w-4 h-4" /> Pengimbas Gelang QR Tyvek
        </div>
        {!kameraAktif ? (
          <button
            type="button"
            onClick={mulaKamera}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition"
          >
            <Camera className="w-4 h-4" /> Hidupkan Kamera
          </button>
        ) : (
          <button
            type="button"
            onClick={hentiKamera}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition"
          >
            <CameraOff className="w-4 h-4" /> Matikan Kamera
          </button>
        )}
      </div>

      {/* Kotak Paparan Kamera */}
      <div
        className={`rounded-xl overflow-hidden border-2 bg-slate-950 transition ${
          kameraAktif ? 'border-amber-400 min-h-[260px]' : 'border-dashed border-slate-800 py-6'
        }`}
      >
        <div id={containerId} className="w-full" />
        {!kameraAktif && (
          <div className="text-center text-xs text-slate-500 px-4">
            Tekan <strong className="text-slate-300">Hidupkan Kamera</strong> untuk imbas gelang QR
            di tangan atlet, atau taip kod QR / No. Bib di bawah.
          </div>
        )}
      </div>

      {ralatKamera && (
        <div className="rounded-lg bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs text-amber-200">
          {ralatKamera}
        </div>
      )}

      {/* Input Manual / Pengimbas QR USB */}
      <form onSubmit={handleHantarManual} className="flex gap-2">
        <div className="relative flex-1">
          <Keyboard className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={inputManual}
            onChange={(e) => setInputManual(e.target.value)}
            placeholder="Imbas guna scanner USB atau taip kod QR / No. Bib (cth: QR-DEMO-001)"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm font-mono text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={sedangProses || !inputManual.trim()}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs shrink-0 transition"
        >
          {labelButang}
        </button>
      </form>
    </div>
  );
}