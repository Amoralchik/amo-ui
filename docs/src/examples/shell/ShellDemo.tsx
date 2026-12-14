import { useState } from "react";
import { AppShell, Avatar, Breadcrumb, Button, Cluster, Item, Kbd, PageHeader, Sidebar, SidebarTrigger, Stat, AutoGrid, useChords, useSidebar } from "amo-ui";

function Brand() {
  const { collapsed } = useSidebar();
  return (
    <a href="#/components/app-shell" style={{ display: "flex", alignItems: "center", gap: 10, color: "inherit", textDecoration: "none", fontWeight: 800 }}>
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

/** Most used, in the folded rail and at the top of the phone drawer. Press G, then the number. */
const GO = { "#overview": "1", "#live": "2", "#activity": "3", "#members": "4", "#levels": "5", "#settings": "6" };
const pin = (href: keyof typeof GO) => ({ href, pinned: true, shortcut: `G ${GO[href]}` });

export default function ShellDemo() {
  const [page, setPage] = useState("#overview");
  useChords(Object.fromEntries(Object.entries(GO).map(([href, key]) => [`g ${key}`, () => setPage(href)])));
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
            storageKey="amo-docs-shell-folds"
            footer={<Account />}
            drawerHead={<Cluster gap={2}><Button size="sm" href="#live">Live</Button><Button size="sm" href="#members">Members</Button></Cluster>}
            groups={[
              { id: "main", items: [
                { ...pin("#overview"), label: "Overview", icon: "◎" },
                { ...pin("#live"), label: "Live", icon: "●", badge: 3 },
                { href: "#ask", label: "Ask Rem", icon: "?" },
              ] },
              { id: "insights", label: "Insights", foldable: true, items: [
                { ...pin("#activity"), label: "Activity", icon: "▤", items: [
                  { href: "#activity-text", label: "Text" },
                  { href: "#activity-voice", label: "Voice" },
                ] },
                { ...pin("#members"), label: "Members", icon: "☰" },
                { href: "#channels", label: "Channels", icon: "#" },
                { href: "#voice", label: "Voice", icon: "◖" },
                { href: "#music", label: "Music", icon: "♪" },
                { href: "#emoji", label: "Emoji", icon: "☺" },
                { href: "#retention", label: "Retention", icon: "↻" },
              ] },
              { id: "manage", label: "Manage", foldable: true, items: [
                { ...pin("#levels"), label: "Levels", icon: "▲" },
                { href: "#moderation", label: "Moderation", icon: "⚑", badge: 2 },
                { href: "#roles", label: "Roles", icon: "◈" },
                { href: "#welcome", label: "Welcome", icon: "✉" },
                { href: "#automations", label: "Automations", icon: "⇄" },
                { href: "#events", label: "Events", icon: "▦" },
              ] },
              { id: "server", label: "Server", foldable: true, defaultFolded: true, items: [
                { ...pin("#settings"), label: "Settings", icon: "⚙" },
                { href: "#access", label: "Access", icon: "⊘" },
                { href: "#audit", label: "Audit log", icon: "≡" },
                { href: "#billing", label: "Billing", icon: "◇" },
                { href: "#webhooks", label: "Webhooks", icon: "↯" },
                { href: "#backups", label: "Backups", icon: "▣" },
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
        <AutoGrid min={200} gap={3}>
          <Stat label="Messages" value="12,840" />
          <Stat label="Voice hours" value="318" />
          <Stat label="Active members" value="214" />
        </AutoGrid>
      </AppShell>
    </div>
  );
}
