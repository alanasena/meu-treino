"use client";

import { useRef, useState } from "react";
import { Dados } from "@/lib/tipos";
import { useAjustes, Tema } from "@/lib/ajustes";
import { PALETA, corSegura } from "@/lib/cores";
import { falar, temVoz } from "@/lib/voz";
import { compartilharArquivo } from "@/lib/compartilhar";
import { gerarBackup, lerBackup } from "@/lib/backup";
import { hojeISO, mesDe } from "@/lib/armazenamento";
import { nomeDoMes } from "@/lib/evolucao";
import { IconeVoltar, IconeDocumento, IconeCompartilhar, IconeLua, IconeSom, IconeBrilho, IconeCheck } from "./Icones";

type Props = { dados: Dados; trocarDados: (d: Dados) => void; voltar: () => void; abrirAssistente: () => void };

export default function Ajustes({ dados, trocarDados, voltar, abrirAssistente }: Props) {
  const [aj, mudar] = useAjustes();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const mes = mesDe(hojeISO());

  const fazer = async (nome: string, fn: () => Promise<string | void>) => {
    setOcupado(nome);
    setAviso(null);
    try {
      const msg = await fn();
      if (msg) setAviso(msg);
    } catch (e: any) {
      setAviso(e?.message || "Não deu certo. Tenta de novo.");
    } finally {
      setOcupado(null);
    }
  };

  const pdfFichas = () =>
    fazer("fichas", async () => {
      const { pdfDasFichas } = await import("@/lib/pdf");
      const r = await compartilharArquivo(await pdfDasFichas(dados), "Meu Treino - fichas.pdf", "Minhas fichas");
      if (r === "baixado") return "PDF baixado.";
    });

  const pdfMes = () =>
    fazer("mes", async () => {
      const { pdfDoMes } = await import("@/lib/pdf");
      const r = await compartilharArquivo(await pdfDoMes(dados, mes), `Meu Treino - ${nomeDoMes(mes)}.pdf`, "Relatório do mês");
      if (r === "baixado") return "PDF baixado.";
    });

  const backup = () =>
    fazer("backup", async () => {
      const r = await compartilharArquivo(await gerarBackup(dados), `Meu Treino backup ${hojeISO()}.json`, "Backup do Meu Treino");
      if (r === "compartilhado" || r === "baixado") return "Backup pronto! Guarda ele no Arquivos ou no Drive.";
    });

  const restaurar = (f: File) =>
    fazer("restaurar", async () => {
      if (!confirm("Restaurar esse backup? O que está no app agora vai ser trocado pelo que está no arquivo.")) return;
      trocarDados(await lerBackup(f));
      return "Backup restaurado!";
    });

  return (
    <section className="tela ajustes">
      <header className="barra-topo">
        <button className="icone-botao" onClick={voltar} aria-label="Voltar">
          <IconeVoltar size={20} />
        </button>
        <div className="barra-titulo"><strong>Ajustes</strong></div>
        <span style={{ width: 44 }} />
      </header>

      {aviso && <p className="aviso-ajustes" onClick={() => setAviso(null)}>{aviso}</p>}

      <h2 className="secao"><IconeLua size={16} /> Aparência</h2>
      <div className="card">
        <div className="segmento tres-opcoes">
          {(["claro", "escuro", "auto"] as Tema[]).map((t) => (
            <button key={t} className={aj.tema === t ? "on" : ""} onClick={() => mudar({ tema: t })}>
              {t === "claro" ? "Claro" : t === "escuro" ? "Escuro" : "Igual ao celular"}
            </button>
          ))}
        </div>
        <strong className="rotulo-cor">Cor de destaque</strong>
        <div className="paleta">
          {PALETA.map((c) => (
            <button key={c.hex} className={aj.cor.toLowerCase() === c.hex ? "on" : ""} onClick={() => mudar({ cor: c.hex })}>
              <span className="bolinha" style={{ background: c.hex }}>{aj.cor.toLowerCase() === c.hex && <IconeCheck size={18} />}</span>
              {c.nome}
            </button>
          ))}
          <button className={PALETA.some((c) => c.hex === aj.cor.toLowerCase()) ? "" : "on"}>
            <span className="bolinha outra" style={PALETA.some((c) => c.hex === aj.cor.toLowerCase()) ? undefined : { background: aj.cor }}>
              {!PALETA.some((c) => c.hex === aj.cor.toLowerCase()) && <IconeCheck size={18} />}
              <input type="color" value={aj.cor} onChange={(e) => mudar({ cor: corSegura(e.target.value) })} aria-label="Escolher outra cor" />
            </span>
            Outra
          </button>
        </div>
        <div className="previa-cor">
          <span className="botao limao">Botão</span>
          <span className="etiqueta limao">Etiqueta</span>
          <span className="bola ok"><IconeCheck size={14} /></span>
        </div>
      </div>

      <h2 className="secao"><IconeSom size={16} /> Voz no treino</h2>
      <div className="card">
        <label className="interruptor">
          <span>
            <strong>Falar quando o descanso acabar</strong>
            <small>Avisa "dez segundos" e qual é a próxima série. Funciona com fone também.</small>
          </span>
          <input type="checkbox" checked={aj.voz} onChange={(e) => mudar({ voz: e.target.checked })} />
          <i />
        </label>
        {temVoz() ? (
          <button className="botao claro" onClick={() => falar("Bora! Série 2 de 4. Você consegue!", true)}>Testar a voz</button>
        ) : (
          <p className="dica-pequena">Esse navegador não tem voz.</p>
        )}
        <p className="dica-pequena">Se não ouvir nada no iPhone, tira do modo silencioso.</p>
      </div>

      <h2 className="secao"><IconeBrilho size={16} /> Assistente</h2>
      <div className="card">
        <ChaveIA chave={aj.chaveIA} salvar={(c) => mudar({ chaveIA: c.trim(), modeloIA: "" })} />
        {aj.chaveIA && <button className="botao preto" onClick={abrirAssistente}>Abrir o assistente</button>}
      </div>

      <h2 className="secao"><IconeDocumento size={16} /> PDF e compartilhar</h2>
      <div className="card lista">
        <button className="linha-lista" onClick={pdfFichas} disabled={!!ocupado}>
          <div>
            <strong>{ocupado === "fichas" ? "Gerando…" : "Fichas de treino em PDF"}</strong>
            <span className="sub">Todos os dias, com séries, descanso e observações</span>
          </div>
          <IconeCompartilhar size={18} />
        </button>
        <button className="linha-lista" onClick={pdfMes} disabled={!!ocupado}>
          <div>
            <strong>{ocupado === "mes" ? "Gerando…" : `Relatório de ${nomeDoMes(mes)} em PDF`}</strong>
            <span className="sub">Números, recordes, treinos e medidas do mês</span>
          </div>
          <IconeCompartilhar size={18} />
        </button>
      </div>

      <h2 className="secao">Backup</h2>
      <div className="card">
        <p className="sub">
          Tudo fica salvo só no seu celular. Faz um backup de vez em quando (ou antes de trocar de celular) e guarda no Arquivos ou no Drive.
        </p>
        <button className="botao limao" onClick={backup} disabled={!!ocupado}>{ocupado === "backup" ? "Preparando…" : "Fazer backup agora"}</button>
        <button className="botao claro" onClick={() => arquivo.current?.click()} disabled={!!ocupado}>
          {ocupado === "restaurar" ? "Restaurando…" : "Restaurar um backup"}
        </button>
        <input
          ref={arquivo}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) restaurar(f);
          }}
        />
      </div>

      <p className="dica-pequena centro creditos">
        Meu Treino · GIFs: ExerciseDB · Fotos: Free Exercise DB (domínio público) · Assistente: Google Gemini
      </p>
    </section>
  );
}

function ChaveIA({ chave, salvar }: { chave: string; salvar: (c: string) => void }) {
  const [editando, setEditando] = useState(!chave);
  const [valor, setValor] = useState("");

  if (chave && !editando)
    return (
      <div className="chave-ok">
        <span>
          <strong>Chave do Gemini conectada</strong>
          <small>termina em …{chave.slice(-4)}</small>
        </span>
        <button className="link" onClick={() => setEditando(true)}>Trocar</button>
        <button className="link apagado" onClick={() => confirm("Tirar a chave do Gemini?") && salvar("")}>Tirar</button>
      </div>
    );

  return (
    <div className="chave-form">
      <p className="sub">O assistente usa o Gemini, do Google, que tem um plano grátis. Você só precisa de uma chave:</p>
      <ol className="passos-chave">
        <li>Abre <b>aistudio.google.com/apikey</b> e entra com sua conta Google.</li>
        <li>Toca em <b>Create API key</b> (Criar chave) e copia.</li>
        <li>Cola aqui embaixo e salva.</li>
      </ol>
      <input value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Cole a chave aqui" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <button className="botao limao" disabled={valor.trim().length < 20} onClick={() => { salvar(valor); setEditando(false); setValor(""); }}>
        Salvar chave
      </button>
      {chave && <button className="link centro" onClick={() => setEditando(false)}>Cancelar</button>}
      <p className="dica-pequena">A chave fica guardada só no seu celular e vai direto pro Google. Não compartilha ela com ninguém. No plano grátis, o Google pode usar as conversas pra melhorar os produtos dele.</p>
    </div>
  );
}
