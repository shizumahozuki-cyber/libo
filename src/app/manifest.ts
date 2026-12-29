import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LIBO — Explore. Collect. Evolve.",
    short_name: "LIBO",
    description: "Discover local places, collect Kins, unlock real rewards.",
    start_url: "/map",
    display: "standalone",
    background_color: "#FFF7E8",
    theme_color: "#FF7A24",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
