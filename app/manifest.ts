import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Curis · A jornada do concurseiro",
    short_name: "Curis",
    description: "Plano de estudos, questões, flashcards e simulados a partir do seu edital.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F6EEDD",
    theme_color: "#1E2A3A",
    lang: "pt-BR",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
