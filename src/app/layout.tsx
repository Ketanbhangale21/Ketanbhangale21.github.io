import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { profile } from "@/content/site";
import { Footer } from "@/components/Footer";
import { Guide } from "@/components/Guide";
import { Header } from "@/components/Header";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const text = Geist({ variable: "--font-text", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://ketanbhangale21.github.io"),
  title: { default: `${profile.name} · ${profile.title}`, template: `%s · ${profile.name}` },
  description: profile.intro,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${text.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <Guide />
      </body>
    </html>
  );
}
