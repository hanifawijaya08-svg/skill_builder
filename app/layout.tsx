import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { PREVIEW_FONT_CLASSES } from "./fonts";

export const metadata: Metadata = { title: "Frontend Skill Builder", description: "Create, validate and export frontend agent skills." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={PREVIEW_FONT_CLASSES}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
