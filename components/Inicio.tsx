"use client";

import { Dados } from "@/lib/tipos";
import { idDoDia, hojeISO } from "@/lib/armazenamento";
import { IconeSeta, IconeCheck, IconeTrofeu, IconeFlecha } from "./Icones";

const SEMANA = ["S", "T", "Q", "Q", "S"];

function diasDaSemana() {
  const hoje = new Date();
  const seg = new Date(hoje);
  seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7));
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(seg);
    d.setDate(seg.getDate() + i);
    return hojeISO(d);
  });
}

type Props = { dados: Dados; comecar: (diaId: string) => void; continuar: () => void };

export default function Inicio({ dados, comecar, continuar }: Props) {
  const hoje = hojeISO();
  const hojeId = idDoDia();
  const treinoHoje = dados.treinos.find((t) => t.id === hojeId);
  const feitos = new Set(dados.diasTreinados);
  const semana = diasDaSemana();
  const naSemana = semana.filter((d) => feitos.has(d)).length;
  const noMes = dados.diasTreinados.filter((d) => d.startsWith(hoje.slice(0, 7))).length;
  const faltam = Math.max(0, dados.metaMes - noMes);
  const jaTreinouHoje = feitos.has(hoje);

  const data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const ativo = dados.ativo;

  return (
    <section className="tela">
      <header className="cabecalho">
        <span className="sub">{data.charAt(0).toUpperCase() + data.slice(1)}</span>
        <h1 className="titulo">Oi, Alana</h1>
      </header>

      {ativo ? (
        <button className="card preto destaque" onClick={continuar}>
          <span className="etiqueta limao">Treino em andamento</span>
          <span className="destaque-nome">{ativo.nome}</span>
          <span className="botao limao grande">Continuar treino <IconeFlecha /></span>
        </button>
      ) : treinoHoje ? (
        <button className="card preto destaque" onClick={() => comecar(treinoHoje.id)}>
          <span className="etiqueta limao">{jaTreinouHoje ? "Hoje já foi! Quer repetir?" : "Treino de hoje"}</span>
          <span className="destaque-nome">{treinoHoje.foco}</span>
          <span className="destaque-info">
            {treinoHoje.dia} · {treinoHoje.exercicios.length} exercícios · cardio {treinoHoje.cardio.minutos} min
          </span>
          <span className="botao limao grande">Começar treino <IconeFlecha /></span>
        </button>
      ) : (
        <div className="card preto destaque">
          <span className="etiqueta limao">Hoje</span>
          <span className="destaque-nome">Dia de descanso</span>
          <span className="destaque-info">Recuperar também faz parte. Se quiser treinar, escolhe um treino aqui embaixo.</span>
        </div>
      )}

      <div className="card">
        <div className="card-linha">
          <strong>Esta semana</strong>
          <span className="sub">{naSemana}/5</span>
        </div>
        <div className="semana">
          {semana.map((iso, i) => (
            <span key={iso} className={`bola ${feitos.has(iso) ? "ok" : ""} ${iso === hoje ? "hoje" : ""}`}>
              {feitos.has(iso) ? <IconeCheck size={14} /> : SEMANA[i]}
            </span>
          ))}
        </div>
      </div>

      <div className="card meta-mini">
        <div className="card-linha">
          <strong><IconeTrofeu size={16} /> {noMes}/{dados.metaMes} treinos no mês</strong>
        </div>
        <div className="barra-meta clara"><div style={{ width: `${Math.min(100, (noMes / dados.metaMes) * 100)}%` }} /></div>
        <span className="sub">{faltam === 0 ? `Meta batida! ${dados.premioMes} liberado` : `Faltam ${faltam} pra ganhar: ${dados.premioMes}`}</span>
      </div>

      <h2 className="secao">Outro treino</h2>
      <div className="card lista">
        {dados.treinos.map((t) => (
          <button key={t.id} className="linha-lista" onClick={() => (ativo ? continuar() : comecar(t.id))}>
            <div>
              <strong>{t.dia}</strong>
              <span className="sub">{t.foco}</span>
            </div>
            <IconeSeta />
          </button>
        ))}
      </div>
    </section>
  );
}
