import { Checker, IndexList, IndexRow, Tag } from "amo-ui";

export default function IndexDemo() {
  return (
    <IndexList style={{ width: "100%" }}>
      <IndexRow
        no="001"
        title="Rem"
        text="A Discord bot for server stats, digests and moderation."
        meta="TYPESCRIPT · DISCORD.JS · POSTGRES"
        href="#/components/index-list"
        media={<Checker />}
      />
      <IndexRow
        no="002"
        title="New Tab"
        text="A quiet start page with a clock, links and nothing else."
        meta="EXTENSION · 2026"
        href="#/components/index-list"
        accent="#7d97ff"
      />
      <IndexRow
        no="003"
        title="Dutch Lab"
        text={<>Small language games. <Tag>Beta</Tag></>}
        accent="#38c7d9"
      />
    </IndexList>
  );
}
