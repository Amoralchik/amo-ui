import { GROUPS } from "../../docs/src/components";

/** Every docs page, by slug, in groups that one test walks through. The empty slug is Foundations. */
export const PAGE_GROUPS = [
  { name: "site", slugs: ["", "components", "skins", "poster"] },
  ...GROUPS.map((g) => ({ name: g.title.toLowerCase(), slugs: g.components.map((c) => `components/${c.slug}`) })),
];
