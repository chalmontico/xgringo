import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const maxDuration = 60;

const PRECOS: Record<string, [number, number]> = { "gpt-4o": [2.5, 10] };

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return Response.json({ error: "Entre na sua conta." }, { status: 401 });
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const { data: u } = await db.auth.getUser(token);
    if (!u.user) return Response.json({ error: "Sessão expirada. Entre de novo." }, { status: 401 });

    const { mensagem, historico } = await req.json();
    const texto = String(mensagem ?? "").trim().slice(0, 4000);
    if (!texto) return Response.json({ error: "Escreva uma mensagem." }, { status: 400 });

    const { data: emp } = await db.from("empresas").select("id,nome,site,idioma,moeda,plano,modo,pausada,configuracao,perfil").limit(1).maybeSingle();
    if (!emp) return Response.json({ error: "Crie a sua empresa primeiro." }, { status: 400 });
    if (emp.pausada) return Response.json({ error: "O xgringo está pausado para a sua empresa." }, { status: 409 });
    if (!process.env.OPENAI_API_KEY) return Response.json({ error: "O xgringo ainda está sendo ligado. Tente de novo em breve." }, { status: 503 });

    const { count } = await db.from("oportunidades").select("id", { count: "exact", head: true });
    const sistema = `Você é o xgringo, o diretor comercial de IA da empresa "${emp.nome}". Responda em ${emp.idioma}, de forma direta e prática.
Seu papel: conhecer a empresa, ajudar o dono a definir produto, preço, cliente ideal, regiões e metas, e propor a estratégia comercial.
REGRAS: nunca prometa faturamento ou resultado; nunca invente números, clientes ou oportunidades; hoje você ainda NÃO envia mensagens nem contata ninguém, então diga isso se pedirem; só proponha textos e planos para o dono aprovar; respeite LGPD, GDPR, CAN-SPAM e TCPA, fontes públicas e APIs oficiais.
Dados reais da empresa: plano ${emp.plano}, modo ${emp.modo}, ${count ?? 0} oportunidades registradas, site: ${emp.site ?? "não informado"}, configuração: ${JSON.stringify(emp.configuracao)}.\nPERFIL CONFIRMADO da empresa (fonte de verdade): ${JSON.stringify(emp.perfil).slice(0, 12000)}
Se faltar informação para ajudar, faça no máximo 2 perguntas curtas.`;

    const hist = Array.isArray(historico) ? historico.slice(-10).map((m: { role: string; content: string }) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 4000) })) : [];
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: "gpt-4o", temperature: 0.5, messages: [{ role: "system", content: sistema }, ...hist, { role: "user", content: texto }] }),
    });
    if (!r.ok) { console.error("xgringo IA:", await r.text()); return Response.json({ error: "Não consegui responder agora. Tente de novo." }, { status: 502 }); }
    const j = await r.json();
    const uso = j.usage ?? {};
    const [pe, ps] = PRECOS["gpt-4o"];
    await db.from("uso_ia").insert({ empresa_id: emp.id, agente: "diretor", modelo: "gpt-4o", tokens_entrada: uso.prompt_tokens ?? 0, tokens_saida: uso.completion_tokens ?? 0, custo_usd: ((uso.prompt_tokens ?? 0) * pe + (uso.completion_tokens ?? 0) * ps) / 1e6 });
    return Response.json({ resposta: String(j.choices?.[0]?.message?.content ?? "").trim() });
  } catch (e) {
    console.error("xgringo chat:", e);
    return Response.json({ error: "Erro inesperado." }, { status: 500 });
  }
}
