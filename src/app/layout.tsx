import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getUiVersion } from "@/ui-version/server";
import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PPM",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const ui = await getUiVersion();
  return (
    <html
      lang={await getLocale()}
      data-ui={ui}
      // Mantine reads its variables from this attribute; the classic UI must not carry it.
      data-mantine-color-scheme={ui === "new" ? "light" : undefined}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
