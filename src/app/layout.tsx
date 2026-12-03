import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { LOGO_SRC } from "@/lib/constants/assets";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "E2C Hauts-de-Seine · CRM Stages & Orientation",
  description:
    "CRM pour l'École de la Deuxième Chance des Hauts-de-Seine : import UP2C, suivi individuel des stages, tableau croisé dynamique et analyse des domaines préférés.",
  icons: {
    icon: LOGO_SRC,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF8F5] text-[#1E1B18] selection:bg-[#E85C2A]/15 selection:text-[#1E1B18]">
        {children}
      </body>
    </html>
  );
}
