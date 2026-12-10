"use client";

import { useState } from "react";
import { Dados, Grupo, Medida } from "@/lib/tipos";
import { hojeISO, mesDe, novoId } from "@/lib/armazenamento";
import { NOME_GRUPO } from "@/lib/conquistas";
import {
  exerciciosComCarga,
  recordes,
  ultimasSemanas,
  seriesPorGrupo,
  limitesDoMes,
  numerosDoMes,
  nomeDoMes,
  dataCurta,
  mesesComTreino,
} from "@/lib/evolucao";
import { GraficoLinha, GraficoBarras } from "./Graficos";
import { equilibrio, exerciciosTravados, DICA_PLATO } from "@/lib/inteligente";
import Retrospectiva from "./Retrospectiva";
import { IconeTrofeu, IconeLixo, IconeMais, IconeSeta } from "./Icones";

type Props = { dados: Dados; atualizar: (fn: (d: Dados) => Dados) => void };

const kg = (v: number) => `${String(Math.round(v * 10) / 10).replace(".", ",")} kg`;
const milhar = (v: number) => v.toLocaleString("pt-BR");

export default function Evolucao({ dados, atualizar }: Props) {
  const mes = mesDe(hojeISO());
  const num = numerosDoMes(dados, mes);
  const [retro, setRetro] = useState<string | null>(null);
  const meses = mesesComTreino(dados).filter((m) => m !== mes).slice(0, 4);

  if (retro) return <Retrospectiva dados={dados} mes={retro} fechar={() => setRetro(null)} />;

  return (
    <section className="tela">
      <header className="cabecalho">
        <span className="sub">Seu progresso</span>
        <h1 className="titulo">Evolução</h1>
      </header>

      <button className="card wrapped-banner" onClick={() => setRetro(mes)}>
        <span className="wrapped-banner-texto">
          <small>Retrospectiva</small>
          <strong>Seu {nomeDoMes(mes)} em números</strong>
          <span>Toque pra ver</span>
        </span>
        <span className="wrapped-banner-num">{num.treinos}<small>treinos</small></span>
      </button>
      {meses.length > 0 && (
        <div className="chips meses-retro">
          {meses.map((m) => (
            <button key={m} onClick={() => setRetro(m)}>{nomeDoMes(m)} {m.slice(0, 4) !== mes.slice(0, 4) ? m.slice(0, 4) : ""}</button>
          ))}
        </div>
      )}

      <h2 className="secao">Este mês</h2>
      <div className="numeros">
        <div className="card"><strong>{num.treinos}</strong><span>treinos</span></div>
        <div className="card"><strong>{num.tempoMedio ? `${num.tempoMedio} min` : "–"}</strong><span>tempo médio</span></div>
        <div className="card"><strong>{milhar(num.volume)}</strong><span>kg levantados</span></div>
        <div className="card"><strong>{num.series}</strong><span>séries feitas</span></div>
      </div>

      <Carga dados={dados} />
      <Recordes dados={dados} />
      <Travados dados={dados} />
      <Equilibrio dados={dados} />
      <Semanas dados={dados} />
      <Musculos dados={dados} />
      <Medidas dados={dados} atualizar={atualizar} />
    </section>
  );
}

function Vazio({ texto }: { texto: string }) {
  return <p className="sub vazio-grafico">{texto}</p>;
}

// ---------- carga ----------
function Carga({ dados }: { dados: Dados }) {
  const lista = exerciciosComCarga(dados);
  const [exId, setExId] = useState(lista[0]?.ex.id ?? "");
  const atual = lista.find((x) => x.ex.id === exId) ?? lista[0];

  return (
    <>
      <h2 className="secao">Sua carga</h2>
      <div className="card">
        {!atual ? (
          <Vazio texto="Quando você marcar séries com o peso, a evolução de cada exercício aparece aqui." />
        ) : (
          <>
            <select className="seletor" value={atual.ex.id} onChange={(e) => setExId(e.target.value)}>
              {lista.map(({ ex }) => (
                <option key={ex.id} value={ex.id}>{ex.nome}</option>
              ))}
            </select>
            <ResumoCarga pontos={atual.pontos} />
            <GraficoLinha
              key={atual.ex.id}
              pontos={atual.pontos.slice(-12).map((p) => ({ rotulo: dataCurta(p.data), valor: p.kg, detalhe: `${kg(p.kg)} × ${p.reps || "?"}` }))}
            />
          </>
        )}
      </div>
    </>
  );
}

function ResumoCarga({ pontos }: { pontos: { kg: number }[] }) {
  const primeiro = pontos[0].kg;
  const ultimo = pontos[pontos.length - 1].kg;
  const dif = Math.round((ultimo - primeiro) * 10) / 10;
  return (
    <p className="carga-resumo">
      {pontos.length === 1
        ? "Primeiro registro. Na próxima vez já dá pra comparar."
        : dif > 0
        ? <>Subiu <strong>{kg(dif)}</strong> desde o começo</>
        : dif < 0
        ? <>Está {kg(-dif)} abaixo do começo. Tudo bem variar!</>
        : <>Mesma carga do começo. Que tal tentar subir um pouquinho?</>}
    </p>
  );
}

// ---------- recordes ----------
function Recordes({ dados }: { dados: Dados }) {
  const lista = recordes(dados);
  const [todos, setTodos] = useState(false);
  const semana = hojeISO(new Date(Date.now() - 7 * 86400000));
  if (!lista.length) return null;
  const mostrar = todos ? lista : lista.slice(0, 5);

  return (
    <>
      <h2 className="secao">Seus recordes</h2>
      <div className="card lista">
        {mostrar.map((r) => (
          <div key={r.exId} className="linha-lista recorde">
            <span className="recorde-icone"><IconeTrofeu size={16} /></span>
            <div>
              <strong>{r.nome}</strong>
              <span className="sub">
                {dataCurta(r.data)}
                {r.antes !== undefined && ` · antes ${kg(r.antes)}`}
              </span>
            </div>
            <span className="recorde-kg">
              {r.data >= semana && r.antes !== undefined && <em>novo</em>}
              {kg(r.kg)}
              <small>× {r.reps || "?"}</small>
            </span>
          </div>
        ))}
        {lista.length > 5 && (
          <button className="linha-lista adicionar" onClick={() => setTodos(!todos)}>
            {todos ? "Mostrar menos" : `Ver todos (${lista.length})`}
          </button>
        )}
      </div>
    </>
  );
}

// ---------- platô ----------
function Travados({ dados }: { dados: Dados }) {
  const lista = exerciciosTravados(dados);
  if (!lista.length) return null;
  return (
    <>
      <h2 className="secao">Exercícios travados</h2>
      <div className="card travados">
        <p className="sub">Sem subir carga nem reps nos últimos treinos:</p>
        <div className="chips">
          {lista.map(({ ex, treinos }) => (
            <span key={ex.id} className="chip-travado">{ex.nome} · {treinos} treinos</span>
          ))}
        </div>
        <p className="dica-travado"><b>Dica:</b> {DICA_PLATO}</p>
      </div>
    </>
  );
}

// ---------- equilíbrio ----------
function Equilibrio({ dados }: { dados: Dados }) {
  const eq = equilibrio(dados);
  if (!eq.temDados) return null;
  return (
    <>
      <h2 className="secao">Equilíbrio dos músculos</h2>
      <div className="card equilibrio">
        {eq.atras.length ? (
          <p className="equilibrio-alerta">
            <b>{eq.atras.map((g) => g.nome).join(", ")}</b> {eq.atras.length === 1 ? "está" : "estão"} ficando pra trás nas últimas 4 semanas.
          </p>
        ) : (
          <p className="equilibrio-ok"><b>Tudo equilibrado!</b> Você está treinando os músculos na proporção da sua ficha.</p>
        )}
        <div className="equilibrio-lista">
          {eq.grupos.map((g) => (
            <div key={g.grupo} className={`eq-linha ${eq.atras.includes(g) ? "atras" : ""}`}>
              <span>{g.nome}</span>
              <div><i style={{ width: `${Math.min(100, g.pct)}%` }} /></div>
              <strong>{g.pct}%</strong>
            </div>
          ))}
        </div>
        <p className="dica-pequena">Quanto você fez do que a sua ficha planeja (séries das últimas 4 semanas).</p>
      </div>
    </>
  );
}

// ---------- semanas ----------
function Semanas({ dados }: { dados: Dados }) {
  const [modo, setModo] = useState<"treinos" | "volume">("treinos");
  const semanas = ultimasSemanas(dados, 8);
  if (!dados.diasTreinados.length) return null;

  return (
    <>
      <h2 className="secao">Últimas 8 semanas</h2>
      <div className="card">
        <div className="segmento">
          <button className={modo === "treinos" ? "on" : ""} onClick={() => setModo("treinos")}>Treinos</button>
          <button className={modo === "volume" ? "on" : ""} onClick={() => setModo("volume")}>Kg levantados</button>
        </div>
        <GraficoBarras
          key={modo}
          barras={semanas.map((s) => ({
            rotulo: dataCurta(s.inicio),
            valor: modo === "treinos" ? s.treinos : s.volume,
            detalhe:
              modo === "treinos"
                ? `${s.treinos} ${s.treinos === 1 ? "treino" : "treinos"}`
                : `${milhar(s.volume)} kg`,
          }))}
        />
        <p className="dica-pequena">Cada barra é uma semana, começando na segunda.</p>
      </div>
    </>
  );
}

// ---------- músculos do mês ----------
function Musculos({ dados }: { dados: Dados }) {
  const mes = mesDe(hojeISO());
  const { inicio, fim } = limitesDoMes(mes);
  const series = seriesPorGrupo(dados, inicio, fim);
  const grupos = (Object.keys(NOME_GRUPO) as Grupo[]).sort((a, b) => (series[b] ?? 0) - (series[a] ?? 0));
  const max = Math.max(1, ...grupos.map((g) => series[g] ?? 0));
  if (!Object.keys(series).length) return null;

  return (
    <>
      <h2 className="secao">Séries por músculo em {nomeDoMes(mes)}</h2>
      <div className="card barras-grupos">
        {grupos.map((g) => {
          const v = Math.round(series[g] ?? 0);
          return (
            <div key={g} className={`barra-grupo ${v ? "" : "zerado"}`}>
              <span>{NOME_GRUPO[g]}</span>
              <div><i style={{ width: `${(v / max) * 100}%` }} /></div>
              <strong>{v}</strong>
            </div>
          );
        })}
        <p className="dica-pequena">O músculo principal do exercício conta 1 por série, os que ajudam contam meia.</p>
      </div>
    </>
  );
}

// ---------- peso e medidas ----------
const CAMPOS: { chave: keyof Omit<Medida, "id" | "data">; nome: string; unidade: string }[] = [
  { chave: "peso", nome: "Peso", unidade: "kg" },
  { chave: "cintura", nome: "Cintura", unidade: "cm" },
  { chave: "quadril", nome: "Quadril", unidade: "cm" },
  { chave: "coxa", nome: "Coxa", unidade: "cm" },
  { chave: "braco", nome: "Braço", unidade: "cm" },
];

function Medidas({ dados, atualizar }: Props) {
  const [abrir, setAbrir] = useState(false);
  const lista = [...dados.medidas].sort((a, b) => (a.data < b.data ? -1 : 1));
  const pesos = lista.filter((m) => m.peso);
  const fmt = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");

  return (
    <>
      <div className="secao-linha card-linha">
        <h2 className="secao">Peso e medidas</h2>
        <button className="botao pequeno preto" onClick={() => setAbrir(true)}><IconeMais size={14} /> Registrar</button>
      </div>
      <div className="card">
        {!lista.length ? (
          <Vazio texto="Registre seu peso e suas medidas uma vez por mês pra acompanhar a mudança. Todas são opcionais." />
        ) : (
          <>
            <div className="medidas-grade">
              {CAMPOS.map(({ chave, nome, unidade }) => {
                const comValor = lista.filter((m) => m[chave]);
                if (!comValor.length) return null;
                const ultimo = comValor[comValor.length - 1][chave]!;
                const dif = comValor.length > 1 ? ultimo - comValor[0][chave]! : 0;
                return (
                  <div key={chave} className="medida">
                    <span>{nome}</span>
                    <strong>{fmt(ultimo)} <small>{unidade}</small></strong>
                    {comValor.length > 1 && (
                      <em className={dif === 0 ? "" : dif > 0 ? "mais" : "menos"}>
                        {dif === 0 ? "igual" : `${dif > 0 ? "+" : "−"}${fmt(Math.abs(dif))}`} desde {dataCurta(comValor[0].data)}
                      </em>
                    )}
                  </div>
                );
              })}
            </div>
            {pesos.length > 1 && (
              <GraficoLinha pontos={pesos.slice(-12).map((m) => ({ rotulo: dataCurta(m.data), valor: m.peso!, detalhe: `${fmt(m.peso!)} kg` }))} />
            )}
            <details className="medidas-historico">
              <summary>Ver registros ({lista.length}) <IconeSeta size={14} /></summary>
              {[...lista].reverse().map((m) => (
                <div key={m.id} className="linha-lista">
                  <div>
                    <strong>{dataCurta(m.data)}/{m.data.slice(0, 4)}</strong>
                    <span className="sub">
                      {CAMPOS.filter((c) => m[c.chave]).map((c) => `${c.nome} ${fmt(m[c.chave]!)}`).join(" · ")}
                    </span>
                  </div>
                  <button
                    className="icone-botao claro"
                    aria-label="Apagar registro"
                    onClick={() => {
                      if (confirm("Apagar esse registro?")) atualizar((d) => ({ ...d, medidas: d.medidas.filter((x) => x.id !== m.id) }));
                    }}
                  >
                    <IconeLixo size={16} />
                  </button>
                </div>
              ))}
            </details>
          </>
        )}
      </div>
      {abrir && <NovaMedida atualizar={atualizar} fechar={() => setAbrir(false)} ultima={lista[lista.length - 1]} />}
    </>
  );
}

function NovaMedida({ atualizar, fechar, ultima }: { atualizar: Props["atualizar"]; fechar: () => void; ultima?: Medida }) {
  const [data, setData] = useState(hojeISO());
  const [valores, setValores] = useState<Record<string, string>>({});

  const salvar = () => {
    const m: Medida = { id: novoId("m"), data };
    let algum = false;
    for (const { chave } of CAMPOS) {
      const v = parseFloat((valores[chave] || "").replace(",", "."));
      if (v > 0) {
        m[chave] = v;
        algum = true;
      }
    }
    if (!algum) return fechar();
    atualizar((d) => ({ ...d, medidas: [...d.medidas, m] }));
    fechar();
  };

  return (
    <div className="fundo-folha" onClick={fechar}>
      <div className="folha" onClick={(e) => e.stopPropagation()}>
        <div className="folha-alca" />
        <div className="folha-topo">
          <strong>Registrar medidas</strong>
          <button className="link" onClick={fechar}>Fechar</button>
        </div>
        <div className="campos">
          <label>Data<input type="date" value={data} max={hojeISO()} onChange={(e) => setData(e.target.value || hojeISO())} /></label>
        </div>
        <div className="medidas-campos">
          {CAMPOS.map(({ chave, nome, unidade }) => (
            <label key={chave}>
              {nome} ({unidade})
              <input
                inputMode="decimal"
                value={valores[chave] ?? ""}
                placeholder={ultima?.[chave] ? String(ultima[chave]).replace(".", ",") : ""}
                onChange={(e) => setValores({ ...valores, [chave]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <p className="dica-pequena">Preenche só o que quiser. Meça sempre do mesmo jeito, de manhã e antes de comer.</p>
        <button className="botao limao grande" onClick={salvar}>Salvar</button>
      </div>
    </div>
  );
}
