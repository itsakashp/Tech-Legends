import "server-only";
import { collectionsFeaturing } from "@/lib/collection-queries";
import { FIELDS } from "@/lib/constants";
import { FIELD_BLURBS, fieldFromSlug, fieldOverview, fieldSlug } from "@/lib/fields";
import { withPeople } from "@/lib/milestones";
import { getTimeline } from "@/lib/queries";

/** Every field with its size and a few portraits, for the index page. */
export async function getFieldSummaries() {
  const legends = await getTimeline();
  return FIELDS.map((field) => {
    const members = legends.filter((l) => l.fields.includes(field));
    return {
      field,
      slug: fieldSlug(field),
      blurb: FIELD_BLURBS[field],
      count: members.length,
      covers: members.flatMap((l) => (l.image ? [l.image] : [])).slice(0, 4),
    };
  });
}

export async function getFieldPage(slug: string) {
  const field = fieldFromSlug(slug);
  if (!field) return null;
  const legends = await getTimeline();
  const overview = fieldOverview(field, legends);
  const collections = await collectionsFeaturing(new Set(overview.legends.map((l) => l.id)));
  return {
    ...overview,
    field,
    slug: fieldSlug(field),
    blurb: FIELD_BLURBS[field],
    milestones: withPeople(overview.milestones, legends),
    collections,
  };
}
