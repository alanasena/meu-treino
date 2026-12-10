// Cor de destaque do app (o "verde limão" pode virar qualquer cor)
export const PALETA = [
  { nome: "Limão", hex: "#d4ff3a" },
  { nome: "Rosa", hex: "#ff9fd0" },
  { nome: "Pink", hex: "#ff5fa8" },
  { nome: "Lilás", hex: "#c7a8ff" },
  { nome: "Azul", hex: "#7ccbff" },
  { nome: "Menta", hex: "#62efc2" },
  { nome: "Laranja", hex: "#ffa64d" },
  { nome: "Amarelo", hex: "#ffdc4a" },
  { nome: "Coral", hex: "#ff8a7a" },
];
export const COR_PADRAO = "#d4ff3a";

const paraRGB = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as [number, number, number];
};
const paraHex = (rgb: number[]) => "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const misturar = (a: string, b: string, t: number) => {
  const x = paraRGB(a);
  const y = paraRGB(b);
  return paraHex(x.map((v, i) => v + (y[i] - v) * t));
};
const luz = (hex: string) => {
  const [r, g, b] = paraRGB(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Cor escura demais deixa o texto preto ilegível: clareia até ficar boa
export function corSegura(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return COR_PADRAO;
  let c = hex;
  for (let i = 0; i < 12 && luz(c) < 0.3; i++) c = misturar(c, "#ffffff", 0.15);
  return c;
}

export function tonsDa(hex: string, escuro: boolean) {
  const base = corSegura(hex);
  return {
    base,
    claro: escuro ? misturar(base, "#0f0f0d", 0.82) : misturar(base, "#ffffff", 0.78),
    forte: misturar(base, "#000000", 0.38),
    mapa: [misturar(base, "#ffffff", 0.45), base, misturar(base, "#000000", 0.38)],
    rgb: paraRGB(base),
  };
}
