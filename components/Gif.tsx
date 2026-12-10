"use client";

import { useEffect, useState } from "react";
import { urlGif } from "@/lib/catalogo";
import { useMidia } from "@/lib/midia";
import { demoPeloId } from "@/lib/demonstracoes";
import { IconeCheck, IconeNuvem, IconeTexto } from "./Icones";

export type ItemMidia = { busca: string; gif?: string; midia?: string; fotos?: string; demo?: number; instrucoes: string };

type Props = {
  item: ItemMidia;
  tamanho?: "mini" | "grande";
  versao?: number;
  onClick?: () => void;
};

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const f = () => setOnline(navigator.onLine);
    f();
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    return () => {
      window.removeEventListener("online", f);
      window.removeEventListener("offline", f);
    };
  }, []);
  return online;
}

// Mostra a mídia do exercício, nesta ordem:
// 1) imagem/GIF da galeria (fica no celular, funciona offline)
// 2) ilustrações da Alana (início e fim), dentro do app, offline — sem API
// 3) GIF do ExerciseDB (precisa de internet), só pra quem não tem ilustração
// 3) 2 fotos do Free Exercise DB alternando (dentro do app, offline)
// 4) instruções em texto
export default function Gif({ item, tamanho = "mini", versao = 0, onClick }: Props) {
  const propria = useMidia(item.midia, versao);
  const online = useOnline();
  const [erro, setErro] = useState(false);
  useEffect(() => setErro(false), [item.gif]);

  const demo = demoPeloId(item.demo);
  const usarPropria = !!item.midia && !!propria;
  const usarDemo = !usarPropria && !!demo;
  const usarApi = !usarPropria && !usarDemo && !!item.gif && online && !erro;
  const usarFotos = !usarPropria && !usarDemo && !usarApi && !!item.fotos;
  const src = usarPropria ? propria! : usarApi ? urlGif(item.gif!) : null;

  const selo = usarPropria || usarFotos || usarDemo ? "offline" : usarApi ? "online" : null;

  return (
    <button type="button" className={`gif ${tamanho} ${src || usarFotos || usarDemo ? "" : "texto"}`} onClick={onClick} aria-label="Ver como faz">
      {usarDemo ? (
        <span className="fotos-alternando demo">
          <img src={demo!.inicio} alt="" loading="lazy" />
          <img src={demo!.fim} alt="" loading="lazy" />
        </span>
      ) : src ? (
        <img src={src} alt="" loading="lazy" onError={() => !usarPropria && setErro(true)} />
      ) : usarFotos ? (
        <span className="fotos-alternando">
          <img src={`/fotos/${item.fotos}-0.jpg`} alt="" loading="lazy" />
          <img src={`/fotos/${item.fotos}-1.jpg`} alt="" loading="lazy" />
        </span>
      ) : tamanho === "grande" ? (
        <span className="gif-instrucoes">
          <strong>Como fazer</strong>
          <span>{item.instrucoes || "Sem instruções ainda. Toque em \"Editar instruções\" pra escrever."}</span>
          {item.gif && !online && <small>Sem internet: o GIF aparece quando conectar.</small>}
        </span>
      ) : (
        <span className="gif-vazio"><IconeTexto /></span>
      )}
      {selo && (
        <span className={`selo-midia ${selo}`} title={selo === "offline" ? "Disponível offline" : "Precisa de internet"}>
          {selo === "offline" ? <IconeCheck size={10} /> : <IconeNuvem size={11} />}
        </span>
      )}
    </button>
  );
}
