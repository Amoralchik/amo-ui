import { Switch } from "amo-ui";

export default function Switches() {
  return (
    <>
      <Switch label="Privacy-first mode" defaultChecked />
      <Switch label="Public leaderboard" />
      <Switch label="Cloud sync (severed)" disabled />
    </>
  );
}
