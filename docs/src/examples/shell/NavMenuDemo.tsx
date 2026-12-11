import { NavigationMenu } from "amo-ui";

export default function NavMenuDemo() {
  return (
    <NavigationMenu
      currentHref="#/shell/navigation-menu"
      items={[
        { label: "Product", links: [
          { href: "#/shell/navigation-menu", label: "Dashboard", description: "Activity, members and channels at a glance.", icon: "◎" },
          { href: "#/shell/navigation-menu/live", label: "Live", description: "Who is talking right now.", icon: "●" },
          { href: "#/shell/navigation-menu/levels", label: "Levels", description: "XP, roles and level-up messages.", icon: "▲" },
          { href: "#/shell/navigation-menu/ask", label: "Ask Rem", description: "Questions about your server, in words.", icon: "?" },
        ] },
        { label: "Docs", links: [
          { href: "#/shell/navigation-menu/start", label: "Getting started" },
          { href: "#/shell/navigation-menu/commands", label: "Slash commands" },
          { href: "#/shell/navigation-menu/privacy", label: "Privacy" },
        ] },
        { label: "Changelog", href: "#/shell/navigation-menu/changelog" },
        { label: "Status", href: "#/shell/navigation-menu/status" },
      ]}
    />
  );
}
