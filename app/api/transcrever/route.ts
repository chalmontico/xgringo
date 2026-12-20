import { clienteDoUsuario } from "@/lib/perfil";

export const runtime = "nodejs";
export const maxDuration = 60;

const usos = new Map<string, number[]>();

// Transcreve a voz de quem está logado em texto, para conversar com o xgringo falando.
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return Response.json({ error: "Entre na sua conta." }, { status: 401 });
  const db = clienteDoUsuario(token);
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return Response.json({ error: "Sessão expirada." }, { status: 401 });
  const { data: emp } = await db.from("empresas").select("id,idioma").limit(1).maybeSingle();
  if (!emp) return Response.json({ error: "Crie a empresa primeiro." }, { status: 400 });
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: "O xgringo ainda está sendo ligado." }, { status: 503 });

  const agora = Date.now();
  const recentes = (usos.get(u.user.id) ?? []).filter((t) => agora - t < 600_000);
  if (recentes.length >= 30) return Response.json({ error: "Muitos áudios em pouco tempo. Aguarde alguns minutos." }, { status: 429 });
  usos.set(u.user.id, [...recentes, agora]);

  const form = await req.formData();
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return Response.json({ error: "Áudio vazio." }, { status: 400 });
  if (audio.size > 20 * 1024 * 1024) return Response.json({ error: "Áudio grande demais." }, { status: 413 });

  const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
  const envio = new FormData();
  envio.append("file", audio, `voz.${ext}`);
  envio.append("model", "whisper-1");
  const r = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: envio });
  if (!r.ok) return Response.json({ error: "Não consegui transcrever o áudio." }, { status: 502 });
  const j = await r.json();
  return Response.json({ texto: String(j.text || "").trim() });
}
