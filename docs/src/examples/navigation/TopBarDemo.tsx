import { Button, QuarterMark, TopBar } from "amo-ui";

export default function TopBarDemo() {
  return (
    <TopBar
      style={{ width: "100%" }}
      brand={<><QuarterMark size={22} /> amochi</>}
      brandHref="#/components/top-bar"
      links={[
        { href: "#/components/top-bar", label: "Work", num: "01", current: true },
        { href: "#/components/tabs", label: "Rem", num: "02" },
        { href: "#/components/breadcrumb", label: "Notes", num: "03" },
        { href: "#/components/command-palette", label: "Contact", num: "04" },
      ]}
      actions={<Button size="sm" variant="accent" arrow>Add Rem</Button>}
    />
  );
}
