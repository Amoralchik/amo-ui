import { NavigationMenu } from "amo-ui";

export default function NavMenuDemo() {
  return (
    <NavigationMenu
      currentHref="#/components/navigation-menu"
      items={[
        { label: "Product", links: [
          { href: "#/components/navigation-menu", label: "Dashboard", description: "Activity, members and channels at a glance.", icon: "◎" },
          { href: "#/components/navigation-menu/live", label: "Live", description: "Who is talking right now.", icon: "●" },
          { href: "#/components/navigation-menu/levels", label: "Levels", description: "XP, roles and level-up messages.", icon: "▲" },
          { href: "#/components/navigation-menu/ask", label: "Ask Rem", description: "Questions about your server, in words.", icon: "?" },
        ] },
        { label: "Docs", links: [
          { href: "#/components/navigation-menu/start", label: "Getting started" },
          { href: "#/components/navigation-menu/commands", label: "Slash commands" },
          { href: "#/components/navigation-menu/privacy", label: "Privacy" },
        ] },
        { label: "Changelog", href: "#/components/navigation-menu/changelog" },
        { label: "Status", href: "#/components/navigation-menu/status" },
      ]}
    />
  );
}
