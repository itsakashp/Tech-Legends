/** Reads the legend form's fields from submitted form data (shared by saving and suggesting edits). */
export function readLegendForm(formData: FormData) {
  let images: unknown = [];
  try {
    images = JSON.parse(String(formData.get("images") ?? "[]"));
  } catch {
    images = [];
  }
  return {
    name: String(formData.get("name") ?? ""),
    born: String(formData.get("born") ?? ""),
    died: String(formData.get("died") ?? ""),
    POB: String(formData.get("POB") ?? ""),
    knownFor: String(formData.get("knownFor") ?? ""),
    fields: formData.getAll("fields").map(String),
    // Browsers submit textarea line breaks as CRLF; store them as plain newlines.
    about: String(formData.get("about") ?? "").replace(/\r\n?/g, "\n"),
    quote: String(formData.get("quote") ?? "").replace(/\r\n?/g, "\n"),
    quoteSource: String(formData.get("quoteSource") ?? ""),
    sourceUrl: String(formData.get("sourceUrl") ?? ""),
    awards: String(formData.get("awards") ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    sources: String(formData.get("sources") ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    wikidataId: String(formData.get("wikidataId") ?? ""),
    images,
  };
}
