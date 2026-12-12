import { Button, Card, Carousel } from "amo-ui";
import { channels } from "../../chart-data";

export default function CarouselCardsDemo() {
  return (
    <Carousel label="Channels" slideWidth="min(80%, 240px)" gap={12} markers={false}>
      {channels.map((c) => (
        <Card key={c.label} title={c.label}>
          <p style={{ margin: "0 0 12px" }}>{c.value.toLocaleString("en-US")} messages</p>
          <Button size="sm">Open</Button>
        </Card>
      ))}
    </Carousel>
  );
}
