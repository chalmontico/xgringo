"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Onboarding from "./Onboarding";
import BotaoVoz from "@/components/BotaoVoz";

type Msg = { role: "user" | "assistant"; content: string };
type Emp = { id: string; nome: string; plano: string; modo: string; pausada: boolean; site: string | null; perfil: Record<string, unknown>; perfil_status: "pendente" | "revisao" | "liberado" };

const ETAPAS: [string, string[]][] = [
  ["Oportunidades", ["sinal", "prospect", "contatado", "respondeu", "reuniao", "proposta", "negociacao", "vendido", "perdido"]],
  ["Prospects", ["prospect", "contatado", "respondeu", "reuniao", "proposta", "negociacao", "vendido"]],
  ["Contatados", ["contatado", "respondeu", "reuniao", "proposta", "negociacao", "vendido"]],
  ["Respostas", ["respondeu", "reuniao", "proposta", "negociacao", "vendido"]],
  ["Reuniões", ["reuniao", "proposta", "negociacao", "vendido"]],
  ["Propostas", ["proposta", "negociacao", "vendido"]],
  ["Negociações", ["negociacao", "vendido"]],
  ["Vendas confirmadas", ["vendido"]],
];
const EQUIPE = ["Inteligência comercial", "Radar", "Prospecção ativa", "Reativação", "Follow-up", "Conversão", "Indicações", "Marketing", "Performance"];
const ATALHOS = [
  "Quero configurar minha empresa. Me faça as perguntas.",
  "Quem é o meu cliente ideal? Me ajude a definir.",
  "Monte uma estratégia comercial para os próximos 30 dias.",
];

export default function Painel() {
  const router = useRouter();
  const [pronto, setPronto] = useState(false);
  const [emp, setEmp] = useState<Emp | null>(null);
  const [nomeEmp, setNomeEmp] = useState("");
  const [erro, setErro] = useState("");
  const [contagens, setContagens] = useState<Record<string, number>>({});
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aba, setAba] = useState<"painel" | "conversa">("painel");
  const fim = useRef<HTMLDivElement>(null);

  async function carregar() {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) { router.replace("/entrar"); return; }
    const { data: e } = await supabase.from("empresas").select("id,nome,plano,modo,pausada,site,perfil,perfil_status").limit(1).maybeSingle();
    setEmp(e as Emp | null);
    if (e) {
      const { data: ops } = await supabase.from("oportunidades").select("etapa");
      const c: Record<string, number> = {};
      (ops ?? []).forEach((o: { etapa: string }) => { c[o.etapa] = (c[o.etapa] ?? 0) + 1; });
      setContagens(c);
    }
    setPronto(true);
  }
  useEffect(() => { carregar(); /* eslint-disable-next-line */ }, []);
  useEffect(() => { fim.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, enviando]);

  async function criarEmpresa(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    const { error } = await supabase.rpc("criar_empresa", { p_nome: nomeEmp });
    if (error) { setErro(error.message); return; }
    await carregar();
  }

  async function enviar(conteudo: string) {
    const t = conteudo.trim();
    if (!t || enviando) return;
    setErro(""); setTexto("");
    const hist = msgs;
    setMsgs([...hist, { role: "user", content: t }]);
    setEnviando(true);
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ mensagem: t, historico: hist }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.resposta) throw new Error(j.error || "Não consegui responder agora.");
      setMsgs((p) => [...p, { role: "assistant", content: j.resposta }]);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setEnviando(false);
    }
  }

  async function sair() { await supabase.auth.signOut(); router.replace("/entrar"); }

  if (!pronto) return <main className="wrap"><p className="sub" style={{ marginTop: 40 }}>Carregando...</p></main>;

  if (!emp) {
    return (
      <main className="wrap" style={{ maxWidth: 460 }}>
        <header className="nav"><a href="/" className="logo"><b>x</b>gringo</a><a onClick={sair} style={{ cursor: "pointer", fontSize: 14 }}>Sair</a></header>
        <h1 style={{ fontSize: 32, marginTop: 36 }}>Qual é a sua empresa?</h1>
        <p className="sub">O xgringo vai trabalhar para ela. Você ajusta o resto na conversa.</p>
        <form className="form" onSubmit={criarEmpresa}>
          <input placeholder="Nome da empresa" value={nomeEmp} onChange={(e) => setNomeEmp(e.target.value)} required minLength={2} maxLength={120} />
          <button className="btn">Continuar</button>
          {erro && <p className="msg">{erro}</p>}
        </form>
      </main>
    );
  }

  if (emp.perfil_status !== "liberado") {
    return (
      <main className="wrap">
        <header className="nav"><a href="/" className="logo"><b>x</b>gringo</a><a onClick={sair} style={{ cursor: "pointer", fontSize: 14 }}>Sair</a></header>
        <Onboarding key={emp.perfil_status} status={emp.perfil_status} perfilInicial={emp.perfil} siteInicial={emp.site ?? ""} onFim={carregar} />
      </main>
    );
  }
  const mat = (emp.perfil.materiais ?? {}) as { discurso?: string; apresentacao?: string[] };

  const painel = (
    <div>
      <div className="hero2">
        <p className="eyebrow">{emp.nome}</p>
        <h1 style={{ fontSize: 30, marginTop: 8 }}>Sua nova equipe comercial.</h1>
        <p className="sub">Plano {emp.plano}, modo {emp.modo}. Nada sai sem a sua aprovação.</p>
      </div>
      <div className="kpis">
        {ETAPAS.map(([r, et]) => (<div key={r} className="kpi"><b>{et.reduce((a, e) => a + (contagens[e] ?? 0), 0)}</b><span>{r}</span></div>))}
        <div className="kpi"><b>—</b><span>Receita atribuível</span></div>
        <div className="kpi"><b>—</b><span>Custo do mês</span></div>
      </div>
      <h2 style={{ fontSize: 20, marginTop: 30 }}>Minha equipe comercial</h2>
      <ul className="list" style={{ marginTop: 8 }}>
        {EQUIPE.map((n) => <li key={n}>{n} <span style={{ opacity: .6 }}>· pronta, aguardando o canal de envio</span></li>)}
      </ul>
      {mat.discurso && (<><h2 style={{ fontSize: 20, marginTop: 30 }}>Discurso comercial</h2><div className="mat">{mat.discurso}</div></>)}
      {mat.apresentacao && mat.apresentacao.length > 0 && (<><h2 style={{ fontSize: 20, marginTop: 24 }}>Apresentação</h2><ul className="list" style={{ marginTop: 8 }}>{mat.apresentacao.map((x) => <li key={x}>{x}</li>)}</ul></>)}
    </div>
  );

  const conversa = (
    <div className="chat">
      <h2 style={{ fontSize: 18 }}>Converse com o xgringo</h2>
      <div className="msgs">
        {msgs.length === 0 && <p className="sub">Comece contando sobre a sua empresa. Ele faz as perguntas.</p>}
        {msgs.map((m, i) => (<div key={i} className={m.role === "user" ? "m u" : "m a"}>{m.content}</div>))}
        {enviando && <p className="sub">xgringo está pensando...</p>}
        <div ref={fim} />
      </div>
      {erro && <p className="msg">{erro}</p>}
      <div className="atalhos">{ATALHOS.map((a) => <button key={a} onClick={() => enviar(a)} disabled={enviando}>{a}</button>)}</div>
      <form className="enviar" onSubmit={(e) => { e.preventDefault(); enviar(texto); }}>
        <BotaoVoz desativado={enviando} onTexto={(v) => enviar(v)} onErro={setErro} />
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva ou fale com o xgringo" />
        <button className="btn" disabled={enviando || !texto.trim()}>Enviar</button>
      </form>
    </div>
  );

  return (
    <main className="wrap">
      <header className="nav"><a href="/" className="logo"><b>x</b>gringo</a><a onClick={sair} style={{ cursor: "pointer", fontSize: 14 }}>Sair</a></header>
      <div className="abas">
        <button className={aba === "painel" ? "on" : ""} onClick={() => setAba("painel")}>Painel</button>
        <button className={aba === "conversa" ? "on" : ""} onClick={() => setAba("conversa")}>Conversa</button>
      </div>
      <div className="duas">
        <div className={aba === "painel" ? "" : "esconde"}>{painel}</div>
        <div className={aba === "conversa" ? "" : "esconde"}>{conversa}</div>
      </div>
    </main>
  );
}
