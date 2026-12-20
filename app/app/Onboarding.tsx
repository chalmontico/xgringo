"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

type Perfil = Record<string, unknown>;
type Props = { status: "pendente" | "revisao"; perfilInicial: Perfil; siteInicial: string; onFim: () => void };

const lista = (v: unknown) => (Array.isArray(v) ? v.map(String).join("\n") : "");
const dePara = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
const prodTxt = (v: unknown) => (Array.isArray(v) ? v.map((p: { nome?: string; descricao?: string; preco?: string }) => [p.nome, p.descricao, p.preco].map((x) => x ?? "").join(" | ")).join("\n") : "");
const txtProd = (t: string) => dePara(t).map((l) => { const [nome, descricao, preco] = l.split("|").map((x) => x.trim()); return { nome: nome ?? "", descricao: descricao ?? "", preco: preco ?? "" }; });

async function chamar(rota: string, corpo: unknown) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch(rota, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Não consegui agora. Tente de novo.");
  return j;
}

export default function Onboarding({ status, perfilInicial, siteInicial, onFim }: Props) {
  const [etapa, setEtapa] = useState<"dados" | "revisao">(status === "revisao" ? "revisao" : "dados");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [d, setD] = useState({ site: siteInicial, pais: "", idioma: "", instagram: "", linkedin: "", facebook: "", maps: "", email: "", telefone: "", metas: "", restricoes: "", observacoes: "" });
  const p = perfilInicial as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const [r, setR] = useState({
    resumo: String(p.resumo ?? ""), o_que_vende: lista(p.o_que_vende), produtos: prodTxt(p.produtos), diferenciais: lista(p.diferenciais),
    cliente_ideal: String(p.cliente_ideal ?? ""), setores: lista(p.setores), regioes: lista(p.regioes), idiomas: lista(p.idiomas),
    moeda: String(p.moeda ?? ""), tom_de_voz: String(p.tom_de_voz ?? ""), concorrentes: lista(p.concorrentes),
    email: String(p.contatos?.email ?? ""), telefone: String(p.contatos?.telefone ?? ""), endereco: String(p.contatos?.endereco ?? ""),
    metas: String(p.metas ?? ""), restricoes: String(p.restricoes ?? ""),
  });
  const lacunas: string[] = Array.isArray(p.lacunas) ? p.lacunas : [];

  async function analisar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado(true);
    try {
      await chamar("/api/perfil/analisar", d);
      onFim();
    } catch (err) { setErro(err instanceof Error ? err.message : "Erro."); } finally { setOcupado(false); }
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado(true);
    try {
      const perfil = {
        resumo: r.resumo, o_que_vende: dePara(r.o_que_vende), produtos: txtProd(r.produtos), diferenciais: dePara(r.diferenciais),
        cliente_ideal: r.cliente_ideal, setores: dePara(r.setores), regioes: dePara(r.regioes), idiomas: dePara(r.idiomas),
        moeda: r.moeda, tom_de_voz: r.tom_de_voz, concorrentes: dePara(r.concorrentes),
        contatos: { email: r.email, telefone: r.telefone, endereco: r.endereco }, metas: r.metas, restricoes: r.restricoes, lacunas: [],
      };
      await chamar("/api/perfil/confirmar", { perfil });
      onFim();
    } catch (err) { setErro(err instanceof Error ? err.message : "Erro."); } finally { setOcupado(false); }
  }

  const campo = (rotulo: string, chave: keyof typeof d, ph = "", longo = false) => (
    <label className="campo"><span>{rotulo}</span>
      {longo ? <textarea rows={3} value={d[chave]} placeholder={ph} onChange={(e) => setD({ ...d, [chave]: e.target.value })} /> : <input value={d[chave]} placeholder={ph} onChange={(e) => setD({ ...d, [chave]: e.target.value })} />}
    </label>
  );
  const rev = (rotulo: string, chave: keyof typeof r, dica = "", linhas = 2) => (
    <label className="campo"><span>{rotulo}{dica && <em> {dica}</em>}</span>
      <textarea rows={linhas} value={r[chave]} onChange={(e) => setR({ ...r, [chave]: e.target.value })} />
    </label>
  );

  if (etapa === "dados") {
    return (
      <form className="onb" onSubmit={analisar}>
        <p className="eyebrow">Passo 1 de 2</p>
        <h1 style={{ fontSize: 30, marginTop: 8 }}>Apresente a sua empresa ao xgringo.</h1>
        <p className="sub">Informe o site e os links que tiver. O xgringo lê o que é público, monta o perfil da empresa e mostra para você revisar. Quanto mais você preencher, melhor.</p>
        {campo("Site da empresa *", "site", "suaempresa.com")}
        <div className="duplo">{campo("País principal", "pais", "Brasil, Estados Unidos...")}{campo("Idioma principal", "idioma", "Português, Inglês...")}</div>
        <div className="duplo">{campo("Instagram", "instagram", "link do perfil")}{campo("LinkedIn", "linkedin", "link da empresa")}</div>
        <div className="duplo">{campo("Facebook", "facebook", "link da página")}{campo("Google Maps / Meu Negócio", "maps", "link do local")}</div>
        <div className="duplo">{campo("E-mail comercial", "email", "contato@...")}{campo("Telefone ou WhatsApp", "telefone", "+55...")}</div>
        {campo("Suas metas comerciais", "metas", "Ex.: fechar 10 clientes novos por mês nos EUA", true)}
        {campo("O que o xgringo nunca deve fazer ou dizer", "restricoes", "Ex.: não oferecer desconto, não contatar clientes atuais", true)}
        {campo("Mais alguma informação importante", "observacoes", "", true)}
        <p className="sub" style={{ fontSize: 13 }}>Redes sociais, e-mail e Google Meu Negócio entram só como endereço por enquanto. A conexão com e-mail e Google, com a sua autorização, vem depois.</p>
        <button className="btn" disabled={ocupado || !d.site.trim()}>{ocupado ? "Lendo o site, pode levar até 1 minuto..." : "Analisar a minha empresa"}</button>
        {erro && <p className="msg">{erro}</p>}
      </form>
    );
  }

  return (
    <form className="onb" onSubmit={confirmar}>
      <p className="eyebrow">Passo 2 de 2</p>
      <h1 style={{ fontSize: 30, marginTop: 8 }}>Confira o que o xgringo entendeu.</h1>
      <p className="sub">{p.site_lido === false ? "Não consegui ler o site, então preencha o que souber." : `Li ${Array.isArray(p.paginas_lidas) ? p.paginas_lidas.length : 0} página(s) do seu site.`} Corrija o que estiver errado. Quando você confirmar, o xgringo prepara o discurso e os materiais e libera a equipe comercial.</p>
      {lacunas.length > 0 && (<div className="aviso"><b>Não encontrei com clareza:</b><ul className="list">{lacunas.map((l) => <li key={l}>{l}</li>)}</ul></div>)}
      {rev("O que a empresa é e faz", "resumo", "", 3)}
      {rev("O que vende", "o_que_vende", "(um por linha)", 3)}
      {rev("Produtos e preços", "produtos", "(um por linha: nome | descrição | preço)", 4)}
      {rev("Diferenciais", "diferenciais", "(um por linha)", 3)}
      {rev("Cliente ideal", "cliente_ideal", "", 3)}
      <div className="duplo">{rev("Setores", "setores", "(um por linha)", 2)}{rev("Regiões onde vende", "regioes", "(um por linha)", 2)}</div>
      <div className="duplo">{rev("Idiomas", "idiomas", "(um por linha)", 2)}{rev("Moeda", "moeda", "", 2)}</div>
      {rev("Tom de voz", "tom_de_voz", "", 2)}
      {rev("Concorrentes", "concorrentes", "(um por linha)", 2)}
      <div className="duplo">{rev("E-mail comercial", "email", "", 1)}{rev("Telefone", "telefone", "", 1)}</div>
      {rev("Endereço", "endereco", "", 1)}
      {rev("Metas comerciais", "metas", "", 2)}
      {rev("O que o xgringo nunca deve fazer ou dizer", "restricoes", "", 2)}
      <div className="cta">
        <button className="btn" disabled={ocupado}>{ocupado ? "Preparando discurso e materiais..." : "Confirmar e liberar a equipe"}</button>
        <button type="button" className="btn ghost" disabled={ocupado} onClick={() => setEtapa("dados")}>Voltar</button>
      </div>
      {erro && <p className="msg">{erro}</p>}
    </form>
  );
}
