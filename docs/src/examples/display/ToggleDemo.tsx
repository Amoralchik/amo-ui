import { Toggle } from "amo-ui";

export default function ToggleDemo() {
  return (
    <>
      <Toggle defaultPressed aria-label="Bold"><b>B</b></Toggle>
      <Toggle aria-label="Italic"><i>I</i></Toggle>
      <Toggle size="sm">Compact rows</Toggle>
    </>
  );
}
