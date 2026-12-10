"use client";

import { useEffect, useState } from "react";

// GIFs dos exercícios: API grátis do ExerciseDB (V1).
// Pelos termos de uso do ExerciseDB, os dados e as mídias da API não podem ser
// armazenados. Por isso o app:
//  - guarda só o ID do exercício escolhido (pra não precisar buscar de novo);
//  - baixa a lista de nomes só quando precisa (achar ou trocar um GIF),
//    e mantém ela só na memória enquanto o app está aberto;
//  - mostra o GIF direto do servidor deles (precisa de internet).
const API = "https://oss.exercisedb.dev/api/v1/exercises";
const CHAVE_ANTIGA = "meu-treino-catalogo-v1";

export type ItemCatalogo = { id: string; nome: string; alvo: string };
export type EstadoCatalogo = "parado" | "carregando" | "pronto" | "indisponivel";

export const urlGif = (id: string) => `https://static.exercisedb.dev/media/${id}.gif`;

let itens: ItemCatalogo[] = [];
let estado: EstadoCatalogo = "parado";
let carregando: Promise<ItemCatalogo[]> | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

// apaga a lista que a versão anterior tinha guardado no celular
export function limparCatalogoAntigo() {
  try {
    localStorage.removeItem(CHAVE_ANTIGA);
  } catch {}
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function baixarTudo(): Promise<ItemCatalogo[]> {
  const lista: ItemCatalogo[] = [];
  let depois: string | null = null;
  for (let pagina = 0; pagina < 100; pagina++) {
    const url: string = `${API}?limit=25${depois ? `&after=${depois}` : ""}`;
    let resposta: any = null;
    for (let tentativa = 0; tentativa < 3 && !resposta; tentativa++) {
      try {
        const r = await fetch(url);
        if (r.ok) resposta = await r.json();
        else if (r.status === 429) await espera(4000 * (tentativa + 1)); // limite: espera mais
        else await espera(1500 * (tentativa + 1));
      } catch {
        await espera(1500 * (tentativa + 1));
      }
    }
    if (!resposta?.data) {
      if (!lista.length) throw new Error("API indisponível");
      break;
    }
    for (const e of resposta.data) {
      lista.push({ id: e.exerciseId, nome: String(e.name), alvo: (e.targetMuscles ?? []).join(", ") });
    }
    itens = lista.slice();
    avisar();
    if (!resposta.meta?.hasNextPage) break;
    depois = resposta.meta.nextCursor;
    await espera(300);
  }
  return lista;
}

// Baixa a lista uma vez por uso do app. Se a API falhar, não insiste de novo
// até o app ser aberto outra vez (pra não gastar o limite grátis).
export function carregarCatalogo(): Promise<ItemCatalogo[]> {
  if (estado === "pronto") return Promise.resolve(itens);
  if (estado === "indisponivel") return Promise.reject(new Error("API indisponível"));
  if (!carregando) {
    estado = "carregando";
    avisar();
    carregando = baixarTudo()
      .then((l) => {
        estado = "pronto";
        return l;
      })
      .catch((e) => {
        estado = itens.length ? "pronto" : "indisponivel";
        throw e;
      })
      .finally(() => {
        carregando = null;
        avisar();
      });
  }
  return carregando;
}

// Hook pra telas que precisam da lista (só a de trocar GIF)
export function useCatalogo(ativo = true) {
  const [, forcar] = useState(0);
  useEffect(() => {
    const f = () => forcar((n) => n + 1);
    ouvintes.add(f);
    if (ativo) carregarCatalogo().catch(() => {});
    return () => {
      ouvintes.delete(f);
    };
  }, [ativo]);
  return { itens, estado };
}

const palavras = (t: string) =>
  t
    .toLowerCase()
    .replace(/[()°,\-]/g, " ")
    .split(/\s+/)
    .filter((p) => p && !["with", "the", "on", "of", "a"].includes(p));

// Acha o exercício do catálogo mais parecido com o nome em inglês
export function melhorGif(lista: ItemCatalogo[], busca: string): ItemCatalogo | null {
  const alvo = palavras(busca);
  if (!alvo.length) return null;
  let melhor: ItemCatalogo | null = null;
  let nota = 0;
  for (const it of lista) {
    const p = palavras(it.nome);
    const iguais = alvo.filter((w) => p.includes(w)).length;
    if (!iguais) continue;
    const s = iguais / alvo.length - (p.length - iguais) * 0.04 + (it.nome.toLowerCase() === busca.toLowerCase() ? 1 : 0);
    if (s > nota) {
      nota = s;
      melhor = it;
    }
  }
  return nota >= 0.5 ? melhor : null;
}

export function buscar(lista: ItemCatalogo[], texto: string, limite = 30) {
  const alvo = palavras(texto);
  if (!alvo.length) return [];
  return lista
    .map((it) => {
      const p = palavras(it.nome);
      return { it, n: alvo.filter((w) => p.some((x) => x.startsWith(w))).length };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.it.nome.length - b.it.nome.length)
    .slice(0, limite)
    .map((x) => x.it);
}
