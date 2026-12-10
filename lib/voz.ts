"use client";

import { lerAjustes } from "./ajustes";

// Fala em português (funciona no iPhone depois do primeiro toque na tela)
let liberada = false;

export function liberarVoz() {
  if (liberada || typeof speechSynthesis === "undefined") return;
  try {
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    speechSynthesis.speak(u);
    liberada = true;
  } catch {}
}

function vozBR() {
  const vozes = speechSynthesis.getVoices();
  return vozes.find((v) => v.lang === "pt-BR" && /luciana|francisca|google/i.test(v.name)) ?? vozes.find((v) => v.lang.replace("_", "-").startsWith("pt-BR")) ?? vozes.find((v) => v.lang.startsWith("pt"));
}

export function falar(texto: string, forcar = false) {
  if (typeof speechSynthesis === "undefined") return;
  if (!forcar && !lerAjustes().voz) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = "pt-BR";
    const v = vozBR();
    if (v) u.voice = v;
    u.rate = 1.05;
    speechSynthesis.speak(u);
  } catch {}
}

export const temVoz = () => typeof window !== "undefined" && "speechSynthesis" in window;
