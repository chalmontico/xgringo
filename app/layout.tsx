import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "xgringo — sua nova equipe comercial",
  description: "Venda mais. Prospecte ativamente. Alcance novos mercados. O xgringo é uma equipe comercial de IA que trabalha com o seu controle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
