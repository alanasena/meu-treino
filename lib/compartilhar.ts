"use client";

// Manda um arquivo pro "Compartilhar" do iPhone (Instagram, WhatsApp, Salvar imagem...)
// Se o navegador não deixar, baixa o arquivo.
export async function compartilharArquivo(blob: Blob, nome: string, titulo?: string) {
  const arquivo = new File([blob], nome, { type: blob.type });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: titulo });
      return "compartilhado";
    }
  } catch (e: any) {
    if (e?.name === "AbortError") return "cancelado";
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "baixado";
}

// ---------- imagens pra compartilhar ----------
import { lerAjustes } from "./ajustes";
import { corSegura } from "./cores";

let LIMAO = "#d4ff3a";
const atualizarCor = () => (LIMAO = corSegura(lerAjustes().cor));
const PRETO = "#111111";
const FONTE = '"Urbanist Variable", -apple-system, sans-serif';

async function prepararFonte() {
  atualizarCor();
  try {
    await Promise.all([document.fonts.load(`800 80px ${FONTE}`), document.fonts.load(`600 40px ${FONTE}`)]);
  } catch {}
}

function tela(l = 1080, a = 1350) {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = a;
  return { c, g: c.getContext("2d")! };
}

function texto(g: CanvasRenderingContext2D, t: string, x: number, y: number, tam: number, cor: string, peso = 800, max?: number) {
  g.font = `${peso} ${tam}px ${FONTE}`;
  g.fillStyle = cor;
  if (max) {
    // quebra em linhas
    const palavras = t.split(" ");
    let linha = "";
    let yy = y;
    for (const p of palavras) {
      const teste = linha ? `${linha} ${p}` : p;
      if (g.measureText(teste).width > max && linha) {
        g.fillText(linha, x, yy);
        linha = p;
        yy += tam * 1.08;
      } else linha = teste;
    }
    g.fillText(linha, x, yy);
    return yy;
  }
  g.fillText(t, x, y);
  return y;
}

function caixa(g: CanvasRenderingContext2D, x: number, y: number, l: number, a: number, r: number, cor: string) {
  g.fillStyle = cor;
  g.beginPath();
  g.roundRect(x, y, l, a, r);
  g.fill();
}

const blob = (c: HTMLCanvasElement) => new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/png"));

export type InfoTreino = {
  foco: string;
  data: string;
  duracao: string;
  series: number;
  kg: number;
  noMes: number;
  meta: number;
  mes: string;
};

export async function imagemDoTreino(i: InfoTreino) {
  await prepararFonte();
  const { c, g } = tela();
  g.fillStyle = PRETO;
  g.fillRect(0, 0, c.width, c.height);
  caixa(g, 80, 90, 330, 76, 38, LIMAO);
  texto(g, "TREINO FEITO", 116, 142, 36, PRETO);
  texto(g, i.data, 80, 250, 40, "#a9a9a0", 700);
  const y = texto(g, i.foco, 80, 350, 96, "#fff", 800, 920);

  const top = Math.max(y + 90, 560);
  const blocos: [string, string][] = [
    [i.duracao, "de treino"],
    [String(i.series), i.series === 1 ? "série" : "séries"],
    [i.kg.toLocaleString("pt-BR"), "kg levantados"],
  ];
  blocos.forEach(([v, l], k) => {
    const yy = top + k * 170;
    caixa(g, 80, yy, 920, 150, 36, "#262626");
    texto(g, v, 130, yy + 98, 76, LIMAO);
    g.font = `800 76px ${FONTE}`;
    const w = g.measureText(v).width;
    texto(g, l, 150 + w, yy + 96, 38, "#cfcfc6", 700);
  });

  const yb = top + 3 * 170 + 40;
  texto(g, `${i.noMes} de ${i.meta} treinos em ${i.mes}`, 80, yb + 40, 42, "#fff", 800);
  caixa(g, 80, yb + 70, 920, 26, 13, "#262626");
  caixa(g, 80, yb + 70, Math.max(26, 920 * Math.min(1, i.noMes / i.meta)), 26, 13, LIMAO);
  texto(g, "Meu Treino", 80, c.height - 70, 40, LIMAO, 800);
  return blob(c);
}

export type InfoMes = {
  mes: string;
  treinos: number;
  tempo: string;
  kg: number;
  recordes: number;
  diaFavorito: string | null;
  musculo: string | null;
};

export async function imagemDoMes(i: InfoMes) {
  await prepararFonte();
  const { c, g } = tela(1080, 1920);
  g.fillStyle = LIMAO;
  g.fillRect(0, 0, c.width, c.height);
  texto(g, "MINHA RETROSPECTIVA", 80, 200, 40, PRETO, 800);
  texto(g, `Meu ${i.mes}`, 80, 330, 130, PRETO, 800);
  texto(g, "no Meu Treino", 80, 440, 72, PRETO, 700);

  const blocos: [string, string][] = [
    [String(i.treinos), "treinos"],
    [i.tempo, "de treino"],
    [i.kg.toLocaleString("pt-BR"), "kg levantados"],
    [String(i.recordes), "recordes"],
  ];
  blocos.forEach(([v, l], k) => {
    const x = 80 + (k % 2) * 470;
    const y = 560 + Math.floor(k / 2) * 330;
    caixa(g, x, y, 450, 300, 44, PRETO);
    texto(g, v, x + 44, y + 150, v.length > 6 ? 76 : 104, LIMAO);
    texto(g, l, x + 44, y + 230, 40, "#cfcfc6", 700);
  });

  let y = 1300;
  if (i.diaFavorito) {
    texto(g, "Dia favorito", 80, y, 40, PRETO, 700);
    texto(g, i.diaFavorito, 80, y + 90, 80, PRETO, 800);
    y += 200;
  }
  if (i.musculo) {
    texto(g, "Músculo mais treinado", 80, y, 40, PRETO, 700);
    texto(g, i.musculo, 80, y + 90, 80, PRETO, 800);
  }
  texto(g, "Meu Treino", 80, c.height - 90, 44, PRETO, 800);
  return blob(c);
}
