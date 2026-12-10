import { Dados } from "./tipos";
import { hojeISO, mesDe, premioDoMes } from "./armazenamento";
import { numerosDoMes, recordes, nomeDoMes, mapaExercicios, numero } from "./evolucao";
import { exerciciosTravados, equilibrio, duracaoEstimada } from "./inteligente";
import { sequenciaAtual, seriesDaSemana, NOME_GRUPO } from "./conquistas";
import { lerAjustes, salvarAjustes } from "./ajustes";

export type Mensagem = { quem: "eu" | "ia"; texto: string };

const API = "https://generativelanguage.googleapis.com/v1beta";

// Resumo dos seus dados que vai junto com cada pergunta
export function contextoDoTreino(dados: Dados) {
  const hoje = hojeISO();
  const mes = mesDe(hoje);
  const num = numerosDoMes(dados, mes);
  const premio = premioDoMes(dados, mes);
  const mapa = mapaExercicios(dados);
  const linhas: string[] = [];

  linhas.push(`Hoje é ${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`);
  linhas.push("\n## Fichas de treino (seg a sex)");
  for (const t of dados.treinos) {
    linhas.push(`- ${t.dia} — ${t.foco} (≈${duracaoEstimada(dados, t).minutos} min):`);
    for (const e of t.exercicios)
      linhas.push(`  • ${e.nome}: ${e.series}x${e.reps}, descanso ${e.descanso}s, músculos: ${e.grupos.map((g) => NOME_GRUPO[g]).join(", ")}${e.obs ? `, obs: ${e.obs}` : ""}`);
    if (t.cardio.minutos) linhas.push(`  • Cardio: ${t.cardio.tipo}, ${t.cardio.minutos} min`);
  }

  linhas.push(`\n## Mês de ${nomeDoMes(mes)}`);
  linhas.push(`Treinos: ${num.treinos} (meta ${premio.meta}${premio.nome ? `, prêmio: ${premio.nome}` : ""}). Tempo médio: ${num.tempoMedio} min. Volume: ${num.volume} kg. Sequência atual: ${sequenciaAtual(new Set(dados.diasTreinados))} dias.`);

  const semana = seriesDaSemana(dados);
  linhas.push(`Séries por músculo nesta semana: ${Object.entries(semana).map(([g, v]) => `${NOME_GRUPO[g as keyof typeof NOME_GRUPO]} ${Math.round(v as number)}`).join(", ") || "nenhuma ainda"}.`);

  const ult = [...dados.historico].sort((a, b) => b.inicio - a.inicio).slice(0, 8);
  if (ult.length) {
    linhas.push("\n## Últimos treinos");
    for (const r of ult) {
      const exs = Object.entries(r.series)
        .filter(([, s]) => s.some((x) => x.feita))
        .map(([id, s]) => `${mapa.get(id)?.nome ?? "?"} ${s.filter((x) => x.feita).map((x) => `${x.kg || 0}kg×${x.reps}${x.rir !== undefined ? `(sobrava ${x.rir})` : ""}`).join(" ")}`);
      const dur = r.fim ? Math.round((r.fim - r.inicio) / 60000) : 0;
      linhas.push(`- ${r.data} ${r.nome}${r.modo === "rapido" ? " (rápido)" : ""}, ${dur} min${r.avaliacao ? `, energia ${r.avaliacao.energia}/5, dificuldade ${r.avaliacao.dificuldade}/5` : ""}: ${exs.join("; ")}`);
    }
  }

  const recs = recordes(dados).slice(0, 12);
  if (recs.length) linhas.push(`\n## Recordes\n${recs.map((r) => `${r.nome}: ${r.kg} kg × ${r.reps} (${r.data})`).join("; ")}`);
  const trav = exerciciosTravados(dados);
  if (trav.length) linhas.push(`Exercícios travados: ${trav.map((t) => `${t.ex.nome} (${t.treinos} treinos sem melhorar)`).join(", ")}.`);
  const eq = equilibrio(dados);
  if (eq.temDados) linhas.push(`Equilíbrio 4 semanas (% do planejado): ${eq.grupos.map((g) => `${g.nome} ${g.pct}%`).join(", ")}.`);

  const med = [...dados.medidas].sort((a, b) => (a.data < b.data ? -1 : 1));
  if (med.length) linhas.push(`\n## Peso e medidas\n${med.slice(-4).map((m) => `${m.data}: ${[m.peso && `peso ${m.peso}kg`, m.cintura && `cintura ${m.cintura}cm`, m.quadril && `quadril ${m.quadril}cm`, m.coxa && `coxa ${m.coxa}cm`, m.braco && `braço ${m.braco}cm`].filter(Boolean).join(", ")}`).join("\n")}`);

  return linhas.join("\n");
}

const INSTRUCAO = `Você é o treinador do app "Meu Treino", da Alana. Ela é iniciante/intermediária, foca em hipertrofia (glúteos e pernas são prioridade), treina de segunda a sexta e precisa de muita motivação.
Regras:
- Responda em português do Brasil, curto, direto e com carinho, como uma amiga personal. Nada de texto longo ou técnico. No máximo uns 6 a 8 itens curtos.
- Use os dados de treino abaixo pra responder de forma pessoal (cite exercícios, cargas e números dela).
- Se ela pedir um treino novo ou uma troca, sugira só exercícios comuns de academia, com séries x reps e descanso.
- Você não é médica nem nutricionista: em dor, lesão, remédio ou dieta específica, oriente procurar um profissional.
- Pode usar **negrito** e listas com "- ".`;

// Acha o modelo "flash" mais novo que a chave consegue usar (os nomes mudam com o tempo)
async function escolherModelo(chave: string) {
  const salvo = lerAjustes().modeloIA;
  if (salvo) return salvo;
  try {
    const r = await fetch(`${API}/models?pageSize=200&key=${encodeURIComponent(chave)}`);
    if (r.ok) {
      const j = await r.json();
      const nomes: string[] = (j.models ?? [])
        .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m: any) => String(m.name).replace("models/", ""))
        .filter((n: string) => /^gemini-[\d.]+-flash$/.test(n));
      const versao = (n: string) => parseFloat(n.split("-")[1]);
      nomes.sort((a, b) => versao(b) - versao(a));
      if (nomes[0]) {
        salvarAjustes({ modeloIA: nomes[0] });
        return nomes[0];
      }
    }
  } catch {}
  return "gemini-flash-latest";
}

export async function perguntar(dados: Dados, conversa: Mensagem[]): Promise<string> {
  const chave = lerAjustes().chaveIA;
  if (!chave) throw new Error("sem-chave");
  if (!navigator.onLine) throw new Error("offline");
  const modelo = await escolherModelo(chave);
  const corpo = {
    systemInstruction: { parts: [{ text: `${INSTRUCAO}\n\n# Dados da Alana\n${contextoDoTreino(dados)}` }] },
    contents: conversa.slice(-12).map((m) => ({ role: m.quem === "eu" ? "user" : "model", parts: [{ text: m.texto }] })),
    generationConfig: { temperature: 0.7, maxOutputTokens: 900 },
  };
  const r = await fetch(`${API}/models/${modelo}:generateContent?key=${encodeURIComponent(chave)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) {
    if (r.status === 404) salvarAjustes({ modeloIA: "" }); // modelo saiu do ar: escolhe outro na próxima
    if (r.status === 400 || r.status === 403) throw new Error("chave");
    if (r.status === 429) throw new Error("limite");
    throw new Error("erro");
  }
  const j = await r.json();
  const texto = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("").trim();
  if (!texto) throw new Error("vazio");
  return texto;
}

export const ERROS: Record<string, string> = {
  "sem-chave": "Falta colocar a sua chave do Gemini nos Ajustes.",
  offline: "Você está sem internet. O assistente precisa de conexão.",
  chave: "A chave do Gemini não funcionou. Confere se copiou ela inteira nos Ajustes.",
  limite: "Muitas perguntas seguidas. Espera um minutinho e tenta de novo.",
  vazio: "O assistente não respondeu dessa vez. Tenta perguntar de outro jeito.",
  erro: "Deu um erro do lado do Gemini. Tenta de novo daqui a pouco.",
};
