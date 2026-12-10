"use client";

import { useEffect, useState } from "react";
import { urlGif } from "@/lib/catalogo";
import { useMidia } from "@/lib/midia";
import { IconeCheck, IconeNuvem, IconeTexto } from "./Icones";

export type ItemMidia = { busca: string; gif?: string; midia?: string; fotos?: string; instrucoes: string };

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
// 2) GIF do ExerciseDB (precisa de internet)
// 3) 2 fotos do Free Exercise DB alternando (dentro do app, offline)
// 4) instruções em texto
export default function Gif({ item, tamanho = "mini", versao = 0, onClick }: Props) {
  const propria = useMidia(item.midia, versao);
  const online = useOnline();
  const [erro, setErro] = useState(false);
  useEffect(() => setErro(false), [item.gif]);

  const usarPropria = !!item.midia && !!propria;
  const usarApi = !usarPropria && !!item.gif && online && !erro;
  const usarFotos = !usarPropria && !usarApi && !!item.fotos;
  const src = usarPropria ? propria! : usarApi ? urlGif(item.gif!) : null;

  const selo = usarPropria || usarFotos ? "offline" : usarApi ? "online" : null;

  return (
    <button type="button" className={`gif ${tamanho} ${src || usarFotos ? "" : "texto"}`} onClick={onClick} aria-label="Ver como faz">
      {src ? (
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
