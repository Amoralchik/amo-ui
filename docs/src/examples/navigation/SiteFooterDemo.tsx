import { SiteFooter } from "amo-ui";

export default function SiteFooterDemo() {
  return (
    <SiteFooter
      style={{ width: "100%" }}
      wordmark="AMOCHI.DEV"
      items={["© 2026", <a href="#/components/site-footer">GitHub ↗</a>, <a href="#/components/site-footer">Rem ↗</a>, "Built with AMO/UI"]}
      ticker="AMO SYSTEMS"
    />
  );
}
