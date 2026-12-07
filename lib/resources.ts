export const RESOURCES = [
  {
    id: "parkplatz",
    name: "Parkplatz",
    emoji: "🚗",
    tagline: "Dein Platz für Vertriebsservices – wenn er frei ist.",
    image: "/parkplatz.jpg",
    imageAlt: "Foto des Parkplatzes",
    freeText: "Frei",
    busyText: "Belegt",
    chip: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-900",
    dotColor: "bg-primary",
  },
  {
    id: "toitoi",
    name: "Toi‑Toi Premium",
    emoji: "🚽",
    tagline: "Der Thron für alle Fälle.",
    image: "/toitoi.jpg",
    imageAlt: "Gelbes Toi‑Toi Häuschen",
    freeText: "Der Thron ist frei",
    busyText: "Besetzt, bitte klopfen",
    chip: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-900",
    dotColor: "bg-teal-500",
  },
] as const;

export type ResourceId = (typeof RESOURCES)[number]["id"];

export function isResourceId(v: string): v is ResourceId {
  return RESOURCES.some((r) => r.id === v);
}

export function getResource(id: ResourceId) {
  return RESOURCES.find((r) => r.id === id)!;
}
