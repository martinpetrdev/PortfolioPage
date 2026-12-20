import type { Metadata } from "next";
import "./globals.css";
import { Figtree, Funnel_Display } from "next/font/google";
import { cn } from "@/design/utils/className";

const font_funnel_display = Funnel_Display({
  subsets: ["latin", "latin-ext"],
  variable: "--font-funnel-display",
});

const font_figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "Martin Petr // Software Engineer",
  description:
    "This is a personal portfolio of Martin Petr, who is a software engineer. I am using TypeScript and Go while leveraging modern technologies.",
};

export default function RootLayout(props: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        font_figtree.variable,
        font_funnel_display.variable,
        "h-full antialiased dark",
      )}
    >
      <body className="min-h-full flex flex-col">{props.children}</body>
    </html>
  );
}
