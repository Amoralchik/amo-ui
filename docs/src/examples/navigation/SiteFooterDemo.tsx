import { SiteFooter } from "amo-ui";

export default function SiteFooterDemo() {
  return (
    <SiteFooter
      style={{ width: "100%" }}
      wordmark="AMOCHI.DEV"
      items={["© 2026", <a href="#/navigation/footer">GitHub ↗</a>, <a href="#/navigation/footer">Rem ↗</a>, "Built with AMO/UI"]}
      ticker="AMO SYSTEMS"
    />
  );
}
