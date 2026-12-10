"use client";

import { useEffect, useState } from "react";
import { carregar, salvar, hojeISO, treinoDoDia, ultimaVez, novoId, mesDe } from "@/lib/armazenamento";
import { Dados, Registro } from "@/lib/tipos";
import { carregarCatalogo, melhorGif, limparCatalogoAntigo } from "@/lib/catalogo";
import { INSTRUCOES } from "@/lib/treinoPadrao";
import { FOTOS } from "@/lib/fotos";
import { demoPeloNome } from "@/lib/demonstracoes";
import Inicio from "@/components/Inicio";
import Treinando, { Resumo } from "@/components/Treinando";
import Calendario from "@/components/Calendario";
import MeusTreinos from "@/components/MeusTreinos";
import Conquistas from "@/components/Conquistas";
import Evolucao from "@/components/Evolucao";
import { calcularMedalhas } from "@/lib/conquistas";
import { sugerirCarga, seriesRapido, fmtKg } from "@/lib/inteligente";
import Ajustes from "@/components/Ajustes";
import Assistente from "@/components/Assistente";
import { aplicarTema, lerAjustes } from "@/lib/ajustes";
import RegistrarOffline from "@/components/RegistrarOffline";
import { IconeHalter, IconeCalendario, IconeLista, IconeTrofeu, IconeGrafico } from "@/components/Icones";

const POSTERIOR_ANTIGO =
  "Em pé, apoie o calcanhar à frente com a ponta do pé pra cima. Leve o quadril pra trás com a coluna reta até sentir alongar atrás da coxa e volte.";

const TRICEPS_ANTIGO =
  "Halter seguro com as duas mãos atrás da cabeça. Estique os braços pra cima mantendo os cotovelos apontados pra frente e volte.";

type Aba = "inicio" | "treino" | "constancia" | "evolucao" | "conquistas" | "meus" | "ajustes" | "assistente";

export default function Home() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [aba, setAba] = useState<Aba>("inicio");
  const [resumo, setResumo] = useState<Registro | null>(null);

  useEffect(() => {
    const d = carregar();
    // fichas salvas antes desta versão ganham as instruções em texto
    for (const t of d.treinos) {
      for (const x of [...t.exercicios, ...t.mobilidade]) {
        x.instrucoes ??= INSTRUCOES[x.nome] ?? "";
        x.fotos ??= FOTOS[x.nome];
        // ilustrações novas (início e fim), ligadas pelo nome exato da ficha
        if (x.demo === undefined) x.demo = demoPeloNome(x.nome)?.id;
        // mobilidade de posterior trocou de variação: texto antigo vira o novo
        if (x.nome === "Mobilidade dinâmica de posterior" && x.instrucoes === POSTERIOR_ANTIGO) x.instrucoes = INSTRUCOES[x.nome];
        // tríceps francês é feito na polia: texto antigo (com halter) vira o novo
        if (x.nome === "Tríceps francês" && x.instrucoes === TRICEPS_ANTIGO) x.instrucoes = INSTRUCOES[x.nome];
      }
    }
    // prêmio antigo (só texto) vira o prêmio do mês atual
    if (!Object.keys(d.premios).length && d.premioMes) {
      d.premios[mesDe(hojeISO())] = { nome: d.premioMes, meta: d.metaMes || 18 };
    }
    setDados(d);
    salvar(d);
    limparCatalogoAntigo();

    // Acha o GIF de cada item UMA vez e guarda só o ID. Depois disso o app não
    // chama mais a API pra esses itens. Se a API estiver fora, tenta na próxima vez.
    const pendentes = d.treinos.flatMap((t) => [...t.exercicios, ...t.mobilidade]).filter((x) => !x.demo && !x.gif && !x.semGif && x.busca);
    if (pendentes.length) {
      carregarCatalogo()
        .then((lista) =>
          setDados((atual) => {
            if (!atual) return atual;
            const novo = structuredClone(atual);
            for (const t of novo.treinos) {
              for (const x of [...t.exercicios, ...t.mobilidade]) {
                if (x.demo || x.gif || x.semGif || !x.busca) continue;
                const achado = melhorGif(lista, x.busca);
                if (achado) x.gif = achado.id;
                else x.semGif = true; // mostra as instruções em texto
              }
            }
            salvar(novo);
            return novo;
          })
        )
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [aba]);

  // tema claro/escuro (e acompanha o celular no modo automático)
  useEffect(() => {
    aplicarTema(lerAjustes().tema, lerAjustes().cor);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const mudou = () => aplicarTema(lerAjustes().tema);
    mq.addEventListener?.("change", mudou);
    return () => mq.removeEventListener?.("change", mudou);
  }, []);

  const atualizar = (fn: (d: Dados) => Dados) => {
    setDados((atual) => {
      if (!atual) return atual;
      const novo = fn(structuredClone(atual));
      salvar(novo);
      return novo;
    });
  };

  if (!dados) return null;

  if (resumo) {
    const novas = calcularMedalhas(dados).filter((m) => m.ganha && !dados.medalhasVistas.includes(m.id));
    return (
      <main className="app">
        <Resumo
          registro={resumo}
          dados={dados}
          novas={novas}
          sair={() => {
            atualizar((d) => ({ ...d, medalhasVistas: [...d.medalhasVistas, ...novas.map((m) => m.id)] }));
            setResumo(null);
            setAba("inicio");
          }}
        />
      </main>
    );
  }

  const comecar = (diaId: string, rapido = false) => {
    atualizar((d) => {
      const t = treinoDoDia(d, diaId)!;
      const series: Record<string, { kg: string; reps: string; feita: boolean }[]> = {};
      for (const e of t.exercicios) {
        const antes = ultimaVez(d, e.id);
        const sug = sugerirCarga(d, e);
        // se a sugestão é subir ou baixar, já preenche com o peso sugerido
        const kgSug = sug.kg && (sug.tipo === "subir" || sug.tipo === "baixar") ? fmtKg(sug.kg) : null;
        series[e.id] = Array.from({ length: rapido ? seriesRapido(e) : e.series }, (_, i) => ({
          kg: kgSug ?? antes?.[i]?.kg ?? antes?.[antes.length - 1]?.kg ?? "",
          reps: "",
          feita: false,
        }));
      }
      d.ativo = {
        id: novoId("r"),
        data: hojeISO(),
        diaId,
        nome: `${t.dia} · ${t.foco}`,
        inicio: Date.now(),
        mobilidadeFeita: false,
        cardioFeito: false,
        series,
        modo: rapido ? "rapido" : "normal",
      };
      return d;
    });
    setAba("treino");
  };

  return (
    <main className="app">
      {aba === "inicio" && (
        <Inicio
          dados={dados}
          atualizar={atualizar}
          comecar={comecar}
          continuar={() => setAba("treino")}
          abrir={(t) => setAba(t)}
        />
      )}
      {aba === "ajustes" && (
        <Ajustes
          dados={dados}
          trocarDados={(d) => {
            salvar(d);
            setDados(d);
          }}
          voltar={() => setAba("inicio")}
          abrirAssistente={() => setAba("assistente")}
        />
      )}
      {aba === "assistente" && <Assistente dados={dados} voltar={() => setAba("inicio")} abrirAjustes={() => setAba("ajustes")} />}
      {aba === "treino" && dados.ativo && (
        <Treinando dados={dados} atualizar={atualizar} sair={() => setAba("inicio")} terminou={setResumo} />
      )}
      {aba === "treino" && !dados.ativo && (
        <Inicio dados={dados} atualizar={atualizar} comecar={comecar} continuar={() => setAba("treino")} abrir={(t) => setAba(t)} />
      )}
      {aba === "constancia" && <Calendario dados={dados} atualizar={atualizar} />}
      {aba === "evolucao" && <Evolucao dados={dados} atualizar={atualizar} />}
      {aba === "conquistas" && <Conquistas dados={dados} atualizar={atualizar} />}
      {aba === "meus" && <MeusTreinos dados={dados} atualizar={atualizar} />}
      <RegistrarOffline />

      {aba !== "treino" && aba !== "ajustes" && aba !== "assistente" && (
        <nav className="abas">
          <button className={aba === "inicio" ? "on" : ""} onClick={() => setAba("inicio")}>
            <IconeHalter size={22} />
            <span>Treino</span>
          </button>
          <button className={aba === "constancia" ? "on" : ""} onClick={() => setAba("constancia")}>
            <IconeCalendario size={22} />
            <span>Constância</span>
          </button>
          <button className={aba === "evolucao" ? "on" : ""} onClick={() => setAba("evolucao")}>
            <IconeGrafico size={22} />
            <span>Evolução</span>
          </button>
          <button className={aba === "conquistas" ? "on" : ""} onClick={() => setAba("conquistas")}>
            <IconeTrofeu size={22} />
            <span>Conquistas</span>
          </button>
          <button className={aba === "meus" ? "on" : ""} onClick={() => setAba("meus")}>
            <IconeLista size={22} />
            <span>Treinos</span>
          </button>
        </nav>
      )}
    </main>
  );
}
