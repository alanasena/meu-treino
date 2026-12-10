"use client";

import { useState } from "react";
import { Dados, DiaTreino, Grupo } from "@/lib/tipos";
import { novoId, dadosIniciais } from "@/lib/armazenamento";
import { IconeSeta, IconeVoltar, IconeLixo, IconeCima, IconeBaixo, IconeMais } from "./Icones";
import Gif from "./Gif";
import FolhaGif, { MudancaMidia } from "./FolhaGif";

type Props = { dados: Dados; atualizar: (fn: (d: Dados) => Dados) => void };

const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: "gluteo", nome: "Glúteo" },
  { id: "posterior", nome: "Posterior" },
  { id: "quadriceps", nome: "Quadríceps" },
  { id: "adutores", nome: "Adutores" },
  { id: "panturrilha", nome: "Panturrilha" },
  { id: "costas", nome: "Costas" },
  { id: "peito", nome: "Peito" },
  { id: "ombro", nome: "Ombro" },
  { id: "biceps", nome: "Bíceps" },
  { id: "triceps", nome: "Tríceps" },
  { id: "abdomen", nome: "Abdômen" },
];

function mover<T>(lista: T[], i: number, delta: number) {
  const j = i + delta;
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
}

export default function MeusTreinos({ dados, atualizar }: Props) {
  const [diaId, setDiaId] = useState<string | null>(null);
  const treino = dados.treinos.find((t) => t.id === diaId);

  if (treino) return <EditarDia treino={treino} atualizar={atualizar} voltar={() => setDiaId(null)} />;

  return (
    <section className="tela">
      <header className="cabecalho">
        <span className="sub">Tudo aqui é editável</span>
        <h1 className="titulo">Meus treinos</h1>
      </header>

      <div className="card lista">
        {dados.treinos.map((t) => (
          <button key={t.id} className="linha-lista" onClick={() => setDiaId(t.id)}>
            <div>
              <strong>{t.dia}</strong>
              <span className="sub">{t.foco} · {t.exercicios.length} exercícios</span>
            </div>
            <IconeSeta />
          </button>
        ))}
      </div>

      <button
        className="botao preto grande"
        onClick={() => {
          const id = novoId("d");
          atualizar((d) => {
            d.treinos.push({ id, dia: "Novo treino", foco: "", mobilidade: [], exercicios: [], cardio: { tipo: "Esteira", minutos: 20 } });
            return d;
          });
          setDiaId(id);
        }}
      >
        <IconeMais /> Criar treino
      </button>

      <button
        className="link apagado centro"
        onClick={() => {
          if (confirm("Voltar pra ficha original? Suas edições nos treinos vão sumir (o histórico continua).")) {
            atualizar((d) => ({ ...d, treinos: dadosIniciais().treinos }));
          }
        }}
      >
        Voltar pra ficha original
      </button>
      <p className="dica-pequena centro">
        GIFs: <a href="https://exercisedb.dev" target="_blank" rel="noopener">ExerciseDB</a>
      </p>
    </section>
  );
}

function EditarDia({ treino, atualizar, voltar }: { treino: DiaTreino; atualizar: Props["atualizar"]; voltar: () => void }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [folha, setFolha] = useState<{ tipo: "ex" | "mob"; id: string } | null>(null);

  const mexer = (fn: (t: DiaTreino) => void) =>
    atualizar((d) => {
      const t = d.treinos.find((x) => x.id === treino.id);
      if (t) fn(t);
      return d;
    });

  const folhaItem =
    folha?.tipo === "ex"
      ? treino.exercicios.find((e) => e.id === folha.id)
      : folha?.tipo === "mob"
        ? treino.mobilidade.find((m) => m.id === folha.id)
        : undefined;

  // troca de GIF, imagem da galeria ou instruções (fica salvo na ficha)
  const mudarMidia = (tipo: "ex" | "mob", id: string, m: MudancaMidia) =>
    atualizar((d) => {
      const t = d.treinos.find((x) => x.id === treino.id);
      const alvo = tipo === "ex" ? t?.exercicios.find((x) => x.id === id) : t?.mobilidade.find((x) => x.id === id);
      if (alvo) Object.assign(alvo, m);
      return d;
    });

  return (
    <section className="tela">
      <header className="barra-topo">
        <button className="icone-botao" onClick={voltar} aria-label="Voltar"><IconeVoltar size={20} /></button>
        <span>Editar treino</span>
        <span className="icone-botao vazio" />
      </header>

      <div className="card campos">
        <label>Nome<input value={treino.dia} onChange={(e) => mexer((t) => (t.dia = e.target.value))} /></label>
        <label>Foco<input value={treino.foco} onChange={(e) => mexer((t) => (t.foco = e.target.value))} /></label>
      </div>

      <h2 className="secao">Mobilidade</h2>
      <div className="card lista">
        {treino.mobilidade.map((m, i) => (
          <div key={m.id} className="linha-edicao">
            <Gif item={m} onClick={() => setFolha({ tipo: "mob", id: m.id })} />
            <div className="linha-edicao-campos">
              <input value={m.nome} onChange={(e) => mexer((t) => (t.mobilidade[i].nome = e.target.value))} />
              <input className="pequeno" value={m.reps} placeholder="reps" onChange={(e) => mexer((t) => (t.mobilidade[i].reps = e.target.value))} />
            </div>
            <button className="icone-botao claro" onClick={() => mexer((t) => t.mobilidade.splice(i, 1))} aria-label="Apagar"><IconeLixo size={16} /></button>
          </div>
        ))}
        <button
          className="linha-lista adicionar"
          onClick={() => mexer((t) => t.mobilidade.push({ id: novoId("m"), nome: "Nova mobilidade", reps: "10", busca: "", instrucoes: "" }))}
        >
          <IconeMais size={16} /> Adicionar mobilidade
        </button>
      </div>

      <h2 className="secao">Exercícios</h2>
      {treino.exercicios.map((ex, i) => {
        const abertoEx = aberto === ex.id;
        return (
          <div key={ex.id} className="card exercicio-edicao">
            <div className="ex-topo" onClick={() => setAberto(abertoEx ? null : ex.id)}>
              <Gif item={ex} onClick={() => setFolha({ tipo: "ex", id: ex.id })} />
              <div className="ex-nome">
                <strong>{i + 1}. {ex.nome}</strong>
                <span className="sub">{ex.series} × {ex.reps} · {ex.descanso}s</span>
              </div>
              <span className="seta-mini">{abertoEx ? "−" : "+"}</span>
            </div>
            {abertoEx && (
              <div className="campos">
                <label>Nome<input value={ex.nome} onChange={(e) => mexer((t) => (t.exercicios[i].nome = e.target.value))} /></label>
                <div className="tres">
                  <label>Séries<input inputMode="numeric" value={ex.series} onChange={(e) => mexer((t) => (t.exercicios[i].series = Number(e.target.value) || 1))} /></label>
                  <label>Reps<input value={ex.reps} onChange={(e) => mexer((t) => (t.exercicios[i].reps = e.target.value))} /></label>
                  <label>Descanso (s)<input inputMode="numeric" value={ex.descanso} onChange={(e) => mexer((t) => (t.exercicios[i].descanso = Number(e.target.value) || 0))} /></label>
                </div>
                <label>Observações<textarea rows={2} value={ex.obs} onChange={(e) => mexer((t) => (t.exercicios[i].obs = e.target.value))} /></label>
                <label>Regulagem do aparelho<input value={ex.regulagem} onChange={(e) => mexer((t) => (t.exercicios[i].regulagem = e.target.value))} /></label>
                <div>
                  <span className="rotulo">Músculos trabalhados</span>
                  <div className="chips">
                    {GRUPOS.map((g) => (
                      <button
                        key={g.id}
                        className={ex.grupos.includes(g.id) ? "on" : ""}
                        onClick={() =>
                          mexer((t) => {
                            const gs = t.exercicios[i].grupos;
                            t.exercicios[i].grupos = gs.includes(g.id) ? gs.filter((x) => x !== g.id) : [...gs, g.id];
                          })
                        }
                      >
                        {g.nome}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="linha-botoes">
                  <button className="icone-botao claro" onClick={() => mexer((t) => mover(t.exercicios, i, -1))} aria-label="Subir"><IconeCima size={16} /></button>
                  <button className="icone-botao claro" onClick={() => mexer((t) => mover(t.exercicios, i, 1))} aria-label="Descer"><IconeBaixo size={16} /></button>
                  <button className="botao secundario" onClick={() => setFolha({ tipo: "ex", id: ex.id })}>Trocar GIF</button>
                  <button className="icone-botao perigo" onClick={() => confirm(`Apagar ${ex.nome}?`) && mexer((t) => t.exercicios.splice(i, 1))} aria-label="Apagar"><IconeLixo size={16} /></button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button
        className="botao secundario grande"
        onClick={() => {
          const id = novoId("e");
          mexer((t) =>
            t.exercicios.push({ id, nome: "Novo exercício", series: 3, reps: "10–12", descanso: 60, grupos: [], obs: "", regulagem: "", busca: "", instrucoes: "" })
          );
          setAberto(id);
        }}
      >
        <IconeMais size={16} /> Adicionar exercício
      </button>

      <h2 className="secao">Cardio</h2>
      <div className="card campos">
        <div className="tres dois">
          <label>Tipo<input value={treino.cardio.tipo} onChange={(e) => mexer((t) => (t.cardio.tipo = e.target.value))} /></label>
          <label>Minutos<input inputMode="numeric" value={treino.cardio.minutos} onChange={(e) => mexer((t) => (t.cardio.minutos = Number(e.target.value) || 0))} /></label>
        </div>
      </div>

      <button
        className="link apagado centro"
        onClick={() => {
          if (confirm(`Apagar o treino ${treino.dia}?`)) {
            atualizar((d) => ({ ...d, treinos: d.treinos.filter((t) => t.id !== treino.id) }));
            voltar();
          }
        }}
      >
        Apagar esse treino
      </button>

      {folhaItem && (
        <FolhaGif
          nome={folhaItem.nome}
          item={folhaItem}
          fechar={() => setFolha(null)}
          mudar={(m) => mudarMidia(folha!.tipo, folha!.id, m)}
        />
      )}
    </section>
  );
}
