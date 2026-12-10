import { MUSCLES, PX2MM, type MuscleDefinition, type Highlight } from "js-rich-body-highlighter";
import { Grupo } from "./tipos";

// Grupos do app -> grupos da biblioteca js-rich-body-highlighter (modelo feminino)
export const GRUPOS_DO_MAPA: Record<Grupo, string[]> = {
  gluteo: ["glutes"],
  posterior: ["hamstrings"],
  quadriceps: ["quads"],
  adutores: ["adductors"], // região extra (a biblioteca não tem adutores)
  panturrilha: ["calves"],
  costas: ["lats", "upper_back", "lower_back"],
  peito: ["chest"],
  ombro: ["shoulders"],
  biceps: ["biceps"],
  triceps: ["triceps"],
  abdomen: ["abs", "obliques"],
};

// ---------- adutores ----------
// Contorno marcado em cima da própria ilustração feminina da biblioteca (vista de frente),
// na parte de dentro da coxa, entre a virilha e a linha do sartório. Não é uma silhueta nova:
// é só uma máscara a mais, no mesmo sistema de coordenadas das máscaras da biblioteca.
const ADUTOR_ESQ: [number, number][] = [
  [156.55, 257.1], [165.18, 263.12], [173.8, 270.75], [179.02, 279.17], [178.22, 291.21], [176.21, 305.26],
  [173.4, 317.3], [170.59, 328.34], [168.58, 319.31], [165.77, 303.26], [161.76, 283.19], [158.15, 267.14],
];
const CENTRO_X = 182.23;
const ADUTOR_DIR = ADUTOR_ESQ.map(([x, y]) => [2 * CENTRO_X - x, y] as [number, number]);

// curva suave fechada passando pelos pontos
function contorno(p: [number, number][], dx = 0, dy = 0) {
  const n = p.length;
  const f = (v: number) => v.toFixed(2);
  let d = `M${f(p[0][0] - dx)} ${f(p[0][1] - dy)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0] - dx)} ${f(c1[1] - dy)} ${f(c2[0] - dx)} ${f(c2[1] - dy)} ${f(p2[0] - dx)} ${f(p2[1] - dy)}`;
  }
  return d + " Z";
}

// O quadríceps de frente cobre a coxa inteira; abrimos um "buraco" nele onde ficam os adutores,
// pra um não pintar o outro (o buraco funciona com fill-rule: evenodd, no CSS).
function quadricepsSemAdutores(q: MuscleDefinition): MuscleDefinition {
  const dx = (q.offset?.x ?? 0) * PX2MM;
  const dy = (q.offset?.y ?? 0) * PX2MM;
  return { ...q, d: `${q.d} ${contorno(ADUTOR_ESQ, dx, dy)} ${contorno(ADUTOR_DIR, dx, dy)}` };
}

export const REGISTRO: MuscleDefinition[] = [
  ...MUSCLES.map((m) => (m.id === "quadriceps_female" ? quadricepsSemAdutores(m) : m)),
  { id: "adductors_left_female", name: "Adutores", group: "adductors", gender: "female", side: "right", view: "front", d: contorno(ADUTOR_ESQ) },
  { id: "adductors_right_female", name: "Adutores", group: "adductors", gender: "female", side: "left", view: "front", d: contorno(ADUTOR_DIR) },
];

// Séries da semana -> intensidade da cor (mesmos níveis de antes: pouco / bom / bem treinado)
export const nivel = (series: number) => (series >= 10 ? 3 : series >= 5 ? 2 : series > 0 ? 1 : 0);
const INTENSIDADE = [0, 38, 66, 95];

export function destaques(series: Partial<Record<Grupo, number>>, cor: string): Highlight[] {
  const lista: Highlight[] = [];
  for (const [g, grupos] of Object.entries(GRUPOS_DO_MAPA) as [Grupo, string[]][]) {
    const n = nivel(series[g] ?? 0);
    if (n) for (const group of grupos) lista.push({ group, intensity: INTENSIDADE[n], color: cor });
  }
  return lista;
}

export const corpo = (escuro: boolean) => ({
  front: `/corpo/female-front-${escuro ? "dark" : "light"}.webp`,
  back: `/corpo/female-back-${escuro ? "dark" : "light"}.webp`,
});
