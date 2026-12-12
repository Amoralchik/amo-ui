import { Breadcrumb, Stack } from "amo-ui";

export default function BreadcrumbDemo() {
  return (
    <Stack gap={4}>
      <Breadcrumb items={[{ label: "Home", href: "#/" }, { label: "Projects", href: "#/navigation" }, { label: "Rem" }]} />
      <Breadcrumb prompt aria-label="Node path" items={[{ label: "sys", href: "#/" }, { label: "nodes", href: "#/navigation" }, { label: "core-07" }]} />
    </Stack>
  );
}
