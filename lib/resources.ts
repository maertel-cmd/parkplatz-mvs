export const RESOURCES = [
  {
    id: "parkplatz",
    name: "Parkplatz",
    emoji: "🚗",
    tagline: "Dein Platz, wenn die Stadt voll ist.",
    image: null,
    freeText: "Frei",
    busyText: "Belegt",
    chip: "bg-rose-50 text-rose-700 border-rose-200",
    dotColor: "bg-primary",
  },
  {
    id: "toitoi",
    name: "Toi‑Toi Premium",
    emoji: "🚽",
    tagline: "Der Thron unter freiem Himmel. Mit Aussicht.",
    image: "/toitoi.jpg",
    freeText: "Der Thron ist frei",
    busyText: "Besetzt, bitte klopfen",
    chip: "bg-teal-50 text-teal-800 border-teal-200",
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
