"use client";

import { useState } from "react";
import { calcularAnilhas, fmtKg } from "@/lib/inteligente";

const BARRAS = [
  { kg: 20, nome: "Barra grande" },
  { kg: 10, nome: "Barra W / curta" },
  { kg: 0, nome: "Sem barra" },
];

// cor e tamanho de cada anilha no desenho
const ESTILO: Record<number, { h: number; cor: string }> = {
  25: { h: 96, cor: "#111" },
  20: { h: 90, cor: "#2b2b28" },
  15: { h: 80, cor: "var(--limao-forte)" },
  10: { h: 68, cor: "var(--limao)" },
  5: { h: 54, cor: "#b9b9b0" },
  2.5: { h: 44, cor: "#77776f" },
  1.25: { h: 36, cor: "#e6e6de" },
};

export default function Anilhas({ kgInicial, fechar }: { kgInicial: number; fechar: () => void }) {
  const [total, setTotal] = useState(fmtKg(kgInicial));
  const [barra, setBarra] = useState(20);
  const kg = parseFloat(total.replace(",", ".")) || 0;
  const r = calcularAnilhas(kg, barra);

  return (
    <div className="fundo-folha" onClick={fechar}>
      <div className="folha" onClick={(e) => e.stopPropagation()}>
        <div className="folha-alca" />
        <div className="folha-topo">
          <strong>Calculadora de anilhas</strong>
          <button className="link" onClick={fechar}>Fechar</button>
        </div>

        <div className="anilhas-total">
          <button onClick={() => setTotal(fmtKg(Math.max(0, kg - 2.5)))}>−</button>
          <label>
            <input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} />
            <span>kg no total</span>
          </label>
          <button onClick={() => setTotal(fmtKg(kg + 2.5))}>+</button>
        </div>

        <div className="segmento tres-opcoes">
          {BARRAS.map((b) => (
            <button key={b.kg} className={barra === b.kg ? "on" : ""} onClick={() => setBarra(b.kg)}>
              {b.nome}
              {b.kg > 0 && <small> {b.kg} kg</small>}
            </button>
          ))}
        </div>

        {kg <= barra ? (
          <p className="anilhas-msg">{kg === barra && barra > 0 ? "Só a barra!" : "O peso é menor que a barra."}</p>
        ) : (
          <>
            <div className="anilhas-desenho" aria-hidden>
              {barra > 0 && <span className="anilhas-barra" />}
              {[...r.lado].reverse().map((a, i) => (
                <span key={`e${i}`} className="anilha" style={{ height: ESTILO[a].h, background: ESTILO[a].cor }} />
              ))}
              <span className="anilhas-meio">{barra > 0 ? `${barra}` : ""}</span>
              {r.lado.map((a, i) => (
                <span key={`d${i}`} className="anilha" style={{ height: ESTILO[a].h, background: ESTILO[a].cor }} />
              ))}
              {barra > 0 && <span className="anilhas-barra" />}
            </div>
            <p className="anilhas-msg">
              <b>Em cada lado:</b> {r.lado.length ? r.lado.map(fmtKg).join(" + ") : "nada"} kg
              {r.lado.length > 0 && <small> ({fmtKg(r.porLado)} kg por lado)</small>}
            </p>
            {r.sobra > 0 && (
              <p className="dica-pequena centro">Não fecha certinho com as anilhas comuns. Faltam {fmtKg(r.sobra)} kg pro total.</p>
            )}
          </>
        )}
        <p className="dica-pequena centro">Conta com anilhas de 25, 20, 15, 10, 5, 2,5 e 1,25 kg.</p>
      </div>
    </div>
  );
}
