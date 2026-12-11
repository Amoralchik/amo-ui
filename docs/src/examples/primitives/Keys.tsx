import { Kbd, Text } from "amo-ui";

export default function Keys() {
  return (
    <>
      <Text>Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to use it like a terminal.</Text>
      <Text variant="label">Close <Kbd>Esc</Kbd></Text>
    </>
  );
}
