import { Dados, DiaTreino, Exercicio, Grupo } from "./tipos";
import { hojeISO } from "./armazenamento";
import { historicoCarga, numero, seriesPorGrupo, mapaExercicios } from "./evolucao";
import { somarDias, NOME_GRUPO } from "./conquistas";

// "8–12" -> {min 8, max 12}; "10 por perna" -> {10, 10}
export function faixaReps(reps: string) {
  const n = (reps.match(/\d+/g) ?? []).map(Number);
  if (!n.length) return { min: 0, max: 0 };
  return { min: n[0], max: n[1] ?? n[0] };
}

export const fmtKg = (v: number) => String(Math.round(v * 100) / 100).replace(".", ",");
const passo = (kg: number) => (kg < 10 ? 1 : 2.5);
const arred = (v: number, p: number) => Math.round(v / p) * p;

// Última vez que fez o exercício (só séries feitas e com peso)
function ultimaSessao(dados: Dados, exId: string) {
  const regs = [...dados.historico].sort((a, b) => b.inicio - a.inicio);
  for (const r of regs) {
    const s = (r.series[exId] ?? []).filter((x) => x.feita && numero(x.kg) > 0);
    if (s.length) return s;
  }
  return null;
}

export type Sugestao = { tipo: "subir" | "manter" | "baixar" | "novo"; kg?: number; texto: string };

// Sugestão de carga pra hoje, olhando a última vez + quantas reps sobravam (RIR)
export function sugerirCarga(dados: Dados, ex: Exercicio): Sugestao {
  const ultima = ultimaSessao(dados, ex.id);
  const { min, max } = faixaReps(ex.reps);
  if (!ultima) return { tipo: "novo", texto: "Primeira vez: escolhe um peso que deixe umas 2 reps sobrando." };

  const kg = Math.max(...ultima.map((s) => numero(s.kg)));
  const noTopo = ultima.filter((s) => numero(s.kg) === kg);
  const reps = noTopo.map((s) => parseInt(s.reps) || 0);
  const rirs = ultima.map((s) => s.rir).filter((x): x is number => x !== undefined);
  const rir = rirs.length ? rirs.reduce((a, b) => a + b, 0) / rirs.length : undefined;
  const bateuTudo = max > 0 && reps.every((r) => r >= max);
  const faltou = min > 0 && reps.filter((r) => r < min).length > reps.length / 2;
  const subir = arred(kg + passo(kg), passo(kg));

  if (rir !== undefined && rir >= 3 && !faltou)
    return { tipo: "subir", kg: subir, texto: `Sobrou muita rep da última vez. Tenta ${fmtKg(subir)} kg.` };
  if (bateuTudo && (rir === undefined || rir >= 1))
    return { tipo: "subir", kg: subir, texto: `Você fechou todas as reps com ${fmtKg(kg)} kg. Tenta ${fmtKg(subir)} kg hoje.` };
  if (faltou && (rir === undefined || rir === 0)) {
    const baixar = Math.max(passo(kg), arred(kg * 0.9, passo(kg)));
    return { tipo: "baixar", kg: baixar, texto: `Pesou da última vez. Que tal ${fmtKg(baixar)} kg pra fechar as ${min} reps?` };
  }
  return { tipo: "manter", kg, texto: `Mantém ${fmtKg(kg)} kg e tenta 1 rep a mais por série.` };
}

// Platô: quantos treinos seguidos sem melhorar (carga ou reps na carga máxima)
export function treinosSemMelhorar(dados: Dados, exId: string) {
  const pontos = historicoCarga(dados, exId);
  let melhor = { kg: 0, reps: 0 };
  let desde = 0;
  for (const p of pontos) {
    if (p.kg > melhor.kg || (p.kg === melhor.kg && p.reps > melhor.reps)) {
      melhor = { kg: p.kg, reps: p.reps };
      desde = 0;
    } else desde++;
  }
  return pontos.length >= 4 ? desde : 0;
}
export const LIMITE_PLATO = 3;
export const DICA_PLATO = "Muda o estímulo por 2 semanas: troca a faixa de reps (ex: 6–8 em vez de 10–12) ou baixa uns 10% e sobe de novo.";

export function exerciciosTravados(dados: Dados) {
  return [...mapaExercicios(dados).values()]
    .map((ex) => ({ ex, treinos: treinosSemMelhorar(dados, ex.id) }))
    .filter((x) => x.treinos >= LIMITE_PLATO)
    .sort((a, b) => b.treinos - a.treinos);
}

// ---------- modo rápido ----------
export const seriesRapido = (ex: Exercicio) => Math.min(ex.series, 2);
export const descansoRapido = (seg: number) => Math.max(30, Math.round((seg * 0.7) / 5) * 5);
export const cardioRapido = (min: number) => Math.round(min / 2);

// ---------- duração ----------
// Usa a média dos seus treinos daquele dia; se ainda não tem, faz a conta
export function duracaoEstimada(dados: Dados, t: DiaTreino, rapido = false): { minutos: number; daMedia: boolean } {
  const conta = (rapido: boolean) => {
    let seg = t.mobilidade.length * 60;
    for (const ex of t.exercicios) {
      const n = rapido ? seriesRapido(ex) : ex.series;
      const desc = rapido ? descansoRapido(ex.descanso) : ex.descanso;
      seg += n * 45 + (n - 1) * desc + 90; // execução + descanso + troca de aparelho
    }
    seg += (rapido ? cardioRapido(t.cardio.minutos) : t.cardio.minutos) * 60;
    return seg / 60;
  };
  const mediaDe = (modo: string) => {
    const feitos = dados.historico.filter((r) => r.diaId === t.id && r.fim && (r.modo ?? "normal") === modo).slice(-5);
    return feitos.length >= 2 ? feitos.reduce((a, r) => a + (r.fim! - r.inicio) / 60000, 0) / feitos.length : 0;
  };
  let min = mediaDe(rapido ? "rapido" : "normal");
  const daMedia = min > 10;
  if (!daMedia) {
    const normal = mediaDe("normal");
    // sem histórico do modo rápido: usa o seu tempo normal, encolhido na mesma proporção
    min = rapido && normal > 10 ? normal * (conta(true) / conta(false)) : conta(rapido);
  }
  return { minutos: Math.max(5, Math.round(min / 5) * 5), daMedia };
}

export const fimPrevisto = (minutos: number) => {
  const d = new Date(Date.now() + minutos * 60000);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// ---------- equilíbrio ----------
// Compara o que você fez nas últimas 4 semanas com o que a sua ficha planeja
export function equilibrio(dados: Dados) {
  const planejado: Partial<Record<Grupo, number>> = {};
  for (const t of dados.treinos)
    for (const ex of t.exercicios) ex.grupos.forEach((g, i) => (planejado[g] = (planejado[g] ?? 0) + ex.series * (i === 0 ? 1 : 0.5) * 4));
  const fim = somarDias(hojeISO(), 1);
  const inicio = somarDias(fim, -28);
  const feito = seriesPorGrupo(dados, inicio, fim);
  const temDados = dados.historico.some((r) => r.data >= inicio);
  const grupos = (Object.keys(planejado) as Grupo[])
    .map((g) => ({ grupo: g, nome: NOME_GRUPO[g], feito: Math.round(feito[g] ?? 0), plano: Math.round(planejado[g]!), pct: Math.round(((feito[g] ?? 0) / planejado[g]!) * 100) }))
    .sort((a, b) => a.pct - b.pct);
  // compara com a média: quem ficou bem abaixo dos outros
  const media = grupos.reduce((a, g) => a + g.pct, 0) / Math.max(1, grupos.length);
  const atras = grupos.filter((g) => g.pct < media * 0.7);
  return { grupos, atras, media: Math.round(media), temDados };
}

// ---------- anilhas ----------
export const ANILHAS = [25, 20, 15, 10, 5, 2.5, 1.25];
export function calcularAnilhas(total: number, barra: number) {
  let lado = (total - barra) / 2;
  if (lado <= 0) return { lado: [] as number[], sobra: Math.max(0, total - barra) * -1, porLado: 0 };
  const porLado = lado;
  const lista: number[] = [];
  for (const a of ANILHAS) {
    while (lado >= a - 0.001) {
      lista.push(a);
      lado -= a;
    }
  }
  return { lado: lista, sobra: Math.round(lado * 2 * 100) / 100, porLado };
}

// ---------- aparelho ocupado ----------
// Exercícios das suas fichas que trabalham o mesmo músculo principal
export function substitutos(dados: Dados, ex: Exercicio, jaNoTreino: string[]) {
  return [...mapaExercicios(dados).values()].filter(
    (x) => x.id !== ex.id && !jaNoTreino.includes(x.id) && x.grupos[0] === ex.grupos[0] && x.nome !== ex.nome
  );
}
