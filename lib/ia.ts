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

  const ult = [...dados.historico].sort((a, b) => b.inicio - a.inicio).slice(0, 5);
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

  const recs = recordes(dados).slice(0, 8);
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

// Acha o modelo mais rápido que a chave pode usar: o "flash-lite" mais novo
// (os nomes mudam com o tempo, por isso a lista é consultada e não fixa)
const VERSAO_ESCOLHA = "v2:";
async function escolherModelo(chave: string) {
  const salvo = lerAjustes().modeloIA;
  if (salvo.startsWith(VERSAO_ESCOLHA)) return salvo.slice(VERSAO_ESCOLHA.length);
  try {
    const r = await fetch(`${API}/models?pageSize=200&key=${encodeURIComponent(chave)}`);
    if (r.ok) {
      const j = await r.json();
      const nomes: string[] = (j.models ?? [])
        .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m: any) => String(m.name).replace("models/", ""))
        .filter((n: string) => /^gemini-[\d.]+-flash(-lite)?$/.test(n));
      const versao = (n: string) => parseFloat(n.split("-")[1]) + (n.endsWith("-lite") ? 0.001 : 0);
      nomes.sort((a, b) => versao(b) - versao(a));
      const escolhido = nomes.find((n) => n.endsWith("-lite")) ?? nomes[0];
      if (escolhido) {
        salvarAjustes({ modeloIA: VERSAO_ESCOLHA + escolhido });
        return escolhido;
      }
    }
  } catch {}
  return "gemini-flash-lite-latest";
}

// Pede pro modelo não "pensar" antes de responder (é o que mais demora)
function semPensar(modelo: string) {
  const v = parseFloat(modelo.split("-")[1]);
  if (isNaN(v)) return undefined;
  return v < 3 ? { thinkingBudget: 0 } : { thinkingLevel: "minimal" };
}
let aceitaSemPensar = true;

// Responde aos pouquinhos: o texto vai aparecendo enquanto o Gemini escreve
export async function perguntar(dados: Dados, conversa: Mensagem[], aoEscrever?: (parcial: string) => void): Promise<string> {
  const chave = lerAjustes().chaveIA;
  if (!chave) throw new Error("sem-chave");
  if (!navigator.onLine) throw new Error("offline");
  const modelo = await escolherModelo(chave);
  const pensar = aceitaSemPensar ? semPensar(modelo) : undefined;
  const corpo = {
    systemInstruction: { parts: [{ text: `${INSTRUCAO}\n\n# Dados da Alana\n${contextoDoTreino(dados)}` }] },
    contents: conversa.slice(-8).map((m) => ({ role: m.quem === "eu" ? "user" : "model", parts: [{ text: m.texto }] })),
    generationConfig: { temperature: 0.7, maxOutputTokens: 700, ...(pensar ? { thinkingConfig: pensar } : {}) },
  };
  const r = await fetch(`${API}/models/${modelo}:streamGenerateContent?alt=sse&key=${encodeURIComponent(chave)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) {
    // se esse modelo não aceitar o "sem pensar", tenta de novo sem isso
    if (r.status === 400 && pensar) {
      aceitaSemPensar = false;
      return perguntar(dados, conversa, aoEscrever);
    }
    if (r.status === 404) salvarAjustes({ modeloIA: "" }); // modelo saiu do ar: escolhe outro na próxima
    if (r.status === 400 || r.status === 403) throw new Error("chave");
    if (r.status === 429) throw new Error("limite");
    throw new Error("erro");
  }

  let texto = "";
  const leitor = r.body?.getReader();
  if (!leitor) {
    texto = extrair(await r.text());
  } else {
    const dec = new TextDecoder();
    let sobra = "";
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      sobra += dec.decode(value, { stream: true });
      const linhas = sobra.split("\n");
      sobra = linhas.pop() ?? "";
      for (const l of linhas) {
        const t = extrair(l);
        if (t) {
          texto += t;
          aoEscrever?.(texto);
        }
      }
    }
    texto += extrair(sobra);
  }
  texto = texto.trim();
  if (!texto) throw new Error("vazio");
  return texto;
}

// pega o texto de uma linha "data: {...}" do streaming
function extrair(linha: string) {
  const l = linha.trim();
  if (!l.startsWith("data:")) return "";
  try {
    const j = JSON.parse(l.slice(5));
    return (j.candidates?.[0]?.content?.parts ?? []).map((p: any) => (p.thought ? "" : p.text ?? "")).join("");
  } catch {
    return "";
  }
}

export const ERROS: Record<string, string> = {
  "sem-chave": "Falta colocar a sua chave do Gemini nos Ajustes.",
  offline: "Você está sem internet. O assistente precisa de conexão.",
  chave: "A chave do Gemini não funcionou. Confere se copiou ela inteira nos Ajustes.",
  limite: "Muitas perguntas seguidas. Espera um minutinho e tenta de novo.",
  vazio: "O assistente não respondeu dessa vez. Tenta perguntar de outro jeito.",
  erro: "Deu um erro do lado do Gemini. Tenta de novo daqui a pouco.",
};
