"use client";

import { useState } from "react";
import { Dados } from "@/lib/tipos";
import { hojeISO, mesDe, premioDoMes } from "@/lib/armazenamento";
import { treinosNoMes } from "@/lib/conquistas";
import { salvarMidia, apagarMidia, prepararArquivo, pedirArmazenamentoPersistente, useMidia } from "@/lib/midia";
import { IconeImagem, IconeTrofeu, IconeLixo, IconeBaixo, IconeLapis } from "./Icones";
import { useAberto } from "@/lib/abertos";

type Props = { dados: Dados; atualizar: (fn: (d: Dados) => Dados) => void; compacto?: boolean };

const nomeMes = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "long" });
};

// Card grandão do prêmio do mês, com foto, nome e progresso
export default function PremioMes({ dados, atualizar }: Props) {
  const mes = mesDe(hojeISO());
  const premio = premioDoMes(dados, mes);
  const feitos = treinosNoMes(dados, mes);
  const faltam = Math.max(0, premio.meta - feitos);
  const pct = Math.min(1, feitos / Math.max(premio.meta, 1));
  const foto = useMidia(premio.foto);
  const [editando, setEditando] = useState(false);
  const [aberto, alternar] = useAberto("premio");
  const batida = faltam === 0;

  const R = 46;
  const VOLTA = 2 * Math.PI * R;

  if (!premio.nome && !editando) {
    return (
      <button className="card premio vazio" onClick={() => setEditando(true)}>
        <span className="premio-vazio-icone"><IconeTrofeu size={28} /></span>
        <strong>Qual é o seu prêmio de {nomeMes(mes)}?</strong>
        <span className="sub">Coloca a foto e o nome do que você vai ganhar se bater {premio.meta} treinos no mês.</span>
        <span className="botao limao">Definir prêmio</span>
      </button>
    );
  }

  const falta = batida ? "Meta batida! Hora de cobrar seu prêmio" : faltam === 1 ? "Falta só 1 treino!" : `Faltam ${faltam} treinos`;

  return (
    <>
      {!aberto ? (
        // fechadinho: foto pequena, nome e o "X de 18" bem grande
        <button className={`card premio mini ${batida ? "batida" : ""}`} onClick={alternar}>
          <span className="premio-mini-foto">
            {foto ? <img src={foto} alt="" /> : <IconeTrofeu size={22} />}
          </span>
          <span className="premio-mini-texto">
            <small>Prêmio de {nomeMes(mes)}</small>
            <strong>{premio.nome}</strong>
            <span className="premio-mini-barra"><i style={{ width: `${pct * 100}%` }} /></span>
            <em>{falta}</em>
          </span>
          <span className="premio-mini-num">
            <strong>{feitos}</strong>
            <small>de {premio.meta}</small>
          </span>
          <span className="seta-retratil"><IconeBaixo size={16} /></span>
        </button>
      ) : (
        <div className={`card premio ${batida ? "batida" : ""}`} role="button" onClick={alternar}>
          <div className="premio-foto">
            {foto ? <img src={foto} alt="" /> : <span className="premio-sem-foto"><IconeImagem size={30} /></span>}
            <span className="etiqueta limao premio-etiqueta"><IconeTrofeu size={13} /> Prêmio de {nomeMes(mes)}</span>
            <button className="premio-editar" onClick={(e) => { e.stopPropagation(); setEditando(true); }}>
              <IconeLapis size={14} /> Editar
            </button>
          </div>
          <div className="premio-corpo">
            <div className="premio-anel">
              <svg viewBox="0 0 110 110">
                <circle cx="55" cy="55" r={R} className="premio-trilho" />
                <circle cx="55" cy="55" r={R} className="premio-progresso" strokeDasharray={VOLTA} strokeDashoffset={VOLTA * (1 - pct)} />
              </svg>
              <span>
                <strong>{feitos}</strong>
                <small>de {premio.meta}</small>
              </span>
            </div>
            <div className="premio-texto">
              <strong className="premio-nome">{premio.nome}</strong>
              <span className="premio-falta">{falta}</span>
            </div>
            <span className="seta-retratil aberta"><IconeBaixo size={16} /></span>
          </div>
        </div>
      )}
      {editando && <EditarPremio dados={dados} atualizar={atualizar} mes={mes} fechar={() => setEditando(false)} />}
    </>
  );
}

function EditarPremio({ dados, atualizar, mes, fechar }: Props & { mes: string; fechar: () => void }) {
  const atual = premioDoMes(dados, mes);
  const [nome, setNome] = useState(atual.nome);
  const [meta, setMeta] = useState(String(atual.meta));
  const [fotoChave, setFotoChave] = useState<string | undefined>(atual.foto);
  const [salvando, setSalvando] = useState(false);
  const foto = useMidia(fotoChave);

  const escolher = async (arquivo?: File) => {
    if (!arquivo) return;
    setSalvando(true);
    try {
      const chave = `premio-${mes}-${Date.now()}`;
      await salvarMidia(chave, await prepararArquivo(arquivo));
      pedirArmazenamentoPersistente();
      if (fotoChave && fotoChave !== atual.foto) await apagarMidia(fotoChave).catch(() => {});
      setFotoChave(chave);
    } finally {
      setSalvando(false);
    }
  };

  const salvar = () => {
    if (atual.foto && atual.foto !== fotoChave) apagarMidia(atual.foto).catch(() => {});
    atualizar((d) => {
      d.premios[mes] = { nome: nome.trim() || "Meu prêmio", meta: Math.max(1, Number(meta) || 1), foto: fotoChave };
      return d;
    });
    fechar();
  };

  return (
    <div className="fundo-folha" onClick={fechar}>
      <div className="folha" onClick={(e) => e.stopPropagation()}>
        <div className="folha-alca" />
        <div className="folha-topo">
          <strong>Prêmio de {nomeMes(mes)}</strong>
          <button className="link" onClick={fechar}>Fechar</button>
        </div>

        <label className="premio-foto editar">
          {foto ? <img src={foto} alt="" /> : <span className="premio-sem-foto"><IconeImagem size={34} /><small>{salvando ? "Salvando…" : "Toque pra escolher a foto"}</small></span>}
          <input type="file" accept="image/*" hidden onChange={(e) => escolher(e.target.files?.[0])} />
        </label>
        {fotoChave && (
          <button className="link apagado" onClick={() => setFotoChave(undefined)}>
            <IconeLixo size={14} /> Tirar foto
          </button>
        )}

        <div className="campos">
          <label>O que você vai ganhar<input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: conjunto de academia novo" /></label>
          <label>Meta de treinos no mês<input inputMode="numeric" value={meta} onChange={(e) => setMeta(e.target.value)} /></label>
        </div>
        <button className="botao limao grande" onClick={salvar}>Salvar prêmio</button>
        <p className="dica-pequena centro">Todo mês você pode trocar o prêmio e a foto.</p>
      </div>
    </div>
  );
}
