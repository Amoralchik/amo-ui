import { AccentPicker, Cluster, Segmented, useTheme, type ThemeMode } from "amo-ui";

/** Needs a <ThemeProvider> around the app. This one changes the whole docs site. */
export default function ThemePicker() {
  const { theme, setTheme } = useTheme();
  return (
    <Cluster gap={4}>
      <Segmented<ThemeMode>
        aria-label="Theme of the page"
        value={theme}
        onChange={setTheme}
        options={[{ value: "auto", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
      />
      <AccentPicker aria-label="Accent of the page" names={{ acid: "Acid green", signal: "Signal orange", cobalt: "Cobalt blue" }} />
    </Cluster>
  );
}
