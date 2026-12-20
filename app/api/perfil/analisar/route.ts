import { lerSite, normalizarSite } from "@/lib/web";
import { chamarIA, clienteDoUsuario, custo } from "@/lib/perfil";

export const runtime = "nodejs";
export const maxDuration = 60;

const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return Response.json({ error: "Entre na sua conta." }, { status: 401 });
    const db = clienteDoUsuario(token);
    const { data: u } = await db.auth.getUser(token);
    if (!u.user) return Response.json({ error: "Sessão expirada." }, { status: 401 });
    const { data: emp } = await db.from("empresas").select("id,nome").limit(1).maybeSingle();
    if (!emp) return Response.json({ error: "Crie a empresa primeiro." }, { status: 400 });

    const b = await req.json();
    const site = normalizarSite(s(b.site, 300));
    if (!site) return Response.json({ error: "Informe o endereço do site, por exemplo suaempresa.com." }, { status: 400 });
    const extras = {
      instagram: s(b.instagram), linkedin: s(b.linkedin), facebook: s(b.facebook), maps: s(b.maps),
      email: s(b.email), telefone: s(b.telefone), pais: s(b.pais, 80), idioma: s(b.idioma, 40),
      metas: s(b.metas, 600), restricoes: s(b.restricoes, 600), observacoes: s(b.observacoes, 1200),
    };

    const lido = await lerSite(site.toString());
    const sistema = `Você analisa o site público de uma empresa para montar o perfil comercial dela. Responda SOMENTE com JSON.
REGRAS: use apenas o que está no texto fornecido e nos dados do dono; NUNCA invente produtos, preços, clientes, números, prêmios ou contatos; o que não estiver claro fica vazio e entra em "lacunas" com a pergunta que o dono deve responder. Escreva em português do Brasil.
Formato: {"resumo":"o que a empresa é e faz, 2 a 3 frases","o_que_vende":["..."],"produtos":[{"nome":"","descricao":"","preco":""}],"diferenciais":["..."],"cliente_ideal":"","setores":["..."],"regioes":["..."],"idiomas":["..."],"moeda":"","tom_de_voz":"como a empresa se comunica","concorrentes":["..."],"contatos":{"email":"","telefone":"","endereco":""},"lacunas":["perguntas que faltam"]}`;
    const usuario = lido
      ? `Empresa: ${emp.nome}\nDados informados pelo dono: ${JSON.stringify(extras)}\n\nPÁGINAS LIDAS:\n` + lido.paginas.map((p) => `--- ${p.url}\n${p.texto}`).join("\n\n")
      : `Empresa: ${emp.nome}\nDados informados pelo dono: ${JSON.stringify(extras)}\n\nNão foi possível ler o site (${site.hostname}). Monte o perfil só com o que o dono informou e liste em "lacunas" tudo que falta.`;

    const ia = await chamarIA(sistema, usuario);
    if (!ia) return Response.json({ error: "Não consegui analisar agora. Tente de novo em instantes." }, { status: 502 });

    const perfil = { ...ia.json, redes: { instagram: extras.instagram, linkedin: extras.linkedin, facebook: extras.facebook, maps: extras.maps }, metas: extras.metas, restricoes: extras.restricoes, observacoes: extras.observacoes, site_lido: !!lido, paginas_lidas: lido?.paginas.map((p) => p.url) ?? [] };
    const contatos = { ...(ia.json.contatos as Record<string, string> | undefined) };
    if (extras.email && !contatos.email) contatos.email = extras.email;
    if (extras.telefone && !contatos.telefone) contatos.telefone = extras.telefone;
    (perfil as Record<string, unknown>).contatos = contatos;
    if (extras.pais) (perfil as Record<string, unknown>).pais = extras.pais;

    const { error } = await db.from("empresas").update({ site: site.toString(), perfil, perfil_status: "revisao" }).eq("id", emp.id);
    if (error) throw error;
    await db.from("uso_ia").insert({ empresa_id: emp.id, agente: "inteligencia_comercial", modelo: "gpt-4o", tokens_entrada: ia.ent, tokens_saida: ia.sai, custo_usd: custo(ia.ent, ia.sai) });
    await db.from("auditoria").insert({ empresa_id: emp.id, agente: "inteligencia_comercial", acao: "perfil_analisado", detalhes: { site: site.hostname, paginas: lido?.paginas.length ?? 0 } });
    return Response.json({ ok: true, lido: !!lido });
  } catch (e) {
    console.error("perfil analisar:", e);
    return Response.json({ error: "Erro inesperado." }, { status: 500 });
  }
}
