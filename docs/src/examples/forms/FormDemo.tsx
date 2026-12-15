import { useState } from "react";
import { Button, Cluster, Field, Form, Input, SelectMenu, Stack, Text, type FormValues } from "amo-ui";

const REGIONS = [
  { value: "eu", label: "Frankfurt" },
  { value: "us", label: "Virginia" },
  { value: "ap", label: "Tokyo" },
];

export default function FormDemo() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState("");
  // Stands in for the server: it knows "rem" is taken.
  const save = (values: FormValues) => {
    if (String(values.callsign).toLowerCase() === "rem") {
      setErrors({ callsign: "This call sign is taken." });
      return;
    }
    setErrors({});
    setSaved(`${values.callsign} in ${REGIONS.find((r) => r.value === values.region)?.label}`);
  };
  return (
    <Form onValues={save} errors={errors} validateOn="blur" style={{ maxWidth: 420 }}>
      <Stack gap={5}>
        <Field label="Call sign" name="callsign" hint="3 to 12 characters. Try rem.">
          <Input required minLength={3} maxLength={12} autoComplete="off" />
        </Field>
        <Field label="Email" name="email" hint="For alerts only.">
          <Input type="email" />
        </Field>
        <Field label="Region" name="region" required>
          <SelectMenu options={REGIONS} placeholder="Pick a region" />
        </Field>
        <Cluster>
          <Button type="submit" variant="accent">Create node</Button>
          <Button type="reset" variant="ghost" onClick={() => { setErrors({}); setSaved(""); }}>Reset</Button>
        </Cluster>
        {saved && <Text variant="label" prompt role="status">Created {saved}</Text>}
      </Stack>
    </Form>
  );
}
