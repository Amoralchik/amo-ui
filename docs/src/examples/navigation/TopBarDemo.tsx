import { Button, QuarterMark, TopBar } from "amo-ui";

export default function TopBarDemo() {
  return (
    <TopBar
      style={{ width: "100%" }}
      brand={<><QuarterMark size={22} /> amochi</>}
      brandHref="#/navigation/topbar"
      links={[
        { href: "#/navigation/topbar", label: "Work", num: "01", current: true },
        { href: "#/navigation/tabs", label: "Rem", num: "02" },
        { href: "#/navigation/breadcrumb", label: "Notes", num: "03" },
        { href: "#/navigation/palette", label: "Contact", num: "04" },
      ]}
      actions={<Button size="sm" variant="accent" arrow>Add Rem</Button>}
    />
  );
}
