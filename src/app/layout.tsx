import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/plus-jakarta-sans";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Providers } from "@/lib/providers";
import { ServiceWorker } from "@/components/ServiceWorker";
import { fil } from "@/i18n/fil";
import { asLang, LANG_COOKIE } from "@/i18n/translate";

export const metadata: Metadata = {
  title: { default: "LIBO — Explore. Collect. Evolve.", template: "%s · LIBO" },
  description: "Discover local places, check in, collect Kins and unlock real rewards. Born in the Philippines.",
  applicationName: "LIBO",
  appleWebApp: { capable: true, title: "LIBO", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#FF7A24",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = asLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <html lang={lang === "fil" ? "fil" : "en-PH"}>
      <body>
        <Providers lang={lang} dict={lang === "fil" ? fil : null}>{children}</Providers>
        <ServiceWorker />
      </body>
    </html>
  );
}
