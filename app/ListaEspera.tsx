"use client";

import { useState } from "react";

export default function ListaEspera() {
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "erro">("idle");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEstado("enviando");
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const r = await fetch(`${url}/rest/v1/lista_espera`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: chave ?? "", Authorization: `Bearer ${chave ?? ""}`, Prefer: "return=minimal" },
        body: JSON.stringify({
          nome: String(f.get("nome") ?? "").trim(),
          email: String(f.get("email") ?? "").trim(),
          empresa: String(f.get("empresa") ?? "").trim() || null,
          mensagem: String(f.get("mensagem") ?? "").trim() || null,
        }),
      });
      setEstado(r.ok ? "ok" : "erro");
    } catch {
      setEstado("erro");
    }
  }

  if (estado === "ok") {
    return <p className="espera-ok">Recebemos o seu pedido. Falaremos com você em breve.</p>;
  }

  return (
    <form className="espera" onSubmit={enviar}>
      <input name="nome" placeholder="Seu nome" required minLength={2} maxLength={120} />
      <input name="email" type="email" placeholder="Seu e-mail" required maxLength={200} />
      <input name="empresa" placeholder="Sua empresa (opcional)" maxLength={160} />
      <textarea name="mensagem" placeholder="O que você quer vender e para quem? (opcional)" rows={3} maxLength={1000} />
      <button className="btn" type="submit" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando..." : "Entrar na lista de espera"}</button>
      {estado === "erro" && <p className="espera-erro">Não consegui enviar agora. Tente de novo ou fale com a gente pelo WhatsApp.</p>}
    </form>
  );
}
