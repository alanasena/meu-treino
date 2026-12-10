"use client";

import { useEffect, useState } from "react";
import { Dados } from "@/lib/tipos";
import { retrospectiva } from "@/lib/evolucao";
import { NOME_GRUPO } from "@/lib/conquistas";
import { useMidia } from "@/lib/midia";
import { IconeTrofeu, IconeCompartilhar } from "./Icones";
import { compartilharArquivo, imagemDoMes } from "@/lib/compartilhar";

const TEMPO = 6000; // cada tela fica 6 segundos

type Tela = { cor: "limao" | "preto" | "claro"; conteudo: React.ReactNode };

const fmt = (v: number) => v.toLocaleString("pt-BR");

export default function Retrospectiva({ dados, mes, fechar }: { dados: Dados; mes: string; fechar: () => void }) {
  const r = retrospectiva(dados, mes);
  const foto = useMidia(r.premio.foto);
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);

  const horas = Math.floor(r.minutos / 60);
  const resto = r.minutos % 60;
  const tempo = horas ? `${horas}h${resto ? ` ${resto}min` : ""}` : `${r.minutos} min`;
  const carros = r.volume / 1000;
  const comparacao =
    r.volume >= 1000
      ? `É como levantar ${carros >= 2 ? `${fmt(Math.floor(carros))} carros populares` : "um carro popular"} inteiro${carros >= 2 ? "s" : ""}.`
      : r.volume >= 70
      ? `É como levantar ${fmt(Math.floor(r.volume / 70))} geladeira${r.volume >= 140 ? "s" : ""}.`
      : "Todo começo conta.";

  const telas: Tela[] = r.treinos
    ? [
        {
          cor: "limao",
          conteudo: (
            <>
              <span className="w-pre">Meu Treino</span>
              <h2 className="w-gigante">Seu {r.nomeMes}</h2>
              <p className="w-texto">Bora ver tudo o que você fez esse mês?</p>
            </>
          ),
        },
        {
          cor: "preto",
          conteudo: (
            <>
              <span className="w-pre">Você treinou</span>
              <h2 className="w-numero">{r.treinos}</h2>
              <p className="w-grande">{r.treinos === 1 ? "vez" : "vezes"} em {r.nomeMes}</p>
              {r.minutos > 0 && <p className="w-texto">Foram {tempo} dedicados a você.</p>}
            </>
          ),
        },
        ...(r.volume > 0
          ? [
              {
                cor: "claro" as const,
                conteudo: (
                  <>
                    <span className="w-pre">No total você levantou</span>
                    <h2 className="w-numero">{fmt(r.volume)}</h2>
                    <p className="w-grande">quilos</p>
                    <p className="w-texto">{comparacao}</p>
                  </>
                ),
              },
            ]
          : []),
        {
          cor: "limao",
          conteudo: (
            <>
              {r.diaFavorito && (
                <div className="w-bloco">
                  <span className="w-pre">Seu dia favorito</span>
                  <h2 className="w-titulo">{r.diaFavorito[0].toUpperCase() + r.diaFavorito.slice(1)}</h2>
                  <p className="w-texto">Você treinou em {r.vezesDiaFavorito} {r.diaFavorito}s.</p>
                </div>
              )}
              {r.grupo && (
                <div className="w-bloco">
                  <span className="w-pre">Músculo mais treinado</span>
                  <h2 className="w-titulo">{NOME_GRUPO[r.grupo.grupo]}</h2>
                  <p className="w-texto">{r.grupo.series} séries no mês.</p>
                </div>
              )}
            </>
          ),
        },
        ...(r.exercicio
          ? [
              {
                cor: "preto" as const,
                conteudo: (
                  <>
                    <span className="w-pre">O exercício que você mais fez</span>
                    <h2 className="w-titulo">{r.exercicio.nome}</h2>
                    <p className="w-grande"><b>{r.exercicio.series}</b> séries</p>
                  </>
                ),
              },
            ]
          : []),
        {
          cor: "claro",
          conteudo: r.recordes.length ? (
            <>
              <span className="w-pre">Você bateu</span>
              <h2 className="w-numero">{r.recordes.length}</h2>
              <p className="w-grande">{r.recordes.length === 1 ? "recorde de carga" : "recordes de carga"}</p>
              <div className="w-lista">
                {r.recordes.slice(0, 3).map((x) => (
                  <div key={x.exId}>
                    <span>{x.nome}</span>
                    <strong>{fmt(x.antes ?? 0)} → {fmt(x.kg)} kg</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <span className="w-pre">Recordes</span>
              <h2 className="w-titulo">Mês de base</h2>
              <p className="w-texto">Nenhum recorde novo dessa vez. Com constância, eles começam a cair.</p>
            </>
          ),
        },
        {
          cor: "preto",
          conteudo: (
            <>
              <div className="w-bloco">
                <span className="w-pre">Maior sequência</span>
                <h2 className="w-numero menor">{r.sequencia}</h2>
                <p className="w-grande">{r.sequencia === 1 ? "dia de treino" : "dias seguidos"}</p>
              </div>
              {r.cardios > 0 && (
                <div className="w-bloco">
                  <span className="w-pre">Cardio</span>
                  <p className="w-grande">feito em <b>{r.cardios}</b> {r.cardios === 1 ? "treino" : "treinos"}</p>
                </div>
              )}
              {r.satisfacao && <p className="w-texto">Nota média dos seus treinos: {String(r.satisfacao).replace(".", ",")} de 5.</p>}
            </>
          ),
        },
        {
          cor: "limao",
          conteudo: (
            <>
              {foto && <img className="w-foto" src={foto} alt="" />}
              <span className="w-pre">Prêmio de {r.nomeMes}</span>
              <h2 className="w-titulo">{r.premio.nome || "Meta do mês"}</h2>
              <p className="w-grande"><b>{r.treinos}</b> de {r.premio.meta} treinos</p>
              <p className="w-texto">
                {r.bateuMeta
                  ? "Meta batida! Pode cobrar o seu prêmio. 🎉"
                  : `Faltaram ${r.premio.meta - r.treinos}. No próximo mês você chega lá.`}
              </p>
            </>
          ),
        },
        {
          cor: "preto",
          conteudo: (
            <>
              <span className="w-pre">Resumo de {r.nomeMes}</span>
              <h2 className="w-titulo">Alana no Meu Treino</h2>
              <div className="w-resumo">
                <div><strong>{r.treinos}</strong><span>treinos</span></div>
                <div><strong>{tempo}</strong><span>de treino</span></div>
                <div><strong>{fmt(r.volume)}</strong><span>kg</span></div>
                <div><strong>{r.recordes.length}</strong><span>recordes</span></div>
              </div>
              <p className="w-texto">Orgulho de você. Bora pro próximo mês!</p>
            </>
          ),
        },
      ]
    : [
        {
          cor: "claro",
          conteudo: (
            <>
              <span className="w-pre">{r.nomeMes}</span>
              <h2 className="w-titulo">Ainda não tem treino nesse mês</h2>
              <p className="w-texto">Assim que você treinar, sua retrospectiva começa a ser montada.</p>
            </>
          ),
        },
      ];

  const ultima = i === telas.length - 1;

  useEffect(() => {
    if (pausado || ultima) return;
    const t = setTimeout(() => setI((x) => x + 1), TEMPO);
    return () => clearTimeout(t);
  }, [i, pausado, ultima]);

  const tocar = (e: React.MouseEvent<HTMLDivElement>) => {
    const meio = e.currentTarget.getBoundingClientRect().width / 3;
    if (e.clientX - e.currentTarget.getBoundingClientRect().left < meio) setI((x) => Math.max(0, x - 1));
    else if (!ultima) setI((x) => x + 1);
  };

  const tela = telas[i];

  return (
    <div className={`wrapped w-${tela.cor}`}>
      <div className="w-progresso">
        {telas.map((_, k) => (
          <span key={k}>
            <i
              key={k === i ? `a${i}` : `p${k}`}
              className={k < i ? "cheio" : k === i ? (pausado ? "andando pausado" : "andando") : ""}
              style={k === i ? { animationDuration: `${TEMPO}ms` } : undefined}
            />
          </span>
        ))}
      </div>
      <div className="w-topo">
        <span><IconeTrofeu size={14} /> Retrospectiva</span>
        <button onClick={fechar} aria-label="Fechar">✕</button>
      </div>
      <div
        className="w-conteudo"
        onClick={tocar}
        onPointerDown={() => setPausado(true)}
        onPointerUp={() => setPausado(false)}
        onPointerLeave={() => setPausado(false)}
        key={i}
      >
        {tela.conteudo}
      </div>
      {ultima && (
        <div className="w-rodape">
          {r.treinos > 0 && (
            <button
              className="botao grande w-compartilhar"
              onClick={async () => {
                const img = await imagemDoMes({
                  mes: r.nomeMes,
                  treinos: r.treinos,
                  tempo,
                  kg: r.volume,
                  recordes: r.recordes.length,
                  diaFavorito: r.diaFavorito ? r.diaFavorito[0].toUpperCase() + r.diaFavorito.slice(1) : null,
                  musculo: r.grupo ? NOME_GRUPO[r.grupo.grupo] : null,
                });
                compartilharArquivo(img, `retrospectiva-${r.mes}.png`, "Minha retrospectiva");
              }}
            >
              <IconeCompartilhar size={18} /> Compartilhar
            </button>
          )}
          <button className="botao grande" onClick={fechar}>Fechar</button>
        </div>
      )}
      {!ultima && <p className="w-dica">Toque pra avançar</p>}
    </div>
  );
}
