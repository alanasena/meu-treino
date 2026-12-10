"use client";

import { useEffect, useState } from "react";
import { useContagem, formatar, liberarSom, apitar, manterTelaAcesa } from "@/lib/timer";
import { IconeCheck, IconeVoltar } from "./Icones";

type Props = {
  tipo: string;
  minutos: number;
  concluir: () => void;
  fechar: () => void;
};

const R = 104;
const VOLTA = 2 * Math.PI * R;
const CHAVE = "meu-treino-cardio";
type Estado = { fim: number | null; pausado: number | null };

// Tela inteira do cardio, com o cronômetro grandão
export default function Cardio({ tipo, minutos, concluir, fechar }: Props) {
  const total = minutos * 60;
  const [estado, setEstado] = useState<Estado>({ fim: null, pausado: null });

  // guarda o cronômetro, pra não perder se fechar a tela no meio
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE) || "null");
      if (s && s.dia === new Date().toDateString()) setEstado({ fim: s.fim, pausado: s.pausado });
    } catch {}
  }, []);
  const mudar = (e: Estado) => {
    setEstado(e);
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ ...e, dia: new Date().toDateString() }));
    } catch {}
  };

  const contando = useContagem(estado.fim, () => {
    apitar();
    manterTelaAcesa(false);
  });
  const restante = estado.pausado ?? (estado.fim ? contando : total);
  const rodando = estado.fim !== null || estado.pausado !== null;
  const acabou = estado.fim !== null && contando === 0;

  const comecar = () => {
    liberarSom();
    manterTelaAcesa(true);
    mudar({ fim: Date.now() + total * 1000, pausado: null });
  };
  const pausar = () => {
    manterTelaAcesa(false);
    mudar({ fim: null, pausado: contando });
  };
  const continuar = () => {
    liberarSom();
    manterTelaAcesa(true);
    mudar({ fim: Date.now() + (estado.pausado ?? 0) * 1000, pausado: null });
  };
  const terminar = () => {
    manterTelaAcesa(false);
    mudar({ fim: null, pausado: null });
    concluir();
  };

  return (
    <section className="tela-cheia escura">
      <header className="barra-topo">
        <button className="icone-botao escuro" onClick={fechar} aria-label="Voltar">
          <IconeVoltar size={20} />
        </button>
        <span>Cardio</span>
        <span className="icone-botao vazio" />
      </header>

      <div className="cardio-centro">
        <span className="etiqueta limao">{tipo}</span>
        <div className="anel-cardio">
          <svg viewBox="0 0 240 240">
            <circle cx="120" cy="120" r={R} className="anel-trilho" />
            <circle
              cx="120"
              cy="120"
              r={R}
              className="anel-progresso"
              strokeDasharray={VOLTA}
              strokeDashoffset={VOLTA * (1 - restante / Math.max(total, 1))}
            />
          </svg>
          <span className="anel-numero">
            {acabou ? "Pronto!" : formatar(restante)}
            <small>
              {acabou ? "cardio concluído" : !rodando ? `${minutos} minutos` : estado.pausado !== null ? "pausado" : "faltam"}
            </small>
          </span>
        </div>
      </div>

      <div className="cardio-botoes">
        {!rodando && (
          <button className="botao limao grande" onClick={comecar}>Começar cardio</button>
        )}
        {rodando && !acabou && (
          <>
            <button className="botao grafite grande" onClick={estado.pausado !== null ? continuar : pausar}>
              {estado.pausado !== null ? "Continuar" : "Pausar"}
            </button>
            <button className="botao limao grande" onClick={terminar}>
              Terminei <IconeCheck />
            </button>
          </>
        )}
        {acabou && (
          <button className="botao limao grande" onClick={terminar}>
            Marcar como feito <IconeCheck />
          </button>
        )}
      </div>
    </section>
  );
}
