"use client";

import { useState } from "react";
import { useCatalogo, buscar, urlGif } from "@/lib/catalogo";
import { salvarMidia, apagarMidia, prepararArquivo, pedirArmazenamentoPersistente } from "@/lib/midia";
import { novoId } from "@/lib/armazenamento";
import Gif, { ItemMidia } from "./Gif";
import Demonstracao from "./Demonstracao";
import { demoPeloId } from "@/lib/demonstracoes";
import { IconeImagem, IconeLixo } from "./Icones";

export type MudancaMidia = Partial<Pick<ItemMidia, "gif" | "midia" | "instrucoes">> & { semGif?: boolean };

type Props = {
  nome: string;
  item: ItemMidia;
  fechar: () => void;
  mudar: (m: MudancaMidia) => void;
};

// Folha que sobe de baixo: mídia grande, instruções e opções pra trocar
export default function FolhaGif({ nome, item, fechar, mudar }: Props) {
  const [modo, setModo] = useState<"ver" | "trocar" | "instrucoes">("ver");
  const [texto, setTexto] = useState(item.busca || nome);
  const [instr, setInstr] = useState(item.instrucoes);
  const [versao, setVersao] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [verComoFaz, setVerComoFaz] = useState(false);
  const { itens, estado } = useCatalogo(modo === "trocar");
  const resultados = modo === "trocar" ? buscar(itens, texto) : [];

  const daGaleria = async (arquivo?: File) => {
    if (!arquivo) return;
    setSalvando(true);
    try {
      const chave = novoId("midia");
      await salvarMidia(chave, await prepararArquivo(arquivo));
      if (item.midia) await apagarMidia(item.midia).catch(() => {});
      pedirArmazenamentoPersistente();
      mudar({ midia: chave });
      setVersao((v) => v + 1);
    } catch {
      alert("Não consegui salvar essa imagem. Tenta outra?");
    } finally {
      setSalvando(false);
    }
  };

  const tirarDaGaleria = async () => {
    if (!item.midia) return;
    await apagarMidia(item.midia).catch(() => {});
    mudar({ midia: undefined });
  };

  const online = typeof navigator === "undefined" || navigator.onLine;
  const demo = demoPeloId(item.demo);
  const temImagem = !!item.midia || !!demo || (!!item.gif && online) || !!item.fotos;
  const status = item.midia
    ? "Imagem da sua galeria · offline"
    : demo
      ? "Ilustração do movimento · funciona sem internet"
    : item.gif && online
      ? "GIF animado · precisa de internet"
      : item.fotos
        ? "Fotos do movimento · offline"
        : "Sem imagem · instruções em texto";

  return (
    <div className="fundo-folha" onClick={fechar}>
      <div className="folha" onClick={(e) => e.stopPropagation()}>
        <div className="folha-alca" />
        <div className="folha-topo">
          <strong>{nome}</strong>
          <button className="link" onClick={fechar}>Fechar</button>
        </div>

        {modo === "ver" && (
          <>
            {(!demo || item.midia) && <Gif item={item} tamanho="grande" versao={versao} />}
            {demo && <Demonstracao demo={demo} />}
            <span className="status-midia">{status}</span>
            {temImagem && item.instrucoes && (
              <button className="instrucoes-texto" onClick={() => setVerComoFaz(!verComoFaz)}>
                <span className="card-linha"><strong>Como fazer</strong><span className="seta-mini">{verComoFaz ? "−" : "+"}</span></span>
                {verComoFaz && <p>{item.instrucoes}</p>}
              </button>
            )}
            <div className="grade-acoes">
              {!demo && (
                <button className="botao secundario" onClick={() => setModo("trocar")}>
                  {item.gif ? "GIF errado? Trocar" : "Procurar GIF"}
                </button>
              )}
              <label className="botao secundario">
                <IconeImagem /> {salvando ? "Salvando…" : item.midia ? "Trocar da galeria" : "Usar da galeria"}
                <input type="file" accept="image/*" hidden onChange={(e) => daGaleria(e.target.files?.[0])} />
              </label>
              <button className="botao secundario" onClick={() => setModo("instrucoes")}>Editar instruções</button>
              {item.midia && (
                <button className="botao secundario perigo" onClick={tirarDaGaleria}>
                  <IconeLixo size={16} /> Tirar imagem da galeria
                </button>
              )}
            </div>
          </>
        )}

        {modo === "trocar" && (
          <>
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Busque em inglês: leg press, squat…"
              autoFocus
            />
            <p className="dica-pequena">
              {estado === "indisponivel"
                ? "A API de GIFs não respondeu agora. Tenta mais tarde ou usa uma imagem da galeria."
                : estado === "carregando"
                  ? `Carregando lista de exercícios… (${itens.length})`
                  : `${itens.length} exercícios. Os nomes estão em inglês.`}
            </p>
            <div className="grade-gifs">
              {resultados.map((r) => (
                <button
                  key={r.id}
                  className={`opcao-gif ${r.id === item.gif ? "on" : ""}`}
                  onClick={() => {
                    mudar({ gif: r.id, semGif: false });
                    setModo("ver");
                  }}
                >
                  <img src={urlGif(r.id)} alt="" loading="lazy" />
                  <span>{r.nome}</span>
                </button>
              ))}
            </div>
            <div className="linha-botoes">
              {item.gif && (
                <button className="botao secundario" onClick={() => { mudar({ gif: undefined, semGif: true }); setModo("ver"); }}>
                  Ficar sem GIF
                </button>
              )}
              <button className="botao secundario" onClick={() => setModo("ver")}>Cancelar</button>
            </div>
          </>
        )}

        {modo === "instrucoes" && (
          <>
            <textarea rows={6} value={instr} onChange={(e) => setInstr(e.target.value)} placeholder="Como fazer esse exercício…" autoFocus />
            <div className="linha-botoes">
              <button className="botao limao" onClick={() => { mudar({ instrucoes: instr }); setModo("ver"); }}>Salvar</button>
              <button className="botao secundario" onClick={() => setModo("ver")}>Cancelar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
