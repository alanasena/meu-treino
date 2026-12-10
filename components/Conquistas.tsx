"use client";

import { Dados } from "@/lib/tipos";
import { hojeISO, novoId } from "@/lib/armazenamento";
import {
  calcularMedalhas,
  desafioAtual,
  progressoDesafio,
  OPCOES_DESAFIO,
  metaDoDesafio,
  MARCOS_RESULTADO,
  semanasTreinando,
  somarDias,
} from "@/lib/conquistas";
import { IconeTrofeu, IconeCheck } from "./Icones";

type Props = { dados: Dados; atualizar: (fn: (d: Dados) => Dados) => void };

const dataCurta = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
};

export default function Conquistas({ dados, atualizar }: Props) {
  const medalhas = calcularMedalhas(dados);
  const ganhas = medalhas.filter((m) => m.ganha).length;
  const desafio = desafioAtual(dados);
  const prog = desafio ? progressoDesafio(dados, desafio) : null;
  const ativo = desafio && prog && !prog.concluido && !prog.falhou;
  const semanas = semanasTreinando(dados);

  const comecar = (dias: number) =>
    atualizar((d) => {
      d.desafios.push({ id: novoId("des"), dias, inicio: hojeISO(), meta: metaDoDesafio(dias) });
      return d;
    });

  const desistir = () => {
    if (!confirm("Desistir desse desafio? Você pode começar outro depois.")) return;
    atualizar((d) => {
      d.desafios.pop();
      return d;
    });
  };

  return (
    <section className="tela">
      <header className="cabecalho">
        <span className="sub">Sua motivação</span>
        <h1 className="titulo">Conquistas</h1>
      </header>

      {/* desafio */}
      {ativo && desafio && prog ? (
        <div className="card preto desafio">
          <div className="card-linha">
            <span className="etiqueta limao">Desafio de {desafio.dias} dias</span>
            <span className="link claro">{prog.faltamDias} dias restantes</span>
          </div>
          <span className="meta-numero">
            {prog.feitos}
            <small>/{desafio.meta} treinos</small>
          </span>
          <div className="barra-meta"><div style={{ width: `${Math.min(100, (prog.feitos / desafio.meta) * 100)}%` }} /></div>
          <span className="meta-texto">
            {prog.noRitmo
              ? "Você está no ritmo! Continua assim."
              : `Pra ficar no ritmo, o ideal era ter ${prog.esperado} treinos até hoje. Bora recuperar!`}
          </span>
          <span className="dica-pequena claro">
            Começou {dataCurta(desafio.inicio)} · termina {dataCurta(somarDias(desafio.inicio, desafio.dias - 1))}
          </span>
          <button className="link apagado" onClick={desistir}>Desistir do desafio</button>
        </div>
      ) : (
        <div className="card desafio-escolher">
          {desafio && prog?.concluido && (
            <div className="aviso-bom"><IconeCheck size={16} /> Você completou o desafio de {desafio.dias} dias!</div>
          )}
          {desafio && prog?.falhou && (
            <div className="aviso-neutro">O desafio de {desafio.dias} dias acabou com {prog.feitos}/{desafio.meta} treinos. Bora de novo?</div>
          )}
          <strong>Começar um desafio</strong>
          <span className="sub">A meta é treinar 4 vezes por semana até o fim do desafio.</span>
          <div className="opcoes-desafio">
            {OPCOES_DESAFIO.map((dias) => (
              <button key={dias} onClick={() => comecar(dias)}>
                <strong>{dias}</strong>
                <span>dias</span>
                <small>{metaDoDesafio(dias)} treinos</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* medalhas */}
      <div className="card-linha secao-linha">
        <h2 className="secao">Medalhas</h2>
        <span className="sub">{ganhas}/{medalhas.length}</span>
      </div>
      <div className="grade-medalhas">
        {medalhas.map((m) => (
          <div key={m.id} className={`medalha ${m.ganha ? "ganha" : ""}`}>
            <span className="medalha-icone"><IconeTrofeu size={22} /></span>
            <strong>{m.nome}</strong>
            <span>{m.descricao}</span>
            {m.progresso && <small>{m.progresso}</small>}
          </div>
        ))}
      </div>

      {/* resultado */}
      <h2 className="secao">Quando vou ver resultado?</h2>
      <div className="card linha-tempo">
        <span className="sub">
          {semanas === 0 ? "Você está começando agora." : `Você está na semana ${semanas + 1} de treino.`} Prazos médios pra quem treina de 3 a 5 vezes por semana.
        </span>
        {MARCOS_RESULTADO.map((m) => {
          const chegou = semanas >= m.semana;
          return (
            <div key={m.semana} className={`marco ${chegou ? "chegou" : ""}`}>
              <span className="marco-bola">{chegou ? <IconeCheck size={14} /> : m.semana}</span>
              <div>
                <strong>{m.titulo} <small>· semana {m.semana}</small></strong>
                <span>{m.texto}</span>
                {!chegou && <small className="marco-falta">faltam {m.semana - semanas} semanas</small>}
              </div>
            </div>
          );
        })}
        <p className="dica-pequena">Cada corpo tem seu tempo. Alimentação, sono e constância fazem toda a diferença.</p>
      </div>
    </section>
  );
}
