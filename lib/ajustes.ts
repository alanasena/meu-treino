"use client";

import { useEffect, useState } from "react";

export type Tema = "claro" | "escuro" | "auto";
export type Ajustes = { tema: Tema; voz: boolean; chaveIA: string; modeloIA: string };

const CHAVE = "meu-treino-ajustes";
const PADRAO: Ajustes = { tema: "claro", voz: true, chaveIA: "", modeloIA: "" };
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
  aplicarTema(novo.tema);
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
export function aplicarTema(tema: Tema) {
  if (typeof document === "undefined") return;
  const escuro = tema === "escuro" || (tema === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.tema = escuro ? "escuro" : "claro";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", escuro ? "#0f0f0d" : "#f2f2ec"));
}
