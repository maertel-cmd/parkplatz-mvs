import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Parkplatz M‑VS",
    short_name: "Parkplatz M‑VS",
    description: "Parkplatz für Vertriebsservices & Freunde",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#FF5A5F",
    lang: "de",
    icons: [
      { src: "/icon-192", sizes: "192x192", type: "image/png" },
      { src: "/icon-512", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
