import { Button, TopBar } from "amo-ui";

export default function TopBarEnd() {
  return (
    <TopBar
      style={{ width: "100%" }}
      brand="Fake Fullscreen"
      brandHref="#/components/top-bar"
      navAlign="end"
      links={[
        { href: "#/components/top-bar?demo", label: "Demo" },
        { href: "#/components/top-bar?usage", label: "Usage" },
        { href: "#/components/top-bar?install", label: "Install" },
      ]}
      actions={<Button size="sm" variant="ink">Get it</Button>}
    />
  );
}
