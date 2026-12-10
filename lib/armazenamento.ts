"use client";

import { Dados, DiaTreino, Premio } from "./tipos";
import { treinoPadrao } from "./treinoPadrao";

const CHAVE = "meu-treino-dados-v3";

export function dadosIniciais(): Dados {
  return {
    treinos: structuredClone(treinoPadrao),
    historico: [],
    diasTreinados: [],
    metaMes: 18,
    premioMes: "Roupa de academia nova",
    premios: {},
    desafios: [],
    medalhasVistas: [],
    medidas: [],
  };
}

export function carregar(): Dados {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo) return { ...dadosIniciais(), ...(JSON.parse(salvo) as Dados) };
  } catch {}
  return dadosIniciais();
}

export function salvar(dados: Dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch {}
}

export function hojeISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dia}`;
}

const IDS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
export const idDoDia = (d = new Date()) => IDS[d.getDay()];

export const novoId = (prefixo: string) => `${prefixo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Última vez que um exercício foi feito (pra coluna "Antes")
export function ultimaVez(dados: Dados, exId: string) {
  for (let i = dados.historico.length - 1; i >= 0; i--) {
    const s = dados.historico[i].series[exId]?.filter((x) => x.feita);
    if (s?.length) return s;
  }
  return null;
}

export function treinoDoDia(dados: Dados, diaId: string): DiaTreino | undefined {
  return dados.treinos.find((t) => t.id === diaId);
}

export const mesDe = (iso: string) => iso.slice(0, 7);

// Prêmio do mês (se ainda não foi definido, usa a meta do mês anterior)
export function premioDoMes(dados: Dados, mes = mesDe(hojeISO())): Premio {
  const p = dados.premios[mes];
  if (p) return p;
  const anteriores = Object.keys(dados.premios).sort();
  const ultimo = anteriores.length ? dados.premios[anteriores[anteriores.length - 1]] : null;
  return { nome: "", meta: ultimo?.meta ?? dados.metaMes ?? 18 };
}
