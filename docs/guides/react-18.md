# React 18

The components need React 19: they take `ref` as a normal prop, and React 18 drops it without an error in production. Then whatever relies on it breaks, such as a menu that opens at its button. So npm refuses to install AMO/UI next to React 18.

You have two ways.

**Upgrade first.** This is the better one. React's [upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) covers it.

**Use only the styles for now.** The CSS doesn't know about React. Tell npm you mean it:

```sh
npm install <the AMO/UI release file> --legacy-peer-deps
```

```tsx
// src/App.tsx
import "amo-ui/styles.css";

export default function App() {
  return (
    <main className="amo-container">
      <h1>Deploys</h1>
      <div className="amo-field">
        <label className="amo-field__label" htmlFor="name">Name</label>
        <input className="amo-input" id="name" />
      </div>
      <p><button type="button" className="amo-btn amo-btn--accent">Deploy</button></p>
    </main>
  );
}
```

Import nothing from `amo-ui` itself until you are on React 19. [Plain HTML](plain-html.md#what-works-without-react) lists what works with classes alone. Once you upgrade, `<Button variant="accent">` renders the same markup, so you can replace the classes one at a time.
