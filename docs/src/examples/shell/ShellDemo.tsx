import { useState } from "react";
import { AppShell, Avatar, Breadcrumb, Button, Item, Kbd, PageHeader, Sidebar, SidebarTrigger, Stat, AutoGrid, useSidebar } from "amo-ui";

function Brand() {
  const { collapsed } = useSidebar();
  return (
    <a href="#/shell/app-shell" style={{ display: "flex", alignItems: "center", gap: 10, color: "inherit", textDecoration: "none", fontWeight: 800 }}>
      <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: 28, height: 28, background: "var(--amo-accent)", color: "var(--amo-on-accent)", fontFamily: "var(--amo-font-mono)" }}>R</span>
      {!collapsed && <span>REM<span style={{ color: "var(--amo-ink-3)", fontWeight: 400 }}> / dashboard</span></span>}
    </a>
  );
}

function Account() {
  const { collapsed } = useSidebar();
  return collapsed
    ? <Avatar name="Amo" size="sm" status="ok" />
    : <Item size="sm" media={<Avatar name="Amo" size="sm" status="ok" />} title="amo" description="Owner" />;
}

export default function ShellDemo() {
  const [page, setPage] = useState("#overview");
  return (
    <div className="d-shell-frame" onClick={(e) => {
      const a = (e.target as HTMLElement).closest("a");
      if (a?.hash.startsWith("#") && !a.hash.startsWith("#/")) { e.preventDefault(); setPage(a.hash); }
    }}>
      <AppShell
        storageKey="amo-docs-shell"
        sidebar={
          <Sidebar
            header={<Brand />}
            currentHref={page}
            footer={<Account />}
            groups={[
              { id: "main", items: [
                { href: "#overview", label: "Overview", icon: "◎" },
                { href: "#live", label: "Live", icon: "●", badge: 3 },
              ] },
              { id: "insights", label: "Insights", foldable: true, items: [
                { href: "#activity", label: "Activity", icon: "▤", items: [
                  { href: "#activity-text", label: "Text" },
                  { href: "#activity-voice", label: "Voice" },
                ] },
                { href: "#members", label: "Members", icon: "☰" },
                { href: "#channels", label: "Channels", icon: "#" },
              ] },
              { id: "manage", label: "Manage", foldable: true, items: [
                { href: "#levels", label: "Levels" },
                { href: "#moderation", label: "Moderation" },
                { href: "#settings", label: "Settings", icon: "⚙" },
              ] },
            ]}
          />
        }
        header={
          <>
            <SidebarTrigger />
            <Breadcrumb items={[{ label: "Touhou Lounge", href: "#overview" }, { label: page.slice(1) || "overview" }]} />
            <span style={{ marginInlineStart: "auto" }}><Kbd>Ctrl</Kbd> <Kbd>B</Kbd></span>
          </>
        }
      >
        <PageHeader
          title={page.slice(1).replace(/-/g, " · ").replace(/^\w/, (c) => c.toUpperCase()) || "Overview"}
          description="What happened on the server in the last 7 days."
          actions={<><Button size="sm">Export CSV</Button><Button size="sm" variant="accent">Share</Button></>}
        />
        <AutoGrid min={160} gap={3}>
          <Stat label="Messages" value="12,840" />
          <Stat label="Voice hours" value="318" />
          <Stat label="Active members" value="214" />
        </AutoGrid>
      </AppShell>
    </div>
  );
}
