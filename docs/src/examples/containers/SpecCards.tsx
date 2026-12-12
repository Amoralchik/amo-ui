import { IconButton, SpecCard, Tag } from "amo-ui";

export default function SpecCards() {
  return (
    <>
      <SpecCard
        code="TRS-933"
        name={<>The “Typhoon”</>}
        edge
        specs={[
          ["Override capacity:", "100% cortical dominance"],
          ["Storm surge:", "450 TB/s neural bandwidth"],
          ["Eye wall pressure:", "0.001ms latency"],
        ]}
        barcode="TRS-933 SXG-054"
        barcodeCaption={["TRS-933", "REV. B"]}
        footer={<IconButton label="Open spec" icon={<span className="amo-mirror">→</span>} round />}
      />
      <SpecCard
        tone="paper"
        code="XRT-2307"
        name="Off-grid node"
        specs={{ "Mode:": "Standalone", "Uplink:": "Severed", "Silicon:": "Proprietary" }}
        footer={<Tag tone="fault" dot>Core offline</Tag>}
      >
        <p>The perimeter is the defining feature of the off-grid. Inside it, the rules are local.</p>
      </SpecCard>
    </>
  );
}
