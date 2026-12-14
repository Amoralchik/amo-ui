import { Card, Checker, Dots, GridPaper, Meta, Tag } from "amo-ui";

export default function Cards() {
  return (
    <>
      <Card
        href="https://rem.amochi.dev"
        target="_blank"
        index="ENTRY 001"
        title="Rem"
        text="Server stats, activity and AI chat in one Discord bot."
        media={<Dots size={18} />}
        footer={<Meta items={["Discord bot", "TypeScript", "PostgreSQL"]} />}
        corner
      />
      <Card
        href="#/components/card"
        tone="accent"
        index="ENTRY 002"
        title="Fake Fullscreen"
        text="Fullscreen video inside the window. MV3 extension."
        media={<Checker size={22} color="var(--amo-on-accent)" />}
        footer={<><Meta items={["Extension", "v1.6"]} /><Tag tone="ink">Live</Tag></>}
        corner
      />
      <Card
        tone="inverse"
        index="WIP-01 / AI / PRIVATE"
        title="rpchat"
        text="Self-hosted roleplay chat. No link yet."
        media={<GridPaper size={24} color="var(--amo-ink-3)" />}
        footer={<Meta items={["Private", "WIP"]} />}
      />
    </>
  );
}
