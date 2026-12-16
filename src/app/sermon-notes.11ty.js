// One small file per sermon for the app: /app/sermons/<id>.json, holding the
// summary and discussion questions from src/_data/sermons.json. The app loads
// it when someone opens that sermon, so content.json stays small.
import { sermonSlug } from "./content.11ty.js";

export const data = {
  pagination: { data: "sermons.messages", size: 1, alias: "m" },
  permalink: (data) => `/app/sermons/${sermonSlug(data.m)}.json`,
  eleventyExcludeFromCollections: true,
};

export function render({ m }) {
  const summary = Array.isArray(m.summary) ? m.summary : m.summary ? [m.summary] : [];
  const questions = (m.questions || []).map((q) => (typeof q === "string" ? { text: q } : q));
  return JSON.stringify({ summary, questions });
}
