import { useState } from "react";
import { AppShell, PageHeader, Sidebar, SidebarTrigger } from "amo-ui";

export default function SidebarDemo() {
  const [page, setPage] = useState("#inbox");
  return (
    <div className="d-shell-frame" onClick={(e) => {
      const link = (e.target as HTMLElement).closest("a");
      if (link) { e.preventDefault(); setPage(link.hash); } // your router does this
    }}>
      <AppShell
        storageKey={null}
        shortcut={false}
        header={<SidebarTrigger />}
        sidebar={
          <Sidebar
            currentHref={page}
            groups={[
              { id: "main", items: [
                { href: "#inbox", label: "Inbox", icon: "✉", badge: 3 },
                { href: "#projects", label: "Projects", icon: "▤", items: [
                  { href: "#projects/rem", label: "Rem" },
                  { href: "#projects/new-tab", label: "New Tab" },
                ] },
              ] },
              { id: "team", label: "Team", foldable: true, items: [
                { href: "#members", label: "Members", icon: "☰" },
                { href: "#roles", label: "Roles", icon: "◈" },
              ] },
            ]}
          />
        }
      >
        <PageHeader level={2} title={page.slice(1)} />
      </AppShell>
    </div>
  );
}
