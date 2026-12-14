import { Breadcrumb, Button, Meta, PageHeader, Tag, ToggleGroup } from "amo-ui";

export default function PageHeaderDemo() {
  return (
    <PageHeader
      level={2}
      eyebrow={<Breadcrumb items={[{ label: "Insights", href: "#/components/page-header" }, { label: "Members" }]} />}
      icon="☰"
      title="Members"
      description="Everyone who posted or joined voice in the selected range. Click a row for details."
      actions={<><Button size="sm">Export CSV</Button><Button size="sm" variant="accent">Invite Rem</Button></>}
      meta={
        <>
          <ToggleGroup type="single" size="sm" label="Range" defaultValue="7d" items={[{ value: "24h", label: "24h" }, { value: "7d", label: "7d" }, { value: "30d", label: "30d" }]} />
          <Meta items={["1,284 members", "updated 2 min ago"]} />
          <Tag tone="ok" dot>Live</Tag>
        </>
      }
    />
  );
}
