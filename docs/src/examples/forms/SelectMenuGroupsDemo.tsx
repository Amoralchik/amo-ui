import { Field, SelectMenu } from "amo-ui";

export default function SelectMenuGroupsDemo() {
  return (
    <Field label="Channel" style={{ width: "100%", maxWidth: 420 }}>
      <SelectMenu
        defaultValue="general"
        options={[
          { value: "all", label: "All channels" },
          { type: "separator" },
          { type: "group", label: "Text", options: [{ value: "general", label: "#general" }, { value: "memes", label: "#memes" }] },
          { type: "group", label: "Voice", options: [{ value: "lounge", label: "Lounge" }, { value: "stage", label: "Stage" }] },
        ]}
      />
    </Field>
  );
}
