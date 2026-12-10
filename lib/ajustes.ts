"use client";

import { useEffect, useState } from "react";
import { COR_PADRAO, tonsDa } from "./cores";

export type Tema = "claro" | "escuro" | "auto";
export type Ajustes = { tema: Tema; voz: boolean; chaveIA: string; modeloIA: string; cor: string };

const CHAVE = "meu-treino-ajustes";
const PADRAO: Ajustes = { tema: "claro", voz: true, chaveIA: "", modeloIA: "", cor: COR_PADRAO };
const ouvintes = new Set<(a: Ajustes) => void>();

export function lerAjustes(): Ajustes {
  if (typeof window === "undefined") return PADRAO;
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") };
  } catch {
    return PADRAO;
  }
}

export function salvarAjustes(mudanca: Partial<Ajustes>) {
  const novo = { ...lerAjustes(), ...mudanca };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(novo));
  } catch {}
  ouvintes.forEach((f) => f(novo));
  aplicarTema(novo.tema, novo.cor);
  return novo;
}

export function useAjustes(): [Ajustes, (m: Partial<Ajustes>) => void] {
  const [a, setA] = useState<Ajustes>(PADRAO);
  useEffect(() => {
    setA(lerAjustes());
    ouvintes.add(setA);
    return () => {
      ouvintes.delete(setA);
    };
  }, []);
  return [a, salvarAjustes];
}

// Liga o tema escuro/claro e acerta a cor da barra do iPhone
export const estaEscuro = (tema: Tema) =>
  tema === "escuro" || (tema === "auto" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);

export function aplicarTema(tema: Tema, cor = lerAjustes().cor) {
  if (typeof document === "undefined") return;
  const escuro = estaEscuro(tema);
  document.documentElement.dataset.tema = escuro ? "escuro" : "claro";
  const t = tonsDa(cor, escuro);
  const st = document.documentElement.style;
  st.setProperty("--limao", t.base);
  st.setProperty("--limao-claro", t.claro);
  st.setProperty("--limao-forte", t.forte);
  st.setProperty("--limao-suave", t.mapa[0]);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", escuro ? "#0f0f0d" : "#f2f2ec"));
}
