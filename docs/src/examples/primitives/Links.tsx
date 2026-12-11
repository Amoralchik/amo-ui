import { Link } from "amo-ui";

export default function Links() {
  return (
    <>
      <Link href="#/primitives/link">Plain link</Link>
      <Link href="#/primitives/link" kind="arrow">See the work</Link>
      <Link href="https://github.com/Amoralchik" target="_blank">GitHub</Link>
      <Link href="#/primitives/link" kind="arrow" quiet>Quiet</Link>
      <Link href="#/primitives/link" kind="arrow" accent>Accent text</Link>
      <Link href="https://amochi.dev" target="_blank" className="amo-label">amochi.dev</Link>
    </>
  );
}
