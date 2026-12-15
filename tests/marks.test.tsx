// Brackets, section titles, the slab, the ground and the display header.
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { AmoProvider, Card, Empty, Ground, Hl, PageHeader, Panel, SectionTitle, Stat, Table, Topo } from "amo-ui";
import { expectAccessible } from "./axe";

const table = (frame?: "brackets" | "plain") => (
  <Table frame={frame} wrapperClassName="mine" maxHeight={200} rows={[{ id: "a" }]} columns={[{ key: "id", header: "Node" }]} />
);

test.each([
  ["Panel", <Panel frame="brackets">x</Panel>, <Panel frame="plain">x</Panel>],
  ["Card", <Card frame="brackets" title="x" />, <Card frame="plain" title="x" />],
  ["Stat", <Stat frame="brackets" label="x" value="1" />, <Stat frame="plain" label="x" value="1" />],
  ["Empty", <Empty frame="brackets" title="x" />, <Empty frame="plain" title="x" />],
  ["Table", table("brackets"), table("plain")],
])("%s takes a frame on its outer element", (_, on, off) => {
  const { container, rerender } = render(on);
  expect(container.firstElementChild!.classList.contains("amo-brackets")).toBe(true);
  rerender(off);
  expect(container.firstElementChild!.classList.contains("amo-brackets-none")).toBe(true);
});

test("a table scrolls inside its frame, so the brackets are not cut off", () => {
  const { container } = render(table());
  const frame = container.firstElementChild!;
  expect(frame.className).toBe("amo-table-wrap mine");
  expect((frame as HTMLElement).style.maxHeight).toBe("");
  expect(frame.firstElementChild!.getAttribute("style")).toBe("max-height: 200px; overflow-y: auto;");
  expect(frame.firstElementChild!.firstElementChild).toBe(screen.getByRole("table"));
});

test("SectionTitle is a heading, with the count beside it in the locale's format", async () => {
  const { container } = render(<AmoProvider locale="de-DE"><SectionTitle title="Members" count={1284} level={3} /></AmoProvider>);
  screen.getByRole("heading", { level: 3, name: "Members" });
  screen.getByText("1.284");
  expect(container.querySelector(".amo-section-title__mark")?.getAttribute("aria-hidden")).toBe("true");
  await expectAccessible(container);
});

test("SectionTitle shows a count of 0 and can drop the mark", () => {
  const { container } = render(<SectionTitle title="Alerts" count={0} mark="none" />);
  screen.getByText("0");
  expect(container.querySelector(".amo-section-title__mark")).toBeNull();
});

test("the display header has a bar and hidden art, and no rule", () => {
  const props = { title: <>Server <Hl variant="slab">pulse</Hl></>, art: <svg role="img" aria-label="Map" /> };
  const { container, rerender } = render(<PageHeader variant="display" {...props} />);
  screen.getByRole("heading", { level: 1, name: "Server pulse" });
  expect(screen.queryByRole("img")).toBeNull();
  expect(container.querySelector(".amo-page-header__bar")).not.toBeNull();
  expect(container.firstElementChild!.classList.contains("amo-page-header--ruled")).toBe(false);
  rerender(<PageHeader variant="display" bar={false} ruled {...props} />);
  expect(container.querySelector(".amo-page-header__bar")).toBeNull();
  expect(container.firstElementChild!.classList.contains("amo-page-header--ruled")).toBe(true);
  rerender(<PageHeader {...props} />);
  expect(container.querySelector(".amo-page-header__bar, .amo-page-header__art")).toBeNull();
});

test("Ground is decoration, and stays small as a topo map", () => {
  const { container } = render(<Ground />);
  expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  expect(container.innerHTML.length).toBeLessThan(40_000);
});

test.each(["amo", "pulse", 7])("a topo tile continues on the opposite edge, seed %s", (seed) => {
  const { container } = render(<Topo seed={seed} tile={400} aspect={4 / 3} />);
  const points = [...container.querySelectorAll("path")].flatMap((p, line) =>
    [...p.getAttribute("d")!.matchAll(/(?:M| )(-?[\d.]+),(-?[\d.]+)(?=C|Z|M|$)/g)].map((m) => ({ line, x: Number(m[1]), y: Number(m[2]) })));
  const crossing = (axis: "x" | "y", at: number, max: number) => {
    const other = axis === "x" ? "y" : "x";
    return points.filter((p) => p[axis] === at && p[other] >= 0 && p[other] <= max).map((p) => `${p.line}:${p[other].toFixed(1)}`).sort();
  };
  expect(crossing("x", 0, 300).length).toBeGreaterThan(3);
  expect(crossing("x", 0, 300)).toEqual(crossing("x", 400, 300));
  expect(crossing("y", 0, 400)).toEqual(crossing("y", 300, 400));
});

test.each([
  ["stroke", "amo-hl"],
  ["slab", "amo-hl amo-hl--slab"],
  ["block", "amo-hl amo-hl--block"],
] as const)("Hl variant %s keeps the title's text and gets its class", (variant, className) => {
  render(<h1><Hl variant={variant} className="mine">Breadcrumb</Hl></h1>);
  const hl = screen.getByRole("heading", { name: "Breadcrumb" }).firstElementChild!;
  expect(hl.className).toBe(`${className} mine`);
});
