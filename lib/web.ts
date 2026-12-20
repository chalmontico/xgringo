import dns from "node:dns/promises";
import net from "node:net";

// Leitura segura de páginas públicas: só https, sem endereços internos, poucos redirecionamentos, tamanho limitado.
function ipPrivado(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const x = ip.toLowerCase();
  return x === "::1" || x === "::" || x.startsWith("fc") || x.startsWith("fd") || x.startsWith("fe80") || x.startsWith("::ffff:");
}

async function urlSegura(u: URL): Promise<boolean> {
  if (u.protocol !== "https:") return false;
  if (u.port && u.port !== "443") return false;
  const host = u.hostname;
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal")) return false;
  if (net.isIP(host)) return !ipPrivado(host);
  try {
    const ips = await dns.lookup(host, { all: true });
    return ips.length > 0 && ips.every((i) => !ipPrivado(i.address));
  } catch {
    return false;
  }
}

export function normalizarSite(entrada: string): URL | null {
  let t = entrada.trim();
  if (!t) return null;
  if (!/^https?:\/\//i.test(t)) t = "https://" + t;
  try {
    const u = new URL(t);
    u.protocol = "https:";
    u.hash = "";
    return u;
  } catch {
    return null;
  }
}

async function baixar(u: URL, limite = 600_000): Promise<string | null> {
  let atual = u;
  for (let i = 0; i < 4; i++) {
    if (!(await urlSegura(atual))) return null;
    const r = await fetch(atual, { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "user-agent": "xgringo-leitor/1.0 (+https://xgringo.vercel.app)", accept: "text/html" } });
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get("location");
      if (!loc) return null;
      atual = new URL(loc, atual);
      continue;
    }
    if (!r.ok) return null;
    const tipo = r.headers.get("content-type") ?? "";
    if (!/text\/html|text\/plain|application\/xhtml/i.test(tipo)) return null;
    const corpo = await r.text();
    return corpo.slice(0, limite);
  }
  return null;
}

function paraTexto(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const PALAVRAS = ["sobre", "about", "quem-somos", "empresa", "produto", "product", "servic", "service", "solucoes", "solucao", "solution", "preco", "price", "pricing", "plano", "plan", "contato", "contact", "faq", "cliente", "case", "loja", "shop"];

export async function lerSite(entrada: string): Promise<{ paginas: { url: string; texto: string }[]; titulo: string } | null> {
  const base = normalizarSite(entrada);
  if (!base) return null;
  const home = await baixar(base);
  if (!home) return null;
  const titulo = (home.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  const paginas = [{ url: base.toString(), texto: paraTexto(home).slice(0, 9000) }];

  const links = new Set<string>();
  for (const m of home.matchAll(/href=["']([^"'#]+)["']/gi)) {
    try {
      const l = new URL(m[1], base);
      if (l.hostname.replace(/^www\./, "") !== base.hostname.replace(/^www\./, "")) continue;
      if (/\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|css|js)$/i.test(l.pathname)) continue;
      const caminho = l.pathname.toLowerCase();
      if (caminho === "/" || caminho === base.pathname.toLowerCase()) continue;
      if (PALAVRAS.some((p) => caminho.includes(p))) { l.hash = ""; l.search = ""; links.add(l.toString()); }
    } catch { /* link inválido */ }
  }
  for (const l of Array.from(links).slice(0, 5)) {
    const h = await baixar(new URL(l)).catch(() => null);
    if (h) paginas.push({ url: l, texto: paraTexto(h).slice(0, 6000) });
  }
  return { paginas, titulo };
}
