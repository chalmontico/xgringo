"use client";

import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

// Grava a voz, transcreve no servidor e devolve o texto.
export default function BotaoVoz({ onTexto, onErro, desativado }: { onTexto: (t: string) => void; onErro: (m: string) => void; desativado?: boolean }) {
  const [gravando, setGravando] = useState(false);
  const [processando, setProcessando] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const partes = useRef<Blob[]>([]);

  async function iniciar() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      partes.current = [];
      mr.ondataavailable = (e) => { if (e.data.size) partes.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(partes.current, { type: mr.mimeType || "audio/mp4" });
        setProcessando(true);
        try {
          const { data: s } = await supabase.auth.getSession();
          const fd = new FormData();
          fd.append("audio", blob);
          const r = await fetch("/api/transcrever", { method: "POST", headers: { Authorization: `Bearer ${s.session?.access_token ?? ""}` }, body: fd });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || "Falha na transcrição.");
          if (j.texto) onTexto(j.texto); else onErro("Não entendi o áudio. Tente de novo.");
        } catch (e) {
          onErro(e instanceof Error ? e.message : "Falha na transcrição.");
        } finally {
          setProcessando(false);
        }
      };
      mr.start();
      rec.current = mr;
      setGravando(true);
    } catch {
      onErro("Não consegui acessar o microfone. Permita o acesso nas configurações do navegador.");
    }
  }
  function parar() { rec.current?.stop(); setGravando(false); }

  return (
    <button type="button" onClick={gravando ? parar : iniciar} disabled={processando || desativado} aria-label={gravando ? "Parar gravação" : "Falar com o xgringo"} className={gravando ? "voz gravando" : "voz"}>
      {processando ? "Transcrevendo..." : gravando ? "Parar" : "Falar"}
    </button>
  );
}
