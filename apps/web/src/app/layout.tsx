import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Navbar } from "@/components/shared/Navbar";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "CreateShirt",
  description: "CreateShirt",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{
            __html: `(function() {
              const stored = localStorage.getItem('createshirt-theme');
              const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              if (stored === 'dark' || (!stored && prefersDark)) {
                document.documentElement.classList.add('dark');
              }
            })();`,
          }}
        />
      </head>
      <body className="bg-neutral-0 min-h-screen text-neutral-900 antialiased">
        <Providers>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
