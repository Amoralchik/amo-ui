import { AccentPicker } from "amo-ui";

/** Needs a <ThemeProvider> around the app. This one changes the accent of the docs. */
export default function AccentPickerDemo() {
  return <AccentPicker aria-label="Accent of the page" names={{ acid: "Acid green", signal: "Signal orange", cobalt: "Cobalt blue" }} />;
}
