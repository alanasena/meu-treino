"use client";

import { useState } from "react";

const L = 320; // largura do desenho
const ESQ = 34; // espaço dos números do eixo
const TOPO = 12;

const redondo = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));

function escala(valores: number[], comecaNoZero: boolean) {
  let min = comecaNoZero ? 0 : Math.min(...valores);
  let max = Math.max(...valores);
  if (max === min) {
    max += comecaNoZero ? 1 : 5;
    if (!comecaNoZero) min = Math.max(0, min - 5);
  }
  const folga = (max - min) * 0.12;
  if (!comecaNoZero) min = Math.max(0, min - folga);
  max += folga;
  return { min, max };
}

export type Ponto = { rotulo: string; valor: number; detalhe: string };

// Linha simples: toque num ponto pra ver o valor
export function GraficoLinha({ pontos, altura = 150 }: { pontos: Ponto[]; altura?: number }) {
  const [sel, setSel] = useState(pontos.length - 1);
  const i = Math.min(sel, pontos.length - 1);
  const { min, max } = escala(pontos.map((p) => p.valor), false);
  const BASE = altura - 22;
  const largura = L - ESQ - 10;
  const x = (k: number) => ESQ + (pontos.length === 1 ? largura / 2 : (k / (pontos.length - 1)) * largura);
  const y = (v: number) => TOPO + (1 - (v - min) / (max - min)) * (BASE - TOPO);
  const linhas = [min, (min + max) / 2, max];
  const passo = largura / Math.max(1, pontos.length - 1);

  return (
    <div className="grafico">
      <div className="grafico-sel">
        <strong>{pontos[i].detalhe}</strong>
        <span>{pontos[i].rotulo}</span>
      </div>
      <svg viewBox={`0 0 ${L} ${altura}`} role="img" aria-label="Gráfico de linha">
        {linhas.map((v, k) => (
          <g key={k}>
            <line x1={ESQ} x2={L - 6} y1={y(v)} y2={y(v)} className="grafico-grade" />
            <text x={ESQ - 6} y={y(v) + 4} textAnchor="end" className="grafico-eixo">{Math.round(v)}</text>
          </g>
        ))}
        <line x1={x(i)} x2={x(i)} y1={TOPO} y2={BASE} className="grafico-mira" />
        <polyline points={pontos.map((p, k) => `${x(k)},${y(p.valor)}`).join(" ")} className="grafico-linha" />
        {pontos.map((p, k) => (
          <circle key={k} cx={x(k)} cy={y(p.valor)} r={k === i ? 6.5 : 4} className={`grafico-ponto ${k === i ? "on" : ""}`} />
        ))}
        <text x={x(0)} y={altura - 4} textAnchor={pontos.length === 1 ? "middle" : "start"} className="grafico-eixo">{pontos[0].rotulo}</text>
        {pontos.length > 1 && <text x={x(pontos.length - 1)} y={altura - 4} textAnchor="end" className="grafico-eixo">{pontos[pontos.length - 1].rotulo}</text>}
        {pontos.map((_, k) => (
          <rect key={k} x={x(k) - passo / 2} y={0} width={Math.max(passo, 24)} height={altura} fill="transparent" onClick={() => setSel(k)} />
        ))}
      </svg>
    </div>
  );
}

export type Barra = { rotulo: string; valor: number; detalhe: string };

// Barras verticais: toque numa barra pra ver o valor
export function GraficoBarras({ barras, altura = 150 }: { barras: Barra[]; altura?: number }) {
  const [sel, setSel] = useState(barras.length - 1);
  const i = Math.min(sel, barras.length - 1);
  const { max } = escala(barras.map((b) => b.valor), true);
  const BASE = altura - 22;
  const largura = L - ESQ - 6;
  const passo = largura / barras.length;
  const lb = Math.min(26, passo * 0.6);
  const y = (v: number) => TOPO + (1 - v / max) * (BASE - TOPO);

  return (
    <div className="grafico">
      <div className="grafico-sel">
        <strong>{barras[i].detalhe}</strong>
        <span>{barras[i].rotulo}</span>
      </div>
      <svg viewBox={`0 0 ${L} ${altura}`} role="img" aria-label="Gráfico de barras">
        {[0, max / 2, max].map((v, k) => (
          <g key={k}>
            <line x1={ESQ} x2={L - 6} y1={y(v)} y2={y(v)} className="grafico-grade" />
            <text x={ESQ - 6} y={y(v) + 4} textAnchor="end" className="grafico-eixo">{v >= 1000 ? `${redondo(Math.round(v / 100) / 10)}k` : Math.round(v)}</text>
          </g>
        ))}
        {barras.map((b, k) => {
          const cx = ESQ + passo * k + passo / 2;
          const h = Math.max(b.valor > 0 ? 4 : 0, BASE - y(b.valor));
          return (
            <g key={k} onClick={() => setSel(k)}>
              <rect x={cx - passo / 2} y={0} width={passo} height={altura} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${cx - lb / 2},${BASE} v${-(h - 4)} q0,-4 4,-4 h${lb - 8} q4,0 4,4 v${h - 4} z`}
                  className={`grafico-barra ${k === i ? "on" : ""}`}
                />
              )}
              {(k % 2 === (barras.length - 1) % 2 || barras.length <= 6) && (
                <text x={cx} y={altura - 4} textAnchor="middle" className="grafico-eixo">{b.rotulo}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
