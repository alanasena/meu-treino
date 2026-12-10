"use client";

import Model, { IExerciseData, Muscle } from "react-body-highlighter";
import { Dados, Grupo } from "@/lib/tipos";
import { seriesDaSemana, NOME_GRUPO } from "@/lib/conquistas";
import { useAberto } from "@/lib/abertos";
import { useAjustes, estaEscuro } from "@/lib/ajustes";
import { tonsDa } from "@/lib/cores";
import { IconeBaixo } from "./Icones";

// Cada grupo do app vira os músculos do desenho
const MUSCULOS: Record<Grupo, Muscle[]> = {
  gluteo: ["gluteal", "abductors"],
  posterior: ["hamstring"],
  quadriceps: ["quadriceps"],
  adutores: ["adductor"],
  panturrilha: ["calves", "left-soleus", "right-soleus"],
  costas: ["upper-back", "trapezius", "lower-back"],
  peito: ["chest"],
  ombro: ["front-deltoids", "back-deltoids"],
  biceps: ["biceps", "forearm"],
  triceps: ["triceps"],
  abdomen: ["abs", "obliques"],
};

// níveis de cor: pouco, médio, bem treinado
const nivel = (series: number) => (series >= 10 ? 3 : series >= 5 ? 2 : series > 0 ? 1 : 0);

export default function MapaCorpo({ dados }: { dados: Dados }) {
  const [aj] = useAjustes();
  const CORES = tonsDa(aj.cor, estaEscuro(aj.tema)).mapa;
  const series = seriesDaSemana(dados);
  const data: IExerciseData[] = (Object.keys(MUSCULOS) as Grupo[])
    .filter((g) => nivel(series[g] ?? 0) > 0)
    .map((g) => ({ name: NOME_GRUPO[g], muscles: MUSCULOS[g], frequency: nivel(series[g] ?? 0) }));

  const treinados = (Object.keys(MUSCULOS) as Grupo[]).filter((g) => (series[g] ?? 0) > 0);
  const faltando = (Object.keys(MUSCULOS) as Grupo[]).filter((g) => !series[g]);
  const [aberto, alternar] = useAberto("mapa");

  if (!aberto) {
    // fechadinho: os dois bonequinhos pequenos do lado do título
    return (
      <button className="card mapa mini" onClick={alternar}>
        <span className="mapa-mini-corpos">
          <Model data={data} type="anterior" bodyColor="#e6e6de" highlightedColors={CORES} style={{ width: "100%" }} />
          <Model data={data} type="posterior" bodyColor="#e6e6de" highlightedColors={CORES} style={{ width: "100%" }} />
        </span>
        <span className="mapa-mini-texto">
          <strong>Músculos da semana</strong>
          <span className="sub">{treinados.length} de 11 grupos treinados</span>
          <span className="dica-pequena">Toque pra ver maior</span>
        </span>
        <span className="seta-retratil"><IconeBaixo size={16} /></span>
      </button>
    );
  }

  return (
    <div className="card mapa" role="button" onClick={alternar}>
      <div className="card-linha">
        <strong>Músculos da semana</strong>
        <span className="sub mapa-topo-dir">{treinados.length}/11 grupos <span className="seta-retratil aberta"><IconeBaixo size={16} /></span></span>
      </div>
      <div className="mapa-corpos">
        <figure>
          <Model data={data} type="anterior" bodyColor="#e6e6de" highlightedColors={CORES} style={{ width: "100%" }} />
          <figcaption>Frente</figcaption>
        </figure>
        <figure>
          <Model data={data} type="posterior" bodyColor="#e6e6de" highlightedColors={CORES} style={{ width: "100%" }} />
          <figcaption>Costas</figcaption>
        </figure>
      </div>
      <div className="mapa-legenda">
        {CORES.map((c, i) => (
          <span key={c}><i style={{ background: c }} />{["Pouco", "Bom", "Bem treinado"][i]}</span>
        ))}
      </div>
      {treinados.length > 0 ? (
        <div className="chips mapa-chips">
          {treinados.map((g) => (
            <span key={g} className={`chip-grupo n${nivel(series[g]!)}`}>
              {NOME_GRUPO[g]} · {Math.round(series[g]!)} séries
            </span>
          ))}
        </div>
      ) : (
        <p className="sub">Ainda nada essa semana. Cada série que você fizer vai pintando o corpo.</p>
      )}
      {treinados.length > 0 && faltando.length > 0 && (
        <p className="dica-pequena">Falta treinar: {faltando.map((g) => NOME_GRUPO[g]).join(", ")}</p>
      )}
    </div>
  );
}
