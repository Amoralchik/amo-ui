import { IconButton } from "amo-ui";

export default function IconButtons() {
  return (
    <>
      <IconButton label="Next" icon="→" variant="accent" />
      <IconButton label="Back" icon="←" />
      <IconButton label="Upload" icon="↑" variant="ink" />
      <IconButton label="Close" icon="✕" size="sm" />
      <IconButton label="Back" icon="←" round />
      <IconButton label="Pin" icon="✱" round />
      <IconButton label="Collapse" icon="↙" round size="lg" />
    </>
  );
}
