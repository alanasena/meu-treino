"use client";

import { useEffect, useState } from "react";

const CHAVE = "meu-treino-abertos";

// Lembra se um cartão retrátil está aberto ou fechado (começa fechado)
export function useAberto(nome: string): [boolean, () => void] {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    try {
      const salvos = JSON.parse(localStorage.getItem(CHAVE) || "{}");
      setAberto(!!salvos[nome]);
    } catch {}
  }, [nome]);

  const alternar = () => {
    setAberto((a) => {
      const novo = !a;
      try {
        const salvos = JSON.parse(localStorage.getItem(CHAVE) || "{}");
        salvos[nome] = novo;
        localStorage.setItem(CHAVE, JSON.stringify(salvos));
      } catch {}
      return novo;
    });
  };

  return [aberto, alternar];
}
