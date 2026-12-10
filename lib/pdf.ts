"use client";

import type { jsPDF as JsPDF } from "jspdf";
import { Dados, Grupo } from "./tipos";
import { hojeISO, mesDe, premioDoMes } from "./armazenamento";
import { NOME_GRUPO } from "./conquistas";
import { lerAjustes } from "./ajustes";
import { tonsDa } from "./cores";
import {
  numerosDoMes,
  recordes,
  recordesNoPeriodo,
  limitesDoMes,
  seriesPorGrupo,
  nomeDoMes,
  dataCurta,
  volumeDoRegistro,
  seriesDoRegistro,
  minutosDoRegistro,
} from "./evolucao";

// A fonte padrão do PDF não tem alguns símbolos
const limpo = (t: string) =>
  t.replace(/[•·]/g, "-").replace(/≈/g, "~").replace(/→/g, "->").replace(/−/g, "-").replace(/[^\x00-\xFF–—×]/g, "");

const M = 16; // margem (mm)
const L = 210; // largura A4
let LIMAO: [number, number, number] = [212, 255, 58];
const atualizarCor = () => (LIMAO = tonsDa(lerAjustes().cor, false).rgb);
const PRETO: [number, number, number] = [17, 17, 17];
const SUAVE: [number, number, number] = [119, 119, 111];

class Folha {
  doc: JsPDF;
  y = 0;
  constructor(doc: JsPDF, titulo: string, sub: string) {
    atualizarCor();
    this.doc = doc;
    this.cabecalho(titulo, sub);
  }
  cabecalho(titulo: string, sub: string) {
    const d = this.doc;
    d.setFillColor(...PRETO);
    d.rect(0, 0, L, 30, "F");
    d.setTextColor(...LIMAO);
    d.setFont("helvetica", "bold");
    d.setFontSize(20);
    d.text(limpo(titulo), M, 15);
    d.setTextColor(255, 255, 255);
    d.setFont("helvetica", "normal");
    d.setFontSize(10);
    d.text(limpo(sub), M, 23);
    this.y = 42;
  }
  espaco(mm: number) {
    if (this.y + mm > 282) {
      this.doc.addPage();
      this.y = 18;
    }
  }
  titulo(t: string, etiqueta?: string) {
    this.espaco(22);
    const d = this.doc;
    if (etiqueta) {
      d.setFont("helvetica", "bold");
      d.setFontSize(9);
      const w = d.getTextWidth(limpo(etiqueta)) + 8;
      d.setFillColor(...LIMAO);
      d.roundedRect(M, this.y - 4.5, w, 7, 3.5, 3.5, "F");
      d.setTextColor(...PRETO);
      d.text(limpo(etiqueta), M + 4, this.y + 0.5);
      this.y += 9;
    }
    d.setFont("helvetica", "bold");
    d.setFontSize(15);
    d.setTextColor(...PRETO);
    d.text(limpo(t), M, this.y);
    this.y += 7;
  }
  paragrafo(t: string, tam = 10, cor = SUAVE) {
    const d = this.doc;
    d.setFont("helvetica", "normal");
    d.setFontSize(tam);
    d.setTextColor(...cor);
    const linhas = d.splitTextToSize(limpo(t), L - 2 * M);
    this.espaco(linhas.length * tam * 0.45 + 2);
    d.text(linhas, M, this.y);
    this.y += linhas.length * tam * 0.45 + 3;
  }
  tabela(colunas: { nome: string; largura: number }[], linhas: string[][]) {
    const d = this.doc;
    const cab = () => {
      d.setFillColor(242, 242, 236);
      d.rect(M, this.y - 4.5, L - 2 * M, 7, "F");
      d.setFont("helvetica", "bold");
      d.setFontSize(8.5);
      d.setTextColor(...SUAVE);
      let x = M + 2;
      for (const c of colunas) {
        d.text(limpo(c.nome.toUpperCase()), x, this.y);
        x += c.largura;
      }
      this.y += 6;
    };
    this.espaco(14);
    cab();
    for (const l of linhas) {
      d.setFontSize(10);
      const partes = l.map((v, i) => {
        d.setFont("helvetica", i === 0 ? "bold" : "normal");
        return d.splitTextToSize(limpo(v), colunas[i].largura - 3) as string[];
      });
      const h = Math.max(...partes.map((p) => p.length)) * 4.4 + 2.5;
      if (this.y + h > 282) {
        d.addPage();
        this.y = 18;
        cab();
      }
      let x = M + 2;
      partes.forEach((p, i) => {
        d.setFont("helvetica", i === 0 ? "bold" : "normal");
        d.setTextColor(...(i === 0 ? PRETO : ([60, 60, 56] as [number, number, number])));
        d.text(p, x, this.y);
        x += colunas[i].largura;
      });
      this.y += h;
      d.setDrawColor(230, 230, 222);
      d.line(M, this.y - 4, L - M, this.y - 4);
    }
    this.y += 3;
  }
  numeros(itens: [string, string][]) {
    const d = this.doc;
    this.espaco(26);
    const w = (L - 2 * M - (itens.length - 1) * 4) / itens.length;
    itens.forEach(([v, l], i) => {
      const x = M + i * (w + 4);
      d.setFillColor(...PRETO);
      d.roundedRect(x, this.y - 5, w, 22, 4, 4, "F");
      d.setTextColor(...LIMAO);
      d.setFont("helvetica", "bold");
      d.setFontSize(15);
      d.text(limpo(v), x + 4, this.y + 5);
      d.setTextColor(200, 200, 192);
      d.setFont("helvetica", "normal");
      d.setFontSize(8.5);
      d.text(limpo(l), x + 4, this.y + 12);
    });
    this.y += 26;
  }
  rodape() {
    const d = this.doc;
    const n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      d.setPage(i);
      d.setFont("helvetica", "normal");
      d.setFontSize(8);
      d.setTextColor(...SUAVE);
      d.text(`Meu Treino - página ${i} de ${n}`, L - M, 292, { align: "right" });
    }
  }
}

const hojeBR = () => new Date().toLocaleDateString("pt-BR");
const seg = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}min${s % 60 ? ` ${s % 60}s` : ""}` : `${s}s`);

export async function pdfDasFichas(dados: Dados) {
  const { jsPDF } = await import("jspdf");
  const f = new Folha(new jsPDF({ unit: "mm", format: "a4" }), "Meu Treino - Fichas", `Treinos da Alana - gerado em ${hojeBR()}`);
  for (const t of dados.treinos) {
    f.titulo(t.foco, t.dia);
    if (t.mobilidade.length) f.paragrafo(`Mobilidade: ${t.mobilidade.map((m) => `${m.nome} (${m.reps})`).join(", ")}`);
    f.tabela(
      [
        { nome: "Exercício", largura: 66 },
        { nome: "Séries x reps", largura: 30 },
        { nome: "Descanso", largura: 22 },
        { nome: "Observações", largura: 60 },
      ],
      t.exercicios.map((e) => [e.nome, `${e.series} x ${e.reps}`, seg(e.descanso), [e.obs, e.regulagem && `Regulagem: ${e.regulagem}`].filter(Boolean).join(". ") || "-"])
    );
    if (t.cardio.minutos) f.paragrafo(`Cardio: ${t.cardio.tipo} - ${t.cardio.minutos} min`, 10, PRETO);
    f.y += 4;
  }
  f.rodape();
  return f.doc.output("blob");
}

export async function pdfDoMes(dados: Dados, mes = mesDe(hojeISO())) {
  const { jsPDF } = await import("jspdf");
  const nome = nomeDoMes(mes);
  const f = new Folha(new jsPDF({ unit: "mm", format: "a4" }), `Meu Treino - ${nome[0].toUpperCase() + nome.slice(1)} ${mes.slice(0, 4)}`, `Relatório do mês - gerado em ${hojeBR()}`);
  const num = numerosDoMes(dados, mes);
  const premio = premioDoMes(dados, mes);
  const { inicio, fim } = limitesDoMes(mes);

  f.numeros([
    [String(num.treinos), "treinos"],
    [num.tempoMedio ? `${num.tempoMedio} min` : "-", "tempo médio"],
    [num.volume.toLocaleString("pt-BR"), "kg levantados"],
    [String(num.series), "séries"],
  ]);
  f.paragrafo(`Meta do mês: ${num.treinos} de ${premio.meta} treinos${premio.nome ? ` - prêmio: ${premio.nome}` : ""}${num.treinos >= premio.meta ? " (meta batida!)" : ""}.`, 11, PRETO);

  const recMes = recordesNoPeriodo(dados, inicio, fim);
  if (recMes.length) {
    f.titulo("Recordes batidos no mês");
    f.tabela(
      [{ nome: "Exercício", largura: 90 }, { nome: "Antes", largura: 30 }, { nome: "Agora", largura: 30 }, { nome: "Dia", largura: 28 }],
      recMes.map((r) => [r.nome, `${r.antes ?? "-"} kg`, `${r.kg} kg x ${r.reps}`, dataCurta(r.data)])
    );
  }

  const grupos = seriesPorGrupo(dados, inicio, fim);
  const lista = (Object.keys(NOME_GRUPO) as Grupo[]).filter((g) => grupos[g]).sort((a, b) => grupos[b]! - grupos[a]!);
  if (lista.length) {
    f.titulo("Séries por músculo");
    f.paragrafo(lista.map((g) => `${NOME_GRUPO[g]}: ${Math.round(grupos[g]!)}`).join("   "), 10, PRETO);
  }

  const regs = dados.historico.filter((r) => r.data >= inicio && r.data < fim).sort((a, b) => a.inicio - b.inicio);
  if (regs.length) {
    f.titulo("Treinos do mês");
    f.tabela(
      [{ nome: "Dia", largura: 22 }, { nome: "Treino", largura: 70 }, { nome: "Duração", largura: 28 }, { nome: "Séries", largura: 24 }, { nome: "Kg", largura: 34 }],
      regs.map((r) => [dataCurta(r.data), `${r.nome}${r.modo === "rapido" ? " (rápido)" : ""}`, r.fim ? `${minutosDoRegistro(r)} min` : "-", String(seriesDoRegistro(r)), Math.round(volumeDoRegistro(r)).toLocaleString("pt-BR")])
    );
  }

  const med = [...dados.medidas].sort((a, b) => (a.data < b.data ? -1 : 1));
  if (med.length) {
    f.titulo("Peso e medidas");
    f.tabela(
      [{ nome: "Data", largura: 26 }, { nome: "Peso", largura: 30 }, { nome: "Cintura", largura: 30 }, { nome: "Quadril", largura: 30 }, { nome: "Coxa", largura: 30 }, { nome: "Braço", largura: 30 }],
      med.slice(-8).map((m) => [dataCurta(m.data), m.peso ? `${m.peso} kg` : "-", m.cintura ? `${m.cintura} cm` : "-", m.quadril ? `${m.quadril} cm` : "-", m.coxa ? `${m.coxa} cm` : "-", m.braco ? `${m.braco} cm` : "-"])
    );
  }

  const melhores = recordes(dados).slice(0, 10);
  if (melhores.length) {
    f.titulo("Seus maiores pesos (todos os tempos)");
    f.tabela([{ nome: "Exercício", largura: 110 }, { nome: "Carga", largura: 40 }, { nome: "Dia", largura: 28 }], melhores.map((r) => [r.nome, `${r.kg} kg x ${r.reps}`, dataCurta(r.data)]));
  }
  f.rodape();
  return f.doc.output("blob");
}
