"use client";

import { useState } from "react";
import { Dados } from "@/lib/tipos";
import { hojeISO } from "@/lib/armazenamento";
import { IconeVoltar, IconeSeta, IconeTrofeu } from "./Icones";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

// Sequência de dias úteis seguidos (sábado e domingo não quebram)
function sequencia(dias: Set<string>) {
  let n = 0;
  const d = new Date();
  if (!dias.has(hojeISO(d))) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 400; i++) {
    const fds = d.getDay() === 0 || d.getDay() === 6;
    if (dias.has(hojeISO(d))) n++;
    else if (!fds) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export default function Calendario({ dados, atualizar }: { dados: Dados; atualizar: (fn: (d: Dados) => Dados) => void }) {
  const hoje = new Date();
  const [ref, setRef] = useState({ ano: hoje.getFullYear(), mes: hoje.getMonth() });
  const [editandoMeta, setEditandoMeta] = useState(false);
  const dias = new Set(dados.diasTreinados);
  const prefixo = `${ref.ano}-${String(ref.mes + 1).padStart(2, "0")}`;
  const noMes = dados.diasTreinados.filter((d) => d.startsWith(prefixo)).length;
  const primeiro = new Date(ref.ano, ref.mes, 1).getDay();
  const totalDias = new Date(ref.ano, ref.mes + 1, 0).getDate();
  const hojeStr = hojeISO();
  const faltam = Math.max(0, dados.metaMes - noMes);

  const mudar = (delta: number) => {
    const d = new Date(ref.ano, ref.mes + delta, 1);
    setRef({ ano: d.getFullYear(), mes: d.getMonth() });
  };

  const alternar = (iso: string) => {
    if (iso > hojeStr) return;
    atualizar((d) => {
      d.diasTreinados = d.diasTreinados.includes(iso) ? d.diasTreinados.filter((x) => x !== iso) : [...d.diasTreinados, iso];
      return d;
    });
  };

  const recentes = dados.historico.slice(-5).reverse();

  return (
    <section className="tela">
      <header className="cabecalho">
        <span className="sub">Sua frequência</span>
        <h1 className="titulo">Constância</h1>
      </header>

      <div className="card preto meta">
        <div className="card-linha">
          <span className="etiqueta limao"><IconeTrofeu size={14} /> Meta de {MESES[ref.mes].toLowerCase()}</span>
          <button className="link claro" onClick={() => setEditandoMeta(!editandoMeta)}>{editandoMeta ? "Pronto" : "Editar"}</button>
        </div>
        <span className="meta-numero">
          {noMes}<small>/{dados.metaMes} treinos</small>
        </span>
        <div className="barra-meta"><div style={{ width: `${Math.min(100, (noMes / dados.metaMes) * 100)}%` }} /></div>
        <span className="meta-texto">
          {faltam === 0 ? `Meta batida! Prêmio liberado: ${dados.premioMes}` : `Faltam ${faltam} pra ganhar: ${dados.premioMes}`}
        </span>
        {editandoMeta && (
          <div className="meta-editar">
            <label>Treinos no mês<input inputMode="numeric" value={dados.metaMes} onChange={(e) => atualizar((d) => ({ ...d, metaMes: Number(e.target.value) || 1 }))} /></label>
            <label>Prêmio<input value={dados.premioMes} onChange={(e) => atualizar((d) => ({ ...d, premioMes: e.target.value }))} /></label>
          </div>
        )}
      </div>

      <div className="numeros">
        <div className="card"><strong>{sequencia(dias)}</strong><span>dias seguidos</span></div>
        <div className="card"><strong>{dados.diasTreinados.length}</strong><span>treinos no total</span></div>
      </div>

      <div className="card calendario">
        <div className="card-linha">
          <strong>{MESES[ref.mes]} {ref.ano}</strong>
          <div className="setas">
            <button className="icone-botao claro" onClick={() => mudar(-1)} aria-label="Mês anterior"><IconeVoltar size={18} /></button>
            <button className="icone-botao claro" onClick={() => mudar(1)} aria-label="Próximo mês"><IconeSeta size={18} /></button>
          </div>
        </div>
        <div className="cal-grade">
          {["D", "S", "T", "Q", "Q", "S", "S"].map((l, i) => <span key={i} className="cal-sem">{l}</span>)}
          {Array.from({ length: primeiro }, (_, i) => <span key={`v${i}`} />)}
          {Array.from({ length: totalDias }, (_, i) => {
            const iso = `${prefixo}-${String(i + 1).padStart(2, "0")}`;
            const cls = [dias.has(iso) ? "foi" : "", iso === hojeStr ? "hoje" : "", iso > hojeStr ? "futuro" : ""].join(" ");
            return <button key={iso} className={`cal-dia ${cls}`} onClick={() => alternar(iso)}>{i + 1}</button>;
          })}
        </div>
        <p className="dica-pequena centro">Esqueceu de marcar? Toque no dia.</p>
      </div>

      {recentes.length > 0 && (
        <>
          <h2 className="secao">Últimos treinos</h2>
          <div className="card lista">
            {recentes.map((r) => {
              const series = Object.values(r.series).flat().filter((s) => s.feita).length;
              const min = r.fim ? Math.round((r.fim - r.inicio) / 60000) : 0;
              const [a, m, d] = r.data.split("-");
              return (
                <div key={r.id} className="linha-lista">
                  <div>
                    <strong>{r.nome}</strong>
                    <span className="sub">{d}/{m}/{a} · {min} min · {series} séries</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
