"use client";

import { MuscleMap } from "js-rich-body-highlighter/react";
import { REGISTRO, destaques, corpo } from "@/lib/mapaMuscular";
import { Grupo } from "@/lib/tipos";

type Props = { series: Partial<Record<Grupo, number>>; cor: string; escuro: boolean; lado: "front" | "back" };

// Ilustração feminina da js-rich-body-highlighter (licença MIT), pintada com a cor do app
export default function CorpoFeminino({ series, cor, escuro, lado }: Props) {
  return (
    <MuscleMap
      className="corpo-feminino"
      gender="female"
      view={lado}
      theme={escuro ? "dark" : "light"}
      bodySrc={corpo(escuro)}
      registry={REGISTRO}
      highlights={destaques(series, cor)}
      color={cor}
      blendMode={escuro ? "screen" : "multiply"}
      hoverHighlight={false}
    />
  );
}
