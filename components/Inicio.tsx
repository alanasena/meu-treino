"use client";

import { Dados } from "@/lib/tipos";
import { idDoDia, hojeISO } from "@/lib/armazenamento";
import { IconeSeta, IconeCheck, IconeFlecha } from "./Icones";
import PremioMes from "./PremioMes";
import MapaCorpo from "./MapaCorpo";
import { duracaoEstimada, fimPrevisto } from "@/lib/inteligente";
import { IconeRelogio, IconeEngrenagem, IconeBrilho } from "./Icones";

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

type Props = {
  dados: Dados;
  atualizar: (fn: (d: Dados) => Dados) => void;
  comecar: (diaId: string, rapido?: boolean) => void;
  continuar: () => void;
  abrir: (tela: "ajustes" | "assistente") => void;
};

export default function Inicio({ dados, atualizar, comecar, continuar, abrir }: Props) {
  const hoje = hojeISO();
  const hojeId = idDoDia();
  const treinoHoje = dados.treinos.find((t) => t.id === hojeId);
  const feitos = new Set(dados.diasTreinados);
  const semana = diasDaSemana();
  const naSemana = semana.filter((d) => feitos.has(d)).length;
  const jaTreinouHoje = feitos.has(hoje);

  const data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const ativo = dados.ativo;

  return (
    <section className="tela">
      <header className="cabecalho com-botoes">
        <div>
          <span className="sub">{data.charAt(0).toUpperCase() + data.slice(1)}</span>
          <h1 className="titulo">Oi, Alana</h1>
        </div>
        <div className="cabecalho-botoes">
          <button className="icone-botao ia" onClick={() => abrir("assistente")} aria-label="Assistente">
            <IconeBrilho size={20} />
          </button>
          <button className="icone-botao" onClick={() => abrir("ajustes")} aria-label="Ajustes">
            <IconeEngrenagem size={20} />
          </button>
        </div>
      </header>

      {ativo ? (
        <div className="card preto destaque">
          <span className="etiqueta limao">
            {ativo.data === hoje ? "Treino em andamento" : "Esse treino ficou aberto"}
          </span>
          <span className="destaque-nome">{ativo.nome}</span>
          <button className="botao limao grande" onClick={continuar}>Continuar treino <IconeFlecha /></button>
          <button
            className="botao grafite rapido"
            onClick={() => {
              if (confirm("Descartar esse treino aberto? O que foi anotado nele vai sumir.")) atualizar((d) => ({ ...d, ativo: undefined }));
            }}
          >
            Não tô treinando · descartar
          </button>
        </div>
      ) : treinoHoje ? (
        <div className="card preto destaque">
          <span className="etiqueta limao">{jaTreinouHoje ? "Hoje já foi! Quer repetir?" : "Treino de hoje"}</span>
          <span className="destaque-nome">{treinoHoje.foco}</span>
          <span className="destaque-info">
            {treinoHoje.dia} · {treinoHoje.exercicios.length} exercícios · cardio {treinoHoje.cardio.minutos} min
          </span>
          <span className="destaque-tempo">
            <IconeRelogio size={14} /> Uns {duracaoEstimada(dados, treinoHoje).minutos} min · se começar agora, termina {fimPrevisto(duracaoEstimada(dados, treinoHoje).minutos)}
          </span>
          <button className="botao limao grande" onClick={() => comecar(treinoHoje.id)}>Começar treino <IconeFlecha /></button>
          <button className="botao grafite rapido" onClick={() => comecar(treinoHoje.id, true)}>
            Tô com pouco tempo · uns {duracaoEstimada(dados, treinoHoje, true).minutos} min
          </button>
        </div>
      ) : (
        <div className="card preto destaque">
          <span className="etiqueta limao">Hoje</span>
          <span className="destaque-nome">Dia de descanso</span>
          <span className="destaque-info">Recuperar também faz parte. Se quiser treinar, escolhe um treino aqui embaixo.</span>
        </div>
      )}

      <PremioMes dados={dados} atualizar={atualizar} />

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

      <MapaCorpo dados={dados} />

      <h2 className="secao">Outro treino</h2>
      <div className="card lista">
        {dados.treinos.map((t) => (
          <button key={t.id} className="linha-lista" onClick={() => (ativo ? continuar() : comecar(t.id))}>
            <div>
              <strong>{t.dia}</strong>
              <span className="sub">{t.foco} · uns {duracaoEstimada(dados, t).minutos} min</span>
            </div>
            <IconeSeta />
          </button>
        ))}
      </div>
    </section>
  );
}
