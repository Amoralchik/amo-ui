import { Button, TopBar } from "amo-ui";

export default function TopBarEnd() {
  return (
    <TopBar
      style={{ width: "100%" }}
      brand="Fake Fullscreen"
      brandHref="#/navigation/topbar"
      navAlign="end"
      links={[
        { href: "#/navigation/topbar?demo", label: "Demo" },
        { href: "#/navigation/topbar?usage", label: "Usage" },
        { href: "#/navigation/topbar?install", label: "Install" },
      ]}
      actions={<Button size="sm" variant="ink">Get it</Button>}
    />
  );
}
