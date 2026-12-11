import { Steps } from "amo-ui";

export default function StepsDemo() {
  return (
    <Steps
      style={{ width: "100%" }}
      items={[
        <>Open the extension page and press <code>Add to browser</code>.</>,
        <>Pin it, then press <code>F</code> on any video.</>,
        <><p>The video fills the tab, not the screen.</p><p>Press Esc to leave.</p></>,
      ]}
    />
  );
}
