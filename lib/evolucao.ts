import { Dados, Exercicio, Grupo, Registro } from "./tipos";
import { hojeISO, mesDe, premioDoMes } from "./armazenamento";
import { inicioDaSemana, somarDias, maiorSequencia, treinosNoMes } from "./conquistas";

export const numero = (t: string) => parseFloat((t || "").replace(",", ".")) || 0;
const feitas = (r: Registro, exId: string) => (r.series[exId] ?? []).filter((s) => s.feita);

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeDoMes = (mes: string) => MESES[Number(mes.slice(5, 7)) - 1];
export const dataCurta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// Todos os exercícios das fichas, por id
export const mapaExercicios = (dados: Dados) =>
  new Map<string, Exercicio>(dados.treinos.flatMap((t) => t.exercicios).map((e) => [e.id, e]));

const ordenado = (dados: Dados) => [...dados.historico].sort((a, b) => a.inicio - b.inicio);

export const volumeDoRegistro = (r: Registro) =>
  Object.keys(r.series).reduce((t, id) => t + feitas(r, id).reduce((v, s) => v + numero(s.kg) * (parseInt(s.reps) || 0), 0), 0);
export const seriesDoRegistro = (r: Registro) => Object.keys(r.series).reduce((t, id) => t + feitas(r, id).length, 0);
export const minutosDoRegistro = (r: Registro) => (r.fim ? Math.max(1, Math.round((r.fim - r.inicio) / 60000)) : 0);

// ---------- carga por exercício ----------
export type PontoCarga = { data: string; kg: number; reps: number };

// A maior carga de cada treino (e as repetições feitas com ela)
export function historicoCarga(dados: Dados, exId: string): PontoCarga[] {
  const pontos: PontoCarga[] = [];
  for (const r of ordenado(dados)) {
    const s = feitas(r, exId);
    if (!s.length) continue;
    let melhor = { kg: 0, reps: 0 };
    for (const x of s) {
      const kg = numero(x.kg);
      const reps = parseInt(x.reps) || 0;
      if (kg > melhor.kg || (kg === melhor.kg && reps > melhor.reps)) melhor = { kg, reps };
    }
    if (melhor.kg > 0) pontos.push({ data: r.data, ...melhor });
  }
  return pontos;
}

// Exercícios que já têm carga registrada (os mais feitos primeiro)
export function exerciciosComCarga(dados: Dados) {
  const mapa = mapaExercicios(dados);
  return [...mapa.values()]
    .map((e) => ({ ex: e, pontos: historicoCarga(dados, e.id) }))
    .filter((x) => x.pontos.length > 0)
    .sort((a, b) => b.pontos.length - a.pontos.length);
}

// ---------- recordes ----------
export type Recorde = { exId: string; nome: string; kg: number; reps: number; data: string; antes?: number };

// Melhor carga de cada exercício (e quando foi batida)
export function recordes(dados: Dados): Recorde[] {
  return exerciciosComCarga(dados)
    .map(({ ex, pontos }) => {
      let melhor = pontos[0];
      let antes: number | undefined;
      for (const p of pontos.slice(1)) {
        if (p.kg > melhor.kg) {
          antes = melhor.kg;
          melhor = p;
        }
      }
      return { exId: ex.id, nome: ex.nome, kg: melhor.kg, reps: melhor.reps, data: melhor.data, antes };
    })
    .sort((a, b) => (a.data < b.data ? 1 : -1));
}

// Recordes batidos dentro de um período (carga maior que todas as anteriores)
export function recordesNoPeriodo(dados: Dados, inicio: string, fim: string) {
  const lista: Recorde[] = [];
  for (const { ex, pontos } of exerciciosComCarga(dados)) {
    let melhor = 0;
    let primeiro = true;
    let doMes: Recorde | null = null;
    for (const p of pontos) {
      if (!primeiro && p.kg > melhor && p.data >= inicio && p.data < fim) {
        if (!doMes) doMes = { exId: ex.id, nome: ex.nome, kg: p.kg, reps: p.reps, data: p.data, antes: melhor };
        else doMes = { ...(doMes as Recorde), kg: p.kg, reps: p.reps, data: p.data };
      }
      melhor = Math.max(melhor, p.kg);
      primeiro = false;
    }
    if (doMes) lista.push(doMes as Recorde);
  }
  return lista;
}

// ---------- semanas ----------
export function ultimasSemanas(dados: Dados, n = 8) {
  const atual = inicioDaSemana();
  return Array.from({ length: n }, (_, i) => {
    const inicio = somarDias(atual, -7 * (n - 1 - i));
    const fim = somarDias(inicio, 7);
    const regs = dados.historico.filter((r) => r.data >= inicio && r.data < fim);
    return {
      inicio,
      treinos: new Set(dados.diasTreinados.filter((d) => d >= inicio && d < fim)).size,
      volume: Math.round(regs.reduce((t, r) => t + volumeDoRegistro(r), 0)),
      atual: i === n - 1,
    };
  });
}

// ---------- músculos ----------
export function seriesPorGrupo(dados: Dados, inicio: string, fim: string) {
  const total: Partial<Record<Grupo, number>> = {};
  const mapa = mapaExercicios(dados);
  for (const r of dados.historico) {
    if (r.data < inicio || r.data >= fim) continue;
    for (const exId of Object.keys(r.series)) {
      const ex = mapa.get(exId);
      if (!ex) continue;
      const n = feitas(r, exId).length;
      ex.grupos.forEach((g, i) => (total[g] = (total[g] ?? 0) + n * (i === 0 ? 1 : 0.5)));
    }
  }
  return total;
}

// ---------- mês ----------
export const limitesDoMes = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return { inicio: `${mes}-01`, fim: hojeISO(new Date(a, m, 1)) };
};

export function numerosDoMes(dados: Dados, mes = mesDe(hojeISO())) {
  const regs = dados.historico.filter((r) => mesDe(r.data) === mes);
  const comTempo = regs.filter((r) => r.fim);
  const minutos = comTempo.reduce((t, r) => t + minutosDoRegistro(r), 0);
  return {
    treinos: treinosNoMes(dados, mes),
    minutos,
    tempoMedio: comTempo.length ? Math.round(minutos / comTempo.length) : 0,
    volume: Math.round(regs.reduce((t, r) => t + volumeDoRegistro(r), 0)),
    series: regs.reduce((t, r) => t + seriesDoRegistro(r), 0),
  };
}

const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

// Tudo que entra na retrospectiva do mês
export function retrospectiva(dados: Dados, mes: string) {
  const { inicio, fim } = limitesDoMes(mes);
  const regs = dados.historico.filter((r) => r.data >= inicio && r.data < fim);
  const dias = dados.diasTreinados.filter((d) => d >= inicio && d < fim);
  const num = numerosDoMes(dados, mes);
  const mapa = mapaExercicios(dados);

  // dia da semana favorito
  const porDia = new Array(7).fill(0);
  for (const d of new Set(dias)) porDia[new Date(d + "T12:00").getDay()]++;
  const melhorDia = porDia.indexOf(Math.max(...porDia));

  // exercício mais feito (em séries)
  const porEx = new Map<string, number>();
  for (const r of regs) for (const id of Object.keys(r.series)) porEx.set(id, (porEx.get(id) ?? 0) + feitas(r, id).length);
  const topEx = [...porEx.entries()].filter(([id, n]) => n > 0 && mapa.has(id)).sort((a, b) => b[1] - a[1])[0];

  // músculo mais treinado
  const grupos = seriesPorGrupo(dados, inicio, fim);
  const topGrupo = (Object.entries(grupos) as [Grupo, number][]).sort((a, b) => b[1] - a[1])[0];

  const recs = recordesNoPeriodo(dados, inicio, fim).sort((a, b) => b.kg - (b.antes ?? 0) - (a.kg - (a.antes ?? 0)));
  const notas = regs.map((r) => r.avaliacao?.satisfacao).filter((x): x is number => !!x);
  const premio = premioDoMes(dados, mes);

  return {
    mes,
    nomeMes: nomeDoMes(mes),
    ...num,
    diaFavorito: dias.length ? DIAS_SEMANA[melhorDia] : null,
    vezesDiaFavorito: porDia[melhorDia],
    exercicio: topEx ? { nome: mapa.get(topEx[0])!.nome, series: topEx[1] } : null,
    grupo: topGrupo ? { grupo: topGrupo[0], series: Math.round(topGrupo[1]) } : null,
    recordes: recs,
    sequencia: maiorSequencia(dias),
    cardios: regs.filter((r) => r.cardioFeito).length,
    satisfacao: notas.length ? Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 10) / 10 : null,
    premio,
    bateuMeta: num.treinos >= premio.meta,
  };
}

// Meses que têm treino (mais recente primeiro)
export const mesesComTreino = (dados: Dados) => [...new Set(dados.diasTreinados.map(mesDe))].sort().reverse();
