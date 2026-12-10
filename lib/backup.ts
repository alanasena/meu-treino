"use client";

import { Dados } from "./tipos";
import { listarMidias, pegarMidia, salvarMidia } from "./midia";
import { lerAjustes, salvarAjustes } from "./ajustes";

const paraTexto = (b: Blob) =>
  new Promise<string>((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = erro;
    r.readAsDataURL(b);
  });

// Tudo num arquivo só: treinos, histórico, medidas, prêmios e as fotos da galeria.
// A chave da IA NÃO vai junto (por segurança).
export async function gerarBackup(dados: Dados) {
  const midias: Record<string, string> = {};
  try {
    for (const k of await listarMidias()) {
      const b = await pegarMidia(String(k));
      if (b) midias[String(k)] = await paraTexto(b);
    }
  } catch {}
  const { chaveIA, ...ajustes } = lerAjustes();
  const conteudo = { app: "meu-treino", versao: 1, criadoEm: new Date().toISOString(), dados, ajustes, midias };
  return new Blob([JSON.stringify(conteudo)], { type: "application/json" });
}

export async function lerBackup(arquivo: File): Promise<Dados> {
  const j = JSON.parse(await arquivo.text());
  if (j?.app !== "meu-treino" || !j.dados?.treinos) throw new Error("Esse arquivo não é um backup do Meu Treino.");
  for (const [k, url] of Object.entries(j.midias ?? {})) {
    try {
      const b = await (await fetch(url as string)).blob();
      await salvarMidia(k, b);
    } catch {}
  }
  if (j.ajustes) salvarAjustes({ tema: j.ajustes.tema, voz: j.ajustes.voz });
  return j.dados as Dados;
}
