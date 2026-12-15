import { Chip } from "amo-ui";

export default function Chips() {
  return (
    <>
      <Chip icon="⚑" value="+1" valueTone="ok">Reputation</Chip>
      <Chip icon="✱" value="−3" valueTone="fault">Karma</Chip>
      <Chip value="12">Open issues</Chip>
      <Chip value="v.10" valueTone="accent">Release</Chip>
      <Chip>Plain text</Chip>
      <Chip onRemove={() => {}}>Removable</Chip>
    </>
  );
}
