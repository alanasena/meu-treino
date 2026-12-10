export type Grupo =
  | "gluteo"
  | "posterior"
  | "quadriceps"
  | "adutores"
  | "panturrilha"
  | "costas"
  | "peito"
  | "ombro"
  | "biceps"
  | "triceps"
  | "abdomen";

export type Exercicio = {
  id: string;
  nome: string;
  series: number;
  reps: string; // ex: "8–12" ou "10 por perna"
  descanso: number; // segundos
  grupos: Grupo[]; // músculos trabalhados (o primeiro é o principal)
  obs: string; // observações
  regulagem: string; // altura do banco, encosto...
  busca: string; // nome em inglês pra achar o GIF
  gif?: string; // id exato do exercício no ExerciseDB (só o id, a mídia não é guardada)
  semGif?: boolean; // já procurou e não achou: não procura de novo
  midia?: string; // chave da imagem/GIF da galeria guardada no celular
  fotos?: string; // id das 2 fotos do Free Exercise DB (dentro do app, funcionam offline)
  instrucoes: string; // como fazer, em texto
};

export type Mobilidade = {
  id: string;
  nome: string;
  reps: string;
  busca: string;
  gif?: string;
  semGif?: boolean;
  midia?: string;
  fotos?: string;
  instrucoes: string;
};

export type DiaTreino = {
  id: string; // "seg", "ter"...
  dia: string; // "Segunda"
  foco: string;
  mobilidade: Mobilidade[];
  exercicios: Exercicio[];
  cardio: { tipo: string; minutos: number };
};

export type SerieFeita = { kg: string; reps: string; feita: boolean };

export type Avaliacao = { energia: number; disposicao: number; dificuldade: number; satisfacao: number };

// Um treino feito (ou em andamento)
export type Registro = {
  id: string;
  data: string; // "2026-12-10"
  diaId: string;
  nome: string; // "Segunda · Posterior e glúteos"
  inicio: number; // timestamp
  fim?: number;
  mobilidadeFeita: boolean;
  cardioFeito: boolean;
  series: Record<string, SerieFeita[]>; // por id do exercício
  avaliacao?: Avaliacao;
};

export type Dados = {
  treinos: DiaTreino[];
  historico: Registro[];
  ativo?: Registro; // treino em andamento
  diasTreinados: string[]; // datas (inclui dias marcados à mão no calendário)
  metaMes: number; // ex: 18 treinos
  premioMes: string; // ex: "roupa de academia nova"
};
