import { Barcode } from "amo-ui";

export default function Barcodes() {
  return (
    <>
      <Barcode value="TRS-933" />
      <Barcode value="XRT-2307" caption={["XRT-2307", "OFF-GRID"]} width={240} />
      <Barcode value="AMO-2026" caption={false} width={120} height={28} />
    </>
  );
}
