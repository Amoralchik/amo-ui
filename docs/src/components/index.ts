import { actions, typography } from "./actions";
import { charts, conversation, data, decoration, display } from "./display";
import { dates, forms } from "./forms";
import { layout, theming } from "./layout";
import { feedback, navigation, overlays } from "./overlays";
import type { ComponentDoc, ComponentGroup } from "./types";

export type { ComponentDoc, ComponentGroup, Example, Variation } from "./types";

/** Every component page, in the order of the sidebar. */
export const GROUPS: ComponentGroup[] = [
  actions, forms, dates, navigation, overlays, feedback, display, data, charts, conversation, layout, typography, theming, decoration,
];
export const COMPONENTS: ComponentDoc[] = GROUPS.flatMap((g) => g.components);
