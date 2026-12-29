import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/plus-jakarta-sans";
import "maplibre-gl/dist/maplibre-gl.css";
import "./styles.css";
import { rememberedLang } from "@/i18n";
import { App } from "./App";

// Its words are loaded before the first paint, so the app never flashes in the other language.
const lang = rememberedLang();
const dict = lang === "fil" ? (await import("@/i18n/fil")).fil : null;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App lang={lang} dict={dict} />
    </BrowserRouter>
  </StrictMode>,
);
