import type { GraphicEntry } from "../../src/lib/types";

// Category -> human label used in titles/descriptions. Tweak the wording
// freely; anything not listed falls back to "Background".
const CATEGORY_LABEL: Record<string, string> = {
  abstract: "Abstract Background",
  backgrounds: "Background",
  geometric: "Geometric Background",
  gradient: "Gradient Background",
  minimal: "Minimal Background",
  scenes: "Scene Graphic",
};

// Orientation -> use-case sentence. This is what makes landscape, portrait,
// and square pages read differently (and match how people search).
const USE_CASE: Record<string, string> = {
  landscape: "Great for desktop wallpapers, website heroes, and presentations.",
  portrait: "Great for phone wallpapers, stories, and vertical social posts.",
  square: "Great for social posts, thumbnails, and cover art.",
};

// Uses the manifest `title` when you've set one; otherwise cleans up the
// original filename: "GlassObjects-1.png" -> "Glass Objects 1".
export function prettyName(g: GraphicEntry): string {
  if (g.title && g.title.trim()) return g.title.trim();
  return g.originalFilename
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

export function seoFor(g: GraphicEntry) {
  const name = prettyName(g);
  const label = CATEGORY_LABEL[g.category] ?? "Background";
  const useCase = USE_CASE[g.orientation] ?? USE_CASE.landscape;

  return {
    name,
    label,
    title: `${name}: Free ${label} | Prodbytes`,
    description: `Download ${name} free — a ${g.width}×${g.height} ${g.orientation} ${label.toLowerCase()}. ${useCase}`,
    alt: `${name}, ${label.toLowerCase()} (${g.orientation})`,
  };
}