import { AspectRatio, Carousel, Topo } from "amo-ui";

const posters = ["Typhoon", "Off-grid", "Archive", "Surge", "Core"];

export default function CarouselDemo() {
  return (
    <Carousel label="Recent maps" autoplay={5000} loop>
      {posters.map((name) => (
        <AspectRatio key={name} ratio={16 / 7}>
          <div style={{ position: "relative", height: "100%", border: "1px solid var(--amo-line-strong)" }}>
            <Topo seed={name} style={{ position: "absolute", inset: 0 }} />
            <strong style={{ position: "absolute", insetInlineStart: 16, bottom: 12, padding: "2px 8px", background: "var(--amo-ink)", color: "var(--amo-paper)" }}>{name}</strong>
          </div>
        </AspectRatio>
      ))}
    </Carousel>
  );
}
