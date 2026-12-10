import { Dados, Desafio, Grupo } from "./tipos";
import { hojeISO, mesDe, premioDoMes } from "./armazenamento";

// ---------- datas ----------
export function somarDias(iso: string, n: number) {
  const [a, m, d] = iso.split("-").map(Number);
  return hojeISO(new Date(a, m - 1, d + n));
}
export function diasEntre(a: string, b: string) {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
export function inicioDaSemana(iso = hojeISO()) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(a, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); // segunda
  return hojeISO(dt);
}

// ---------- mapa do corpo ----------
export const NOME_GRUPO: Record<Grupo, string> = {
  gluteo: "Glúteo",
  posterior: "Posterior",
  quadriceps: "Quadríceps",
  adutores: "Adutores",
  panturrilha: "Panturrilha",
  costas: "Costas",
  peito: "Peito",
  ombro: "Ombro",
  biceps: "Bíceps",
  triceps: "Tríceps",
  abdomen: "Abdômen",
};

// Séries feitas por grupo muscular nesta semana (segunda a domingo).
// O músculo principal do exercício conta 1 por série; os secundários contam meia.
export function seriesDaSemana(dados: Dados, inicio = inicioDaSemana()) {
  const fim = somarDias(inicio, 7);
  const total: Partial<Record<Grupo, number>> = {};
  const exercicios = new Map(dados.treinos.flatMap((t) => t.exercicios).map((e) => [e.id, e]));
  for (const r of dados.historico) {
    if (r.data < inicio || r.data >= fim) continue;
    for (const [exId, series] of Object.entries(r.series)) {
      const ex = exercicios.get(exId);
      if (!ex) continue;
      const feitas = series.filter((s) => s.feita).length;
      ex.grupos.forEach((g, i) => (total[g] = (total[g] ?? 0) + feitas * (i === 0 ? 1 : 0.5)));
    }
  }
  return total;
}

// ---------- prêmio do mês ----------
export function treinosNoMes(dados: Dados, mes = mesDe(hojeISO())) {
  return dados.diasTreinados.filter((d) => d.startsWith(mes)).length;
}

// ---------- sequência (dias úteis seguidos; fim de semana não quebra) ----------
export function sequenciaAtual(dias: Set<string>) {
  let n = 0;
  const d = new Date();
  if (!dias.has(hojeISO(d))) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 800; i++) {
    const fds = d.getDay() === 0 || d.getDay() === 6;
    if (dias.has(hojeISO(d))) n++;
    else if (!fds) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function maiorSequencia(diasLista: string[]) {
  const dias = [...new Set(diasLista)].sort();
  let melhor = 0;
  let atual = 0;
  let anterior: string | null = null;
  for (const d of dias) {
    if (anterior) {
      // só fins de semana entre os dois dias? então continua
      let quebrou = false;
      for (let x = somarDias(anterior, 1); x < d; x = somarDias(x, 1)) {
        const dia = new Date(x + "T12:00").getDay();
        if (dia !== 0 && dia !== 6) {
          quebrou = true;
          break;
        }
      }
      atual = quebrou ? 1 : atual + 1;
    } else atual = 1;
    melhor = Math.max(melhor, atual);
    anterior = d;
  }
  return melhor;
}

// ---------- desafios ----------
export const OPCOES_DESAFIO = [30, 60, 90, 120];
// meta: 4 treinos por semana
export const metaDoDesafio = (dias: number) => Math.round((dias / 7) * 4);

export function progressoDesafio(dados: Dados, d: Desafio) {
  const fim = somarDias(d.inicio, d.dias); // exclusivo
  const hoje = hojeISO();
  const feitos = dados.diasTreinados.filter((x) => x >= d.inicio && x < fim).length;
  const passados = Math.min(d.dias, Math.max(0, diasEntre(d.inicio, hoje) + 1));
  const esperado = Math.round((passados / d.dias) * d.meta);
  const concluido = feitos >= d.meta;
  const acabou = hoje >= fim;
  return {
    feitos,
    passados,
    faltamDias: Math.max(0, d.dias - passados),
    esperado,
    concluido,
    falhou: acabou && !concluido,
    noRitmo: feitos >= esperado,
  };
}

export const desafioAtual = (dados: Dados) => dados.desafios[dados.desafios.length - 1] ?? null;

// ---------- medalhas ----------
export type Medalha = { id: string; nome: string; descricao: string; ganha: boolean; progresso?: string };

export function calcularMedalhas(dados: Dados): Medalha[] {
  const total = dados.diasTreinados.length;
  const historico = dados.historico;
  const dias = dados.diasTreinados;

  // semana perfeita: 5 dias diferentes numa mesma semana
  const porSemana = new Map<string, Set<string>>();
  for (const d of dias) {
    const s = inicioDaSemana(d);
    if (!porSemana.has(s)) porSemana.set(s, new Set());
    porSemana.get(s)!.add(d);
  }
  const semanaPerfeita = [...porSemana.values()].some((s) => s.size >= 5);

  const seq = maiorSequencia(dias);

  // meta do mês batida em algum mês
  const meses = new Set(dias.map(mesDe));
  const metaBatida = [...meses].some((m) => treinosNoMes(dados, m) >= premioDoMes(dados, m).meta);

  const cardios = historico.filter((r) => r.cardioFeito).length;
  const madrugadora = historico.some((r) => new Date(r.inicio).getHours() < 7);
  const noturna = historico.some((r) => new Date(r.inicio).getHours() >= 20);
  const amou = historico.some((r) => r.avaliacao?.satisfacao === 5);

  // recorde: alguma série com carga maior que todas as anteriores daquele exercício
  let recordes = 0;
  const melhorCarga = new Map<string, number>();
  for (const r of historico) {
    for (const [exId, series] of Object.entries(r.series)) {
      const max = Math.max(0, ...series.filter((s) => s.feita).map((s) => parseFloat(s.kg.replace(",", ".")) || 0));
      if (!max) continue;
      const antes = melhorCarga.get(exId);
      if (antes !== undefined && max > antes) recordes++;
      melhorCarga.set(exId, Math.max(antes ?? 0, max));
    }
  }

  const volumeMax = Math.max(
    0,
    ...historico.map((r) =>
      Object.values(r.series)
        .flat()
        .filter((s) => s.feita)
        .reduce((t, s) => t + (parseFloat(s.kg.replace(",", ".")) || 0) * (parseInt(s.reps) || 0), 0)
    )
  );

  const desafiosFeitos = new Set(
    dados.desafios.filter((d) => progressoDesafio(dados, d).concluido).map((d) => d.dias)
  );

  const marca = (id: string, nome: string, descricao: string, ganha: boolean, progresso?: string): Medalha => ({
    id,
    nome,
    descricao,
    ganha,
    progresso: ganha ? undefined : progresso,
  });

  return [
    marca("primeiro", "Primeiro passo", "Fez o primeiro treino no app", total >= 1, `${total}/1`),
    marca("t10", "10 treinos", "Completou 10 treinos", total >= 10, `${total}/10`),
    marca("t25", "25 treinos", "Completou 25 treinos", total >= 25, `${total}/25`),
    marca("t50", "50 treinos", "Completou 50 treinos", total >= 50, `${total}/50`),
    marca("t100", "100 treinos", "Completou 100 treinos", total >= 100, `${total}/100`),
    marca("semana", "Semana perfeita", "Treinou 5 dias na mesma semana", semanaPerfeita),
    marca("seq5", "Embalada", "5 dias seguidos de treino (fim de semana não quebra)", seq >= 5, `${seq}/5`),
    marca("seq10", "Imparável", "10 dias seguidos de treino", seq >= 10, `${seq}/10`),
    marca("seq20", "Gym rat", "20 dias seguidos de treino", seq >= 20, `${seq}/20`),
    marca("meta", "Prêmio conquistado", "Bateu a meta de treinos de um mês", metaBatida),
    marca("d30", "Desafio 30 dias", "Completou o desafio de 30 dias", desafiosFeitos.has(30)),
    marca("d60", "Desafio 60 dias", "Completou o desafio de 60 dias", desafiosFeitos.has(60)),
    marca("d90", "Desafio 90 dias", "Completou o desafio de 90 dias", desafiosFeitos.has(90)),
    marca("d120", "Desafio 120 dias", "Completou o desafio de 120 dias", desafiosFeitos.has(120)),
    marca("recorde", "Mais forte", "Bateu um recorde de carga", recordes >= 1),
    marca("recorde10", "Evoluindo", "Bateu 10 recordes de carga", recordes >= 10, `${recordes}/10`),
    marca("cardio", "Fôlego", "Fez o cardio em 10 treinos", cardios >= 10, `${cardios}/10`),
    marca("tonelada", "Uma tonelada", "Levantou 1.000 kg somados num treino", volumeMax >= 1000, `${Math.round(volumeMax)}/1000 kg`),
    marca("cedo", "Madrugadora", "Começou um treino antes das 7h", madrugadora),
    marca("noite", "Coruja", "Começou um treino depois das 20h", noturna),
    marca("amei", "Amei esse treino", "Deu nota 5 de satisfação num treino", amou),
  ];
}

// ---------- quando vou ver resultado ----------
// Prazos médios para quem treina com constância (3 a 5x por semana).
// Variam com alimentação, sono, genética e constância.
export const MARCOS_RESULTADO = [
  { semana: 2, titulo: "Mais disposição", texto: "O corpo se acostuma com a rotina e o treino fica menos cansativo." },
  { semana: 4, titulo: "Mais força", texto: "As cargas começam a subir. No começo é o seu sistema nervoso aprendendo a usar melhor os músculos." },
  { semana: 8, titulo: "Medidas mudando", texto: "A fita métrica já costuma mostrar diferença, principalmente em glúteo e coxa." },
  { semana: 12, titulo: "Mudança no espelho", texto: "Em fotos de antes e depois a diferença costuma aparecer." },
  { semana: 24, titulo: "Os outros notam", texto: "Com uns 6 meses de constância, as pessoas em volta começam a perceber." },
];

export function semanasTreinando(dados: Dados) {
  const primeiro = [...dados.diasTreinados].sort()[0];
  if (!primeiro) return 0;
  return Math.floor(diasEntre(primeiro, hojeISO()) / 7);
}
