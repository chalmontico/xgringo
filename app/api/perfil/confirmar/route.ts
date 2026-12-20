import { chamarIA, clienteDoUsuario, custo } from "@/lib/perfil";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return Response.json({ error: "Entre na sua conta." }, { status: 401 });
    const db = clienteDoUsuario(token);
    const { data: u } = await db.auth.getUser(token);
    if (!u.user) return Response.json({ error: "Sessão expirada." }, { status: 401 });
    const { data: emp } = await db.from("empresas").select("id,nome,perfil").limit(1).maybeSingle();
    if (!emp) return Response.json({ error: "Empresa não encontrada." }, { status: 400 });

    const b = await req.json();
    const enviado = (b.perfil && typeof b.perfil === "object") ? (b.perfil as Record<string, unknown>) : null;
    if (!enviado) return Response.json({ error: "Perfil inválido." }, { status: 400 });
    const perfil = { ...(emp.perfil as Record<string, unknown>), ...enviado };
    delete (perfil as Record<string, unknown>).materiais;

    const sistema = `Você é o diretor comercial de IA da empresa. Com base no perfil CONFIRMADO pelo dono, prepare os materiais que a equipe comercial usará. Responda SOMENTE com JSON, em português do Brasil.
REGRAS: use apenas fatos do perfil; nunca invente clientes, números, prêmios ou resultados; nunca prometa faturamento; não use pressão nem urgência falsa; mensagens devem permitir descadastro e ser honestas sobre quem está falando.
Formato: {"discurso":"discurso comercial de 120 a 180 palavras, na voz da empresa","apresentacao":["8 a 10 tópicos de uma apresentação comercial"],"mensagens":[{"canal":"email|whatsapp|linkedin","objetivo":"primeira abordagem|follow-up|reativação","texto":"..."}],"objecoes":[{"objecao":"","resposta":""}],"perguntas_qualificacao":["..."],"regras_da_equipe":["limites e cuidados que a equipe deve seguir, incluindo as restrições do dono"]}`;
    const ia = await chamarIA(sistema, `Empresa: ${emp.nome}\nPERFIL CONFIRMADO:\n${JSON.stringify(perfil).slice(0, 14000)}`);
    if (!ia) return Response.json({ error: "Não consegui preparar os materiais agora. Tente de novo." }, { status: 502 });

    (perfil as Record<string, unknown>).materiais = ia.json;
    const { error } = await db.from("empresas").update({ perfil, perfil_status: "liberado" }).eq("id", emp.id);
    if (error) throw error;
    await db.from("uso_ia").insert({ empresa_id: emp.id, agente: "diretor", modelo: "gpt-4o", tokens_entrada: ia.ent, tokens_saida: ia.sai, custo_usd: custo(ia.ent, ia.sai) });
    await db.from("auditoria").insert({ empresa_id: emp.id, agente: "diretor", acao: "equipe_liberada", detalhes: {}, aprovado_por: u.user.id });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("perfil confirmar:", e);
    return Response.json({ error: "Erro inesperado." }, { status: 500 });
  }
}
