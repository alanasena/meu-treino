"use client";

import { useEffect, useState } from "react";
import { Demo } from "@/lib/demonstracoes";

// Posição inicial e final lado a lado. Toque pra ampliar. "Animar" alterna as duas.
export default function Demonstracao({ demo }: { demo: Demo }) {
  const [animar, setAnimar] = useState(false);
  const [quadro, setQuadro] = useState(0);
  const [zoom, setZoom] = useState<0 | 1 | null>(null);

  useEffect(() => {
    if (!animar) return;
    const id = setInterval(() => setQuadro((q) => (q ? 0 : 1)), 900);
    return () => clearInterval(id);
  }, [animar, zoom]);

  const fotos = [
    { src: demo.inicio, tam: demo.inicioTam, nome: "Posição inicial" },
    { src: demo.fim, tam: demo.fimTam, nome: "Posição final" },
  ] as const;
  // as duas imagens ficam com a mesma altura, sem cortar nem esticar
  const proporcao = Math.max(demo.inicioTam[0] / demo.inicioTam[1], demo.fimTam[0] / demo.fimTam[1]);

  return (
    <div className="demo">
      {animar ? (
        <button className="demo-animada" onClick={() => setZoom(quadro as 0 | 1)} style={{ aspectRatio: String(proporcao) }}>
          {fotos.map((f, i) => (
            <img key={i} src={f.src} alt={f.nome} className={quadro === i ? "on" : ""} />
          ))}
          <span className="demo-rotulo">{fotos[quadro].nome}</span>
        </button>
      ) : (
        <div className="demo-par">
          {fotos.map((f, i) => (
            <button key={i} className="demo-foto" onClick={() => setZoom(i as 0 | 1)}>
              <span className="demo-caixa" style={{ aspectRatio: String(proporcao) }}>
                <img src={f.src} alt={f.nome} />
              </span>
              <span className="demo-nome">{f.nome}</span>
            </button>
          ))}
        </div>
      )}

      <div className="demo-barra">
        <span className="dica-pequena">Toque na imagem pra ampliar</span>
        <label className="demo-animar">
          <input type="checkbox" checked={animar} onChange={(e) => setAnimar(e.target.checked)} />
          <i />
          Animar
        </label>
      </div>
      {demo.observacao && <p className="demo-obs">{demo.observacao}</p>}

      {zoom !== null && (
        <div className="demo-zoom" onClick={() => setZoom(null)}>
          <div className="demo-zoom-topo">
            <strong>{fotos[animar ? quadro : zoom].nome}</strong>
            <button onClick={() => setZoom(null)} aria-label="Fechar">✕</button>
          </div>
          <img src={fotos[animar ? quadro : zoom].src} alt="" onClick={(e) => e.stopPropagation()} />
          {!animar && (
            <div className="demo-zoom-troca" onClick={(e) => e.stopPropagation()}>
              {fotos.map((f, i) => (
                <button key={i} className={zoom === i ? "on" : ""} onClick={() => setZoom(i as 0 | 1)}>{f.nome}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
