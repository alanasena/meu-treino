import type { Metadata, Viewport } from "next";
import "@fontsource-variable/urbanist";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meu Treino",
  description: "Meu treino, minhas cargas e minha constância",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Meu Treino", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png?v=2", apple: "/apple-touch-icon.png?v=2" },
};

export const viewport: Viewport = {
  themeColor: "#f2f2ec",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* aplica o tema antes de desenhar a tela, pra não piscar */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var a=JSON.parse(localStorage.getItem("meu-treino-ajustes")||"{}"),t=a.tema||"claro",e=t==="escuro"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches),r=document.documentElement;r.dataset.tema=e?"escuro":"claro";if(a.cor&&/^#[0-9a-f]{6}$/i.test(a.cor))r.style.setProperty("--limao",a.cor);}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
