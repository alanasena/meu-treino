"use client";

import { useEffect, useState } from "react";
import { Avaliacao, Dados, Exercicio, Registro } from "@/lib/tipos";
import { hojeISO, ultimaVez, treinoDoDia, premioDoMes } from "@/lib/armazenamento";
import { Medalha } from "@/lib/conquistas";
import { useMidia } from "@/lib/midia";
import { ORIENTACOES } from "@/lib/treinoPadrao";
import { useContagem, formatar, liberarSom, apitar, manterTelaAcesa } from "@/lib/timer";
import { IconeCheck, IconeVoltar, IconeCorrida, IconeRelogio, IconeMais, IconeMenos, IconeTrofeu, IconeTrocar, IconeCompartilhar } from "./Icones";
import Gif from "./Gif";
import FolhaGif, { MudancaMidia } from "./FolhaGif";
import Cardio from "./Cardio";
import Anilhas from "./Anilhas";
import { falar, liberarVoz } from "@/lib/voz";
import { compartilharArquivo, imagemDoTreino } from "@/lib/compartilhar";
import { nomeDoMes } from "@/lib/evolucao";
import { mapaExercicios } from "@/lib/evolucao";
import {
  sugerirCarga,
  treinosSemMelhorar,
  LIMITE_PLATO,
  DICA_PLATO,
  descansoRapido,
  cardioRapido,
  substitutos,
  duracaoEstimada,
  fimPrevisto,
} from "@/lib/inteligente";

type Props = {
  dados: Dados;
  atualizar: (fn: (d: Dados) => Dados) => void;
  sair: () => void;
  terminou: (r: Registro) => void;
};

type Descanso = { fim: number; total: number; texto: string; exId: string; serie: number; fala: string } | null;

function useRelogio() {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return agora;
}

const tempoLongo = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h${String(m).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`;
};

export default function Treinando({ dados, atualizar, sair, terminou }: Props) {
  const ativo = dados.ativo!;
  const treino = treinoDoDia(dados, ativo.diaId)!;
  const agora = useRelogio();

  const [descanso, setDescanso] = useState<Descanso>(null);
  const [fimDescanso, setFimDescanso] = useState(false); // aviso "bora!" por 3s
  const [verMob, setVerMob] = useState(false);
  const [verDicas, setVerDicas] = useState(false);
  const [folha, setFolha] = useState<{ tipo: "ex" | "mob"; id: string } | null>(null);
  const [cardioAberto, setCardioAberto] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [anilhas, setAnilhas] = useState<{ kg: number } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [verDicaPlato, setVerDicaPlato] = useState<string | null>(null);

  // exercícios de hoje, na ordem de hoje (pode ter troca por aparelho ocupado)
  const mapa = mapaExercicios(dados);
  const ids = ativo.ordem ?? treino.exercicios.map((e) => e.id);
  const exercicios = ids.map((id) => mapa.get(id)).filter((e): e is Exercicio => !!e);
  const rapido = ativo.modo === "rapido";
  const descansoDe = (ex: Exercicio) => (rapido ? descansoRapido(ex.descanso) : ex.descanso);
  const minutosCardio = rapido ? cardioRapido(treino.cardio.minutos) : treino.cardio.minutos;
  const previsto = duracaoEstimada(dados, treino, rapido).minutos;

  const restante = useContagem(descanso?.fim ?? null, () => {
    apitar();
    if (descanso) setTimeout(() => falar(descanso.fala), 800);
    manterTelaAcesa(false);
    setDescanso(null);
    setFimDescanso(true);
    setTimeout(() => setFimDescanso(false), 3500);
  });

  // avisa com voz quando faltam 10 segundos
  useEffect(() => {
    if (descanso && restante === 10 && descanso.total > 20) falar("Dez segundos");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restante]);

  // conta séries
  const todas = exercicios.flatMap((e) => ativo.series[e.id] ?? []);
  const feitas = todas.filter((s) => s.feita).length;

  const mexer = (fn: (r: Registro) => void) =>
    atualizar((d) => {
      if (d.ativo) fn(d.ativo);
      return d;
    });

  const mexerExercicio = (exId: string, fn: (e: Exercicio) => void) =>
    atualizar((d) => {
      const e = d.treinos.flatMap((t) => t.exercicios).find((x) => x.id === exId);
      if (e) fn(e);
      return d;
    });

  const marcarSerie = (ex: Exercicio, i: number) => {
    const serie = ativo.series[ex.id][i];
    const vaiMarcar = !serie.feita;
    mexer((r) => {
      const s = r.series[ex.id][i];
      s.feita = vaiMarcar;
      // se não digitou, usa o que estava sugerido
      if (vaiMarcar && !s.reps) s.reps = ex.reps.match(/\d+/)?.[0] ?? "";
    });
    if (!vaiMarcar) return;

    // descanso começa sozinho
    const lista = exercicios;
    const idx = lista.findIndex((x) => x.id === ex.id);
    const ultimaSerieDoEx = i === ativo.series[ex.id].length - 1;
    const proximo = ultimaSerieDoEx ? lista[idx + 1] : ex;
    if (!proximo) return; // acabou a musculação
    liberarSom();
    liberarVoz();
    manterTelaAcesa(true);
    setFimDescanso(false);
    setDescanso({
      exId: ex.id,
      serie: i,
      fim: Date.now() + descansoDe(ex) * 1000,
      total: descansoDe(ex),
      texto: ultimaSerieDoEx ? `Próximo: ${proximo.nome}` : `Próxima: série ${i + 2}`,
      fala: ultimaSerieDoEx ? `Bora! Agora é ${proximo.nome}.` : `Bora! Série ${i + 2} de ${ativo.series[ex.id].length}.`,
    });
  };

  const finalizar = (av?: Avaliacao) => {
    const fim = Date.now();
    const registro: Registro = { ...structuredClone(ativo), fim, avaliacao: av };
    atualizar((d) => {
      d.historico.push(registro);
      if (!d.diasTreinados.includes(registro.data)) d.diasTreinados.push(registro.data);
      d.ativo = undefined;
      return d;
    });
    manterTelaAcesa(false);
    setFinalizando(false);
    terminou(registro);
  };

  const descartar = () => {
    if (!confirm("Descartar esse treino? O que você anotou hoje vai sumir.")) return;
    atualizar((d) => ({ ...d, ativo: undefined }));
    manterTelaAcesa(false);
    sair();
  };

  if (cardioAberto)
    return (
      <Cardio
        tipo={treino.cardio.tipo}
        minutos={minutosCardio}
        fechar={() => setCardioAberto(false)}
        concluir={() => {
          mexer((r) => (r.cardioFeito = true));
          setCardioAberto(false);
        }}
      />
    );

  const folhaItem =
    folha?.tipo === "ex"
      ? exercicios.find((e) => e.id === folha.id)
      : folha?.tipo === "mob"
        ? treino.mobilidade.find((m) => m.id === folha.id)
        : undefined;

  // troca de GIF, imagem da galeria ou instruções (fica salvo na ficha)
  const mudarMidia = (tipo: "ex" | "mob", id: string, m: MudancaMidia) =>
    atualizar((d) => {
      const t = d.treinos.find((x) => x.id === ativo.diaId);
      const alvo =
        tipo === "ex" ? d.treinos.flatMap((x) => x.exercicios).find((x) => x.id === id) : t?.mobilidade.find((x) => x.id === id);
      if (alvo) Object.assign(alvo, m);
      return d;
    });

  return (
    <section className="tela treinando">
      <header className="barra-topo fixa">
        <button className="icone-botao" onClick={sair} aria-label="Voltar pro início">
          <IconeVoltar size={20} />
        </button>
        <div className="barra-titulo">
          <strong>{treino.dia}</strong>
          <span><IconeRelogio size={12} /> {tempoLongo(agora - ativo.inicio)}</span>
        </div>
        <button className="botao limao pequeno" onClick={() => setFinalizando(true)}>Finalizar</button>
      </header>

      <div className="progresso-treino">
        <div style={{ width: `${(feitas / Math.max(todas.length, 1)) * 100}%` }} />
      </div>
      <p className="legenda-progresso">
        {feitas} de {todas.length} séries · termina umas {fimPrevisto(Math.max(0, previsto - (agora - ativo.inicio) / 60000))}
      </p>
      {rapido && (
        <p className="aviso-rapido"><IconeRelogio size={14} /> Modo rápido: 2 séries por exercício, descanso menor e cardio pela metade.</p>
      )}

      {/* dicas da ficha */}
      <button className="card dicas" onClick={() => setVerDicas(!verDicas)}>
        <span className="card-linha">
          <strong>Antes de começar</strong>
          <span className="seta-mini">{verDicas ? "−" : "+"}</span>
        </span>
        {verDicas && (
          <span className="dicas-texto">
            <span>{ORIENTACOES.aquecimento}</span>
            <span>{ORIENTACOES.reserva}</span>
            <span>{ORIENTACOES.progressao}</span>
          </span>
        )}
      </button>

      {/* mobilidade */}
      {treino.mobilidade.length > 0 && (
        <div className={`card mobilidade ${ativo.mobilidadeFeita ? "feito" : ""}`}>
          <div className="card-linha" onClick={() => setVerMob(!verMob)}>
            <div>
              <strong>Mobilidade</strong>
              <span className="sub">{treino.mobilidade.length} movimentos · sem peso</span>
            </div>
            <button
              className={`check ${ativo.mobilidadeFeita ? "on" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                mexer((r) => (r.mobilidadeFeita = !r.mobilidadeFeita));
              }}
              aria-label="Marcar mobilidade como feita"
            >
              <IconeCheck />
            </button>
          </div>
          {(verMob || !ativo.mobilidadeFeita) && (
            <div className="lista-mob">
              {treino.mobilidade.map((m) => (
                <div key={m.id} className="item-mob">
                  <Gif item={m} onClick={() => setFolha({ tipo: "mob", id: m.id })} />
                  <span className="item-mob-nome">{m.nome}</span>
                  <span className="etiqueta">{m.reps}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* exercícios */}
      {exercicios.map((ex, n) => {
        const series = ativo.series[ex.id] ?? [];
        const antes = ultimaVez(dados, ex.id);
        const proxima = series.findIndex((s) => !s.feita);
        const completo = series.length > 0 && proxima === -1;
        const nenhumaFeita = series.every((s) => !s.feita);
        const sug = sugerirCarga(dados, ex);
        const travado = treinosSemMelhorar(dados, ex.id);
        const original = ativo.trocas?.[ex.id] ? mapa.get(ativo.trocas[ex.id]) : null;
        return (
          <div key={ex.id} className={`card exercicio ${completo ? "completo" : ""}`}>
            <div className="ex-topo">
              <Gif item={ex} onClick={() => setFolha({ tipo: "ex", id: ex.id })} />
              <div className="ex-nome">
                <strong>{n + 1}. {ex.nome}</strong>
                <span className="sub">
                  {series.length} × {ex.reps} · descanso {formatar(descansoDe(ex))}
                </span>
              </div>
              {completo && <span className="selo-ok"><IconeCheck size={14} /></span>}
            </div>

            {original && <p className="troca-hoje">Só hoje, no lugar de <b>{original.nome}</b></p>}
            {!completo && (
              <div className={`sugestao ${sug.tipo}`}>
                <span className="sugestao-icone">{sug.tipo === "subir" ? "↑" : sug.tipo === "baixar" ? "↓" : sug.tipo === "novo" ? "★" : "="}</span>
                <span>{sug.texto}</span>
              </div>
            )}
            {travado >= LIMITE_PLATO && (
              <button className="plato" onClick={() => setVerDicaPlato(verDicaPlato === ex.id ? null : ex.id)}>
                <b>Travado há {travado} treinos</b> · {verDicaPlato === ex.id ? DICA_PLATO : "toque pra ver a dica"}
              </button>
            )}

            <div className="tabela">
              <div className="tab-linha cabeca">
                <span>Série</span>
                <span>Antes</span>
                <span>Kg</span>
                <span>Reps</span>
                <span />
              </div>
              {series.map((s, i) => (
                <div
                  key={i}
                  className={`tab-linha ${s.feita ? "feita" : ""} ${i === proxima ? "atual" : ""}`}
                >
                  <span className="num-serie">{i + 1}</span>
                  <span className="antes">{antes?.[i] ? `${antes[i].kg || "–"}×${antes[i].reps}` : "–"}</span>
                  <input
                    inputMode="decimal"
                    value={s.kg}
                    placeholder={antes?.[i]?.kg || "kg"}
                    onChange={(e) => mexer((r) => (r.series[ex.id][i].kg = e.target.value))}
                  />
                  <input
                    inputMode="numeric"
                    value={s.reps}
                    placeholder={ex.reps.match(/\d+/)?.[0] ?? ""}
                    onChange={(e) => mexer((r) => (r.series[ex.id][i].reps = e.target.value))}
                  />
                  <button
                    className={`check ${s.feita ? "on" : ""}`}
                    onClick={() => marcarSerie(ex, i)}
                    aria-label={`Marcar série ${i + 1}`}
                  >
                    <IconeCheck />
                  </button>
                </div>
              ))}
            </div>

            <div className="linha-acoes">
              <button
                className="link"
                onClick={() =>
                  mexer((r) => {
                    const ult = r.series[ex.id][r.series[ex.id].length - 1];
                    r.series[ex.id].push({ kg: ult?.kg ?? "", reps: "", feita: false });
                  })
                }
              >
                <IconeMais size={14} /> Série
              </button>
              <button
                className="link"
                onClick={() => setAnilhas({ kg: parseFloat((series[proxima]?.kg || series[series.length - 1]?.kg || "0").replace(",", ".")) || sug.kg || 20 })}
              >
                Anilhas
              </button>
              {nenhumaFeita && (
                <button className="link" onClick={() => setOcupado(ex.id)}>Ocupado?</button>
              )}
              {series.length > 1 && !series[series.length - 1].feita && (
                <button className="link apagado" onClick={() => mexer((r) => r.series[ex.id].pop())}>
                  <IconeMenos size={14} /> Tirar série
                </button>
              )}
            </div>

            <label className="nota">
              <span>Observações</span>
              <textarea
                rows={1}
                value={ex.obs}
                placeholder="Ex: segurar 1s em cima, pegada mais aberta…"
                onChange={(e) => mexerExercicio(ex.id, (x) => (x.obs = e.target.value))}
              />
            </label>
            <label className="nota">
              <span>Regulagem do aparelho</span>
              <input
                value={ex.regulagem}
                placeholder="Ex: banco no 3º furo, encosto 2"
                onChange={(e) => mexerExercicio(ex.id, (x) => (x.regulagem = e.target.value))}
              />
            </label>
          </div>
        );
      })}

      {/* cardio */}
      {treino.cardio.minutos > 0 && (
        <button className={`card cardio ${ativo.cardioFeito ? "feito" : ""}`} onClick={() => setCardioAberto(true)}>
          <span className="card-linha">
            <span className="etiqueta limao">{ativo.cardioFeito ? "Cardio feito" : "Cardio"}</span>
            <span className="icone-limao">{ativo.cardioFeito ? <IconeCheck /> : <IconeCorrida />}</span>
          </span>
          <span className="cardio-min">
            {minutosCardio}
            <small> min</small>
          </span>
          <span className="cardio-tipo">{treino.cardio.tipo}</span>
          <span className="botao limao grande">{ativo.cardioFeito ? "Fazer de novo" : "Começar cardio"}</span>
        </button>
      )}

      <button className="botao preto grande" onClick={() => setFinalizando(true)}>Finalizar treino</button>
      <button className="link apagado centro" onClick={descartar}>Descartar treino</button>

      {/* barra de descanso: some sozinha quando acaba */}
      {(descanso || fimDescanso) && (
        <div className={`barra-descanso ${fimDescanso ? "acabou" : ""}`}>
          {descanso ? (
            <>
              <div className="descanso-progresso" style={{ width: `${(restante / descanso.total) * 100}%` }} />
              <div className="descanso-info">
                <span className="descanso-tempo">{formatar(restante)}</span>
                <span className="descanso-texto">Descanso · {descanso.texto}</span>
              </div>
              <div className="rir">
                <span>Quantas reps ainda dava?</span>
                <div>
                  {[0, 1, 2, 3].map((v) => {
                    const atual = ativo.series[descanso.exId]?.[descanso.serie]?.rir;
                    return (
                      <button
                        key={v}
                        className={atual === v ? "on" : ""}
                        onClick={() =>
                          mexer((r) => {
                            const s = r.series[descanso.exId]?.[descanso.serie];
                            if (s) s.rir = s.rir === v ? undefined : v;
                          })
                        }
                      >
                        {v === 3 ? "3+" : v}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="descanso-botoes">
                <button onClick={() => setDescanso((d) => d && { ...d, fim: Math.max(Date.now(), d.fim - 15000) })}>−15</button>
                <button onClick={() => setDescanso((d) => d && { ...d, fim: d.fim + 15000, total: d.total + 15 })}>+15</button>
                <button onClick={() => { setDescanso(null); manterTelaAcesa(false); }}>Pular</button>
              </div>
            </>
          ) : (
            <div className="descanso-info"><span className="descanso-tempo">Bora!</span><span className="descanso-texto">Pode fazer a próxima série</span></div>
          )}
        </div>
      )}

      {folhaItem && (
        <FolhaGif
          nome={folhaItem.nome}
          item={folhaItem}
          fechar={() => setFolha(null)}
          mudar={(m) => mudarMidia(folha!.tipo, folha!.id, m)}
        />
      )}

      {anilhas && <Anilhas kgInicial={anilhas.kg} fechar={() => setAnilhas(null)} />}

      {ocupado && mapa.get(ocupado) && (
        <FolhaOcupado
          ex={mapa.get(ocupado)!}
          opcoes={substitutos(dados, mapa.get(ocupado)!, ids)}
          fechar={() => setOcupado(null)}
          depois={() => {
            mexer((r) => {
              const ordem = (r.ordem ?? ids).filter((x) => x !== ocupado);
              r.ordem = [...ordem, ocupado];
            });
            setOcupado(null);
          }}
          trocar={(sub) => {
            mexer((r) => {
              const ordem = r.ordem ?? ids;
              r.ordem = ordem.map((x) => (x === ocupado ? sub.id : x));
              const antesSub = ultimaVez(dados, sub.id);
              const qtd = r.series[ocupado]?.length ?? sub.series;
              r.series[sub.id] = Array.from({ length: qtd }, (_, k) => ({
                kg: antesSub?.[k]?.kg ?? antesSub?.[antesSub.length - 1]?.kg ?? "",
                reps: "",
                feita: false,
              }));
              delete r.series[ocupado];
              r.trocas = { ...(r.trocas ?? {}) };
              const orig = r.trocas[ocupado] ?? ocupado; // se já era troca, guarda o original de verdade
              delete r.trocas[ocupado];
              if (orig !== sub.id) r.trocas[sub.id] = orig;
            });
            setOcupado(null);
          }}
        />
      )}

      {finalizando && <FolhaAvaliacao fechar={() => setFinalizando(false)} salvar={finalizar} />}
    </section>
  );
}

function FolhaOcupado({
  ex,
  opcoes,
  fechar,
  depois,
  trocar,
}: {
  ex: Exercicio;
  opcoes: Exercicio[];
  fechar: () => void;
  depois: () => void;
  trocar: (e: Exercicio) => void;
}) {
  return (
    <div className="fundo-folha" onClick={fechar}>
      <div className="folha" onClick={(e) => e.stopPropagation()}>
        <div className="folha-alca" />
        <div className="folha-topo">
          <strong>Aparelho ocupado</strong>
          <button className="link" onClick={fechar}>Fechar</button>
        </div>
        <p className="sub">{ex.nome}</p>
        <button className="botao preto grande" onClick={depois}>Fazer depois (vai pro final)</button>
        {opcoes.length > 0 ? (
          <>
            <span className="rotulo">Ou trocar só hoje por:</span>
            <div className="card lista borda">
              {opcoes.map((o) => (
                <button key={o.id} className="linha-lista" onClick={() => trocar(o)}>
                  <div>
                    <strong>{o.nome}</strong>
                    <span className="sub">{o.series} × {o.reps}</span>
                  </div>
                  <IconeTrocar size={18} />
                </button>
              ))}
            </div>
            <p className="dica-pequena">A sua ficha não muda. A troca vale só pra hoje.</p>
          </>
        ) : (
          <p className="dica-pequena">Não achei outro exercício do mesmo músculo nas suas fichas pra trocar.</p>
        )}
      </div>
    </div>
  );
}

const PERGUNTAS: { chave: keyof Avaliacao; texto: string; baixo: string; alto: string }[] = [
  { chave: "energia", texto: "Energia", baixo: "sem energia", alto: "cheia de energia" },
  { chave: "disposicao", texto: "Disposição", baixo: "arrastando", alto: "muito disposta" },
  { chave: "dificuldade", texto: "Dificuldade", baixo: "fácil", alto: "muito pesado" },
  { chave: "satisfacao", texto: "Satisfação", baixo: "não curti", alto: "amei" },
];

function FolhaAvaliacao({ fechar, salvar }: { fechar: () => void; salvar: (a?: Avaliacao) => void }) {
  const [av, setAv] = useState<Partial<Avaliacao>>({});
  return (
    <div className="fundo-folha" onClick={fechar}>
      <div className="folha" onClick={(e) => e.stopPropagation()}>
        <div className="folha-alca" />
        <strong className="folha-titulo">Como foi o treino?</strong>
        {PERGUNTAS.map((p) => (
          <div key={p.chave} className="pergunta">
            <span className="pergunta-titulo">{p.texto}</span>
            <div className="notas">
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} className={av[p.chave] === v ? "on" : ""} onClick={() => setAv({ ...av, [p.chave]: v })}>
                  {v}
                </button>
              ))}
            </div>
            <div className="notas-legenda"><span>{p.baixo}</span><span>{p.alto}</span></div>
          </div>
        ))}
        <button
          className="botao limao grande"
          onClick={() => salvar(Object.keys(av).length === 4 ? (av as Avaliacao) : undefined)}
        >
          Salvar e finalizar
        </button>
        <button className="link apagado centro" onClick={() => salvar(undefined)}>Pular avaliação</button>
      </div>
    </div>
  );
}

export function Resumo({ registro, dados, novas, sair }: { registro: Registro; dados: Dados; novas: Medalha[]; sair: () => void }) {
  const series = Object.values(registro.series).flat().filter((s) => s.feita);
  const volume = series.reduce((t, s) => t + (parseFloat(s.kg.replace(",", ".")) || 0) * (parseInt(s.reps) || 0), 0);
  const mes = registro.data.slice(0, 7);
  const premio = premioDoMes(dados, mes);
  const noMes = dados.diasTreinados.filter((d) => d.startsWith(mes)).length;
  const faltam = Math.max(0, premio.meta - noMes);
  const foto = useMidia(premio.foto);
  const [gerando, setGerando] = useState(false);
  const compartilhar = async () => {
    setGerando(true);
    try {
      const img = await imagemDoTreino({
        foco: treinoDoDia(dados, registro.diaId)?.foco ?? registro.nome,
        data: new Date(registro.inicio).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }),
        duracao: tempoLongo((registro.fim ?? Date.now()) - registro.inicio),
        series: series.length,
        kg: Math.round(volume),
        noMes,
        meta: premio.meta,
        mes: nomeDoMes(mes),
      });
      await compartilharArquivo(img, "treino.png", "Treino feito!");
    } finally {
      setGerando(false);
    }
  };
  return (
    <section className="tela-cheia escura resumo">
      <div className="resumo-centro">
        <span className="resumo-icone"><IconeCheck size={36} /></span>
        <h1>Treino feito!</h1>
        <p>{registro.nome}</p>
        <div className="resumo-numeros">
          <div><strong>{tempoLongo((registro.fim ?? Date.now()) - registro.inicio)}</strong><span>duração</span></div>
          <div><strong>{series.length}</strong><span>{series.length === 1 ? "série" : "séries"}</span></div>
          <div><strong>{Math.round(volume).toLocaleString("pt-BR")}</strong><span>kg levantados</span></div>
        </div>
        <div className="resumo-meta">
          <div className="resumo-premio">
            {foto && <img src={foto} alt="" />}
            <div>
              <strong>{noMes}/{premio.meta} treinos no mês</strong>
              <span>
                {faltam === 0
                  ? `Meta batida!${premio.nome ? ` ${premio.nome} é seu!` : ""}`
                  : `Faltam ${faltam}${premio.nome ? ` pra ganhar: ${premio.nome}` : ""}`}
              </span>
            </div>
          </div>
          <div className="barra-meta"><div style={{ width: `${Math.min(100, (noMes / premio.meta) * 100)}%` }} /></div>
        </div>
        {novas.length > 0 && (
          <div className="resumo-medalhas">
            <span className="etiqueta limao">{novas.length === 1 ? "Medalha nova!" : `${novas.length} medalhas novas!`}</span>
            {novas.slice(0, 3).map((m) => (
              <div key={m.id} className="resumo-medalha">
                <span className="medalha-icone"><IconeTrofeu size={18} /></span>
                <div><strong>{m.nome}</strong><span>{m.descricao}</span></div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="resumo-botoes">
        <button className="botao grafite grande" onClick={compartilhar} disabled={gerando}>
          <IconeCompartilhar size={18} /> {gerando ? "Preparando…" : "Compartilhar"}
        </button>
        <button className="botao limao grande" onClick={sair}>Voltar pro início</button>
      </div>
    </section>
  );
}
