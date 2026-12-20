import { createClient } from "@supabase/supabase-js";

export const PRECOS_GPT4O: [number, number] = [2.5, 10];

export function clienteDoUsuario(token: string) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
}

export async function chamarIA(sistema: string, usuario: string): Promise<{ json: Record<string, unknown>; ent: number; sai: number } | null> {
  if (!process.env.OPENAI_API_KEY) return null;
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: "gpt-4o", temperature: 0.3, response_format: { type: "json_object" }, messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }] }),
  });
  if (!r.ok) { console.error("xgringo IA:", await r.text()); return null; }
  const j = await r.json();
  try {
    return { json: JSON.parse(j.choices?.[0]?.message?.content ?? "{}"), ent: j.usage?.prompt_tokens ?? 0, sai: j.usage?.completion_tokens ?? 0 };
  } catch {
    return null;
  }
}

export const custo = (ent: number, sai: number) => (ent * PRECOS_GPT4O[0] + sai * PRECOS_GPT4O[1]) / 1e6;
