"use client";

import CorpoFeminino from "./CorpoFeminino";
import { GRUPOS_DO_MAPA as MUSCULOS, nivel } from "@/lib/mapaMuscular";
import { corSegura } from "@/lib/cores";
import { Dados, Grupo } from "@/lib/tipos";
import { seriesDaSemana, NOME_GRUPO } from "@/lib/conquistas";
import { useAberto } from "@/lib/abertos";
import { useAjustes, estaEscuro } from "@/lib/ajustes";
import { IconeBaixo } from "./Icones";



export default function MapaCorpo({ dados }: { dados: Dados }) {
  const [aj] = useAjustes();
  const escuro = estaEscuro(aj.tema);
  const cor = corSegura(aj.cor);
  const series = seriesDaSemana(dados);

  const treinados = (Object.keys(MUSCULOS) as Grupo[]).filter((g) => (series[g] ?? 0) > 0);
  const faltando = (Object.keys(MUSCULOS) as Grupo[]).filter((g) => !series[g]);
  const [aberto, alternar] = useAberto("mapa");

  if (!aberto) {
    // fechadinho: os dois bonequinhos pequenos do lado do título
    return (
      <button className="card mapa mini novo" onClick={alternar}>
        <span className="mapa-mini-corpos">
          <CorpoFeminino series={series} cor={cor} escuro={escuro} lado="front" />
          <CorpoFeminino series={series} cor={cor} escuro={escuro} lado="back" />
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
    <div className="card mapa novo" role="button" onClick={alternar}>
      <div className="card-linha">
        <strong>Músculos da semana</strong>
        <span className="sub mapa-topo-dir">{treinados.length}/11 grupos <span className="seta-retratil aberta"><IconeBaixo size={16} /></span></span>
      </div>
      <div className="mapa-corpos">
        <figure>
          <CorpoFeminino series={series} cor={cor} escuro={escuro} lado="front" />
          <figcaption>Frente</figcaption>
        </figure>
        <figure>
          <CorpoFeminino series={series} cor={cor} escuro={escuro} lado="back" />
          <figcaption>Costas</figcaption>
        </figure>
      </div>
      <div className="mapa-legenda">
        {[0.38, 0.66, 0.95].map((o, i) => (
          <span key={o}><i style={{ background: cor, opacity: 0.35 + o * 0.65 }} />{["Pouco", "Bom", "Bem treinado"][i]}</span>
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
