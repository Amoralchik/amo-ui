import { Cluster, Field, Input, Segmented, useTheme, type ThemeMode } from "amo-ui";

/** Needs a <ThemeProvider> around the app. This one changes the whole docs site. */
export default function ThemePicker() {
  const { theme, setTheme, accent, setAccent, accents, customAccent, setCustomAccent } = useTheme();
  return (
    <Cluster gap={8}>
      <Segmented<ThemeMode>
        aria-label="Theme of the page"
        value={theme}
        onChange={setTheme}
        options={[{ value: "auto", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
      />
      <Segmented
        aria-label="Accent of the page"
        value={accent}
        onChange={setAccent}
        options={[...accents, ...(customAccent ? ["custom"] : [])].map((name) => ({ value: name, label: name }))}
      />
      <Field label="Custom color">
        <Input type="color" style={{ width: 72, padding: 4 }} value={customAccent ?? "#ff2f8e"} onChange={(e) => setCustomAccent(e.target.value)} />
      </Field>
    </Cluster>
  );
}
