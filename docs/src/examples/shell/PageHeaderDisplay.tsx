import { Breadcrumb, Button, Hl, PageHeader, Topo } from "amo-ui";

export default function PageHeaderDisplay() {
  return (
    <PageHeader
      variant="display"
      level={2}
      eyebrow={<Breadcrumb items={[{ label: "Rem", href: "#/components/page-header" }, { label: "Overview" }]} />}
      title={<>Server <Hl variant="slab">pulse</Hl></>}
      description="Messages, voice and music for the last seven days."
      actions={<Button size="sm">Export</Button>}
      art={<Topo seed="pulse" levels={14} />}
    />
  );
}
