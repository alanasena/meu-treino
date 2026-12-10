"use client";

import { useEffect, useRef, useState } from "react";
import { Dados } from "@/lib/tipos";
import { perguntar, Mensagem, ERROS } from "@/lib/ia";
import { useAjustes } from "@/lib/ajustes";
import { IconeVoltar, IconeEnviar, IconeBrilho, IconeLixo } from "./Icones";

const CHAVE_CHAT = "meu-treino-chat";

const SUGESTOES = [
  "Como foi minha semana?",
  "Em qual exercício posso subir a carga?",
  "Monta um treino de 40 min pra hoje",
  "Tô travada no stiff, o que eu faço?",
  "Tô sem vontade de ir pra academia hoje 😩",
  "Quais músculos estão ficando pra trás?",
];

// negrito e listas simples
function Texto({ t }: { t: string }) {
  const linhas = t.split("\n");
  const negrito = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p.replace(/\*/g, "")}</span>));
  return (
    <>
      {linhas.map((l, i) => {
        const item = l.match(/^\s*([-*•]|\d+[.)])\s+(.*)/);
        if (item) return <p key={i} className="chat-item"><span>{/\d/.test(item[1]) ? item[1] : "•"}</span><span>{negrito(item[2])}</span></p>;
        if (/^#+\s/.test(l)) return <p key={i}><b>{l.replace(/^#+\s/, "")}</b></p>;
        return l.trim() ? <p key={i}>{negrito(l)}</p> : <br key={i} />;
      })}
    </>
  );
}

export default function Assistente({ dados, voltar, abrirAjustes }: { dados: Dados; voltar: () => void; abrirAjustes: () => void }) {
  const [aj] = useAjustes();
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setMsgs(JSON.parse(localStorage.getItem(CHAVE_CHAT) || "[]"));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_CHAT, JSON.stringify(msgs.slice(-40)));
    } catch {}
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, pensando]);

  const enviar = async (t: string) => {
    const pergunta = t.trim();
    if (!pergunta || pensando) return;
    const nova = [...msgs, { quem: "eu" as const, texto: pergunta }];
    setMsgs(nova);
    setTexto("");
    setErro(null);
    setPensando(true);
    try {
      // o texto vai aparecendo enquanto chega
      const resposta = await perguntar(dados, nova, (parcial) => {
        setPensando(false);
        setMsgs([...nova, { quem: "ia", texto: parcial }]);
      });
      setMsgs([...nova, { quem: "ia", texto: resposta }]);
    } catch (e: any) {
      setMsgs(nova);
      setErro(ERROS[e?.message] ?? ERROS.erro);
    } finally {
      setPensando(false);
    }
  };

  const semChave = !aj.chaveIA;

  return (
    <section className="tela assistente">
      <header className="barra-topo fixa">
        <button className="icone-botao" onClick={voltar} aria-label="Voltar">
          <IconeVoltar size={20} />
        </button>
        <div className="barra-titulo">
          <strong>Assistente</strong>
          <span>conhece seus treinos</span>
        </div>
        {msgs.length > 0 ? (
          <button className="icone-botao claro" aria-label="Apagar conversa" onClick={() => confirm("Apagar a conversa?") && setMsgs([])}>
            <IconeLixo size={17} />
          </button>
        ) : (
          <span style={{ width: 44 }} />
        )}
      </header>

      {semChave ? (
        <div className="card chat-vazio">
          <span className="chat-icone"><IconeBrilho size={28} /></span>
          <strong>Falta só conectar o Gemini</strong>
          <p className="sub">É grátis e leva 1 minutinho. Depois disso você pode perguntar qualquer coisa sobre seus treinos.</p>
          <button className="botao limao grande" onClick={abrirAjustes}>Conectar nos Ajustes</button>
        </div>
      ) : (
        <>
          {msgs.length === 0 && (
            <div className="card chat-vazio">
              <span className="chat-icone"><IconeBrilho size={28} /></span>
              <strong>Oi, Alana! No que eu te ajudo?</strong>
              <p className="sub">Eu vejo suas fichas, cargas, recordes e constância pra responder.</p>
            </div>
          )}

          <div className="chat">
            {msgs.map((m, i) => (
              <div key={i} className={`balao ${m.quem}`}>
                {m.quem === "ia" ? <Texto t={m.texto} /> : m.texto}
              </div>
            ))}
            {pensando && <div className="balao ia pensando"><i /><i /><i /></div>}
            {erro && <p className="chat-erro">{erro}{erro.includes("Ajustes") && <button className="link" onClick={abrirAjustes}>Abrir Ajustes</button>}</p>}
            <div ref={fim} />
          </div>

          {!pensando && (
            <div className="chips sugestoes">
              {(msgs.length ? SUGESTOES.slice(0, 3) : SUGESTOES).map((s) => (
                <button key={s} onClick={() => enviar(s)}>{s}</button>
              ))}
            </div>
          )}

          <form
            className="chat-campo"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
          >
            <textarea
              rows={1}
              value={texto}
              placeholder="Pergunte algo…"
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  enviar(texto);
                }
              }}
            />
            <button type="submit" className="enviar" disabled={!texto.trim() || pensando} aria-label="Enviar">
              <IconeEnviar size={20} />
            </button>
          </form>
        </>
      )}
    </section>
  );
}
