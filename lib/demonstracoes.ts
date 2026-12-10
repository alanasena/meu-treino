import lista from "./demonstracoes.json";

// Ilustrações da Alana (posição inicial e final), guardadas dentro do app: funcionam sem internet.
export type Demo = {
  id: number;
  exercicio: string;
  grupo: string;
  observacao: string;
  inicio: string;
  fim: string;
  inicioTam: [number, number];
  fimTam: [number, number];
};

export const DEMOS = lista as Demo[];
const porId = new Map(DEMOS.map((d) => [d.id, d]));
const porNome = new Map(DEMOS.map((d) => [d.exercicio, d]));

// Nomes da ficha que estão escritos diferente no indice.json.
// Conferido imagem por imagem (não é por semelhança automática).
const NOME_NO_INDICE: Record<string, string> = {
  "Agachamento búlgaro (ênfase em glúteos)": "Búlgaro com ênfase em glúteos",
  "Agachamento búlgaro (ênfase em quadríceps)": "Búlgaro com ênfase em quadríceps",
  "Elevação pélvica pesada": "Elevação pélvica", // mesma demonstração de segunda e sexta
  "Mobilidade dinâmica do flexor do quadril": "Mobilidade do flexor do quadril",
  Prancha: "Prancha abdominal",
  "Remada unilateral": "Remada unilateral com halter",
  "Tríceps francês": "Tríceps francês na polia",
};

// Acha a demonstração pelo nome exato da ficha
export function demoPeloNome(nome: string): Demo | undefined {
  return porNome.get(NOME_NO_INDICE[nome] ?? nome);
}

export const demoPeloId = (id?: number) => (id ? porId.get(id) : undefined);

export const TODAS_AS_IMAGENS = DEMOS.flatMap((d) => [d.inicio, d.fim]);
