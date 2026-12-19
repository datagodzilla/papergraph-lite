import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";

import "./globals.css";

import { DataNotice } from "@/components/data-notice";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cspContent } from "@/lib/net";

export const metadata: Metadata = {
  title: {
    default: "PaperGraph Lite",
    template: "%s · PaperGraph Lite",
  },
  description:
    "Ask a question about real-world evidence literature. Everything runs in your browser; the only outside requests go to PubMed and iCite.",
};

// `children` is typed here because `LayoutProps` exists only after a build, and CI type-checks first.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <head>
        {/* Dev mode needs eval for hot reload, so the policy applies to production builds only. */}
        {process.env.NODE_ENV === "production" ? (
          <meta httpEquiv="Content-Security-Policy" content={cspContent()} />
        ) : null}
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>{children}</TooltipProvider>
          <DataNotice />
        </ThemeProvider>
      </body>
    </html>
  );
}
