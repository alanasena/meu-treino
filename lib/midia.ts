"use client";

import { useEffect, useState } from "react";

// Imagens e GIFs da galeria da Alana, guardados no próprio celular (IndexedDB).
// Continuam lá depois de fechar e abrir o app, e funcionam sem internet.
const BANCO = "meu-treino-midias";
const LOJA = "midias";

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, erro) => {
    const req = indexedDB.open(BANCO, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => erro(req.error);
  });
}

async function operar<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const req = fn(db.transaction(LOJA, modo).objectStore(LOJA));
    req.onsuccess = () => ok(req.result as T);
    req.onerror = () => erro(req.error);
  });
}

export const salvarMidia = (chave: string, arquivo: Blob) => operar("readwrite", (s) => s.put(arquivo, chave));
export const pegarMidia = (chave: string) => operar<Blob | undefined>("readonly", (s) => s.get(chave));
export const apagarMidia = (chave: string) => operar("readwrite", (s) => s.delete(chave));
export const listarMidias = () => operar<IDBValidKey[]>("readonly", (s) => s.getAllKeys());

// Pede pro navegador não apagar o que está guardado
export function pedirArmazenamentoPersistente() {
  try {
    navigator.storage?.persist?.();
  } catch {}
}

// Fotos grandes são diminuídas. GIFs ficam como estão, pra não perder a animação.
export async function prepararArquivo(arquivo: File): Promise<Blob> {
  if (arquivo.type === "image/gif" || arquivo.size < 600_000) return arquivo;
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = erro;
      i.src = url;
    });
    const escala = Math.min(1, 900 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b ?? arquivo), "image/jpeg", 0.8));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Hook: devolve a URL da mídia guardada
export function useMidia(chave?: string, versao = 0) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let atual: string | null = null;
    let vivo = true;
    if (!chave) {
      setUrl(null);
      return;
    }
    pegarMidia(chave)
      .then((b) => {
        if (!vivo) return;
        if (b) {
          atual = URL.createObjectURL(b);
          setUrl(atual);
        } else setUrl(null);
      })
      .catch(() => setUrl(null));
    return () => {
      vivo = false;
      if (atual) URL.revokeObjectURL(atual);
    };
  }, [chave, versao]);
  return url;
}
