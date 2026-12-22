import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI HUB — все нейросети в одном месте",
  description: "Единое пространство для общения с ИИ, поиска нейросетей и работы с AI-инструментами."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
