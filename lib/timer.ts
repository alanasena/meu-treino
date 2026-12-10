"use client";

import { useEffect, useRef, useState } from "react";

// Contagem baseada no horário de término, então continua certa
// mesmo se a tela do celular apagar no meio do descanso.
export function useContagem(fim: number | null, aoTerminar?: () => void) {
  const [restante, setRestante] = useState(0);
  const avisou = useRef(false);

  useEffect(() => {
    avisou.current = false;
    if (!fim) {
      setRestante(0);
      return;
    }
    const tick = () => {
      const r = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      setRestante(r);
      if (r === 0 && !avisou.current) {
        avisou.current = true;
        aoTerminar?.();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fim]);

  return restante;
}

export const formatar = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

let ctx: AudioContext | null = null;

// Precisa ser chamado num clique (o iPhone só libera som depois de um toque)
export function liberarSom() {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch {}
}

export function apitar() {
  try {
    if (!ctx) return;
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.4, ctx!.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx!.currentTime + t + 0.2);
      o.connect(g).connect(ctx!.destination);
      o.start(ctx!.currentTime + t);
      o.stop(ctx!.currentTime + t + 0.2);
    });
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
}

// Mantém a tela acesa enquanto o descanso roda (quando o navegador deixa)
let trava: any = null;
export async function manterTelaAcesa(ligar: boolean) {
  try {
    if (ligar && !trava) trava = await (navigator as any).wakeLock?.request("screen");
    if (!ligar && trava) {
      await trava.release();
      trava = null;
    }
  } catch {}
}
