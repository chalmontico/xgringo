"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Entrar() {
  const router = useRouter();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setCarregando(true);
    try {
      if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: `${window.location.origin}/app` } });
        if (error) throw error;
        if (!data.session) { setMsg("Enviamos um link de confirmação para o seu e-mail. Abra-o para entrar."); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      }
      router.push("/app");
    } catch (err) {
      const t = err instanceof Error ? err.message : "";
      setMsg(/invalid login/i.test(t) ? "E-mail ou senha incorretos." : /already/i.test(t) ? "Este e-mail já tem conta. Use Entrar." : t || "Não consegui agora. Tente de novo.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="wrap" style={{ maxWidth: 440 }}>
      <header className="nav"><a href="/" className="logo"><b>x</b>gringo</a></header>
      <h1 style={{ fontSize: 34, marginTop: 36 }}>{modo === "entrar" ? "Entrar" : "Criar conta"}</h1>
      <form className="form" onSubmit={enviar}>
        <input type="email" placeholder="Seu e-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Senha (mínimo 8 caracteres)" value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={8} />
        <button className="btn" disabled={carregando}>{carregando ? "Aguarde..." : modo === "entrar" ? "Entrar" : "Criar conta"}</button>
        {msg && <p className="msg">{msg}</p>}
      </form>
      <p className="sub" style={{ marginTop: 20 }}>
        {modo === "entrar" ? "Ainda não tem conta? " : "Já tem conta? "}
        <a style={{ textDecoration: "underline", cursor: "pointer" }} onClick={() => { setModo(modo === "entrar" ? "criar" : "entrar"); setMsg(""); }}>{modo === "entrar" ? "Criar conta" : "Entrar"}</a>
      </p>
    </main>
  );
}
