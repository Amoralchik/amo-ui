# Plain HTML

The stylesheet works without React and without a build step.

## 1. Get the files

Download the `.tgz` from the [latest release](https://github.com/Amoralchik/amo-ui/releases) and unpack it. Copy two files from `package/dist/` next to your page: `styles.css`, and `enhance.js` if you use the top bar.

## 2. Write the page

```html
<!-- index.html -->
<!doctype html>
<html lang="en" data-accent="signal">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Acme</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="amo-topbar">
    <div class="amo-topbar__inner">
      <a class="amo-topbar__brand" href="#">Acme</a>
      <nav class="amo-topbar__nav" aria-label="Main">
        <ul>
          <li><a class="amo-navlink" href="#docs" aria-current="page">Docs</a></li>
          <li><a class="amo-navlink" href="#blog">Blog</a></li>
        </ul>
      </nav>
      <button type="button" class="amo-btn amo-icon-btn amo-btn--sm amo-topbar__toggle" aria-label="Menu" aria-expanded="false" aria-controls="menu">
        <span aria-hidden="true">≡</span>
      </button>
    </div>
    <nav id="menu" class="amo-topbar__menu" aria-label="Main" data-open="false" hidden>
      <ul>
        <li><a class="amo-navlink" href="#docs" aria-current="page">Docs</a></li>
        <li><a class="amo-navlink" href="#blog">Blog</a></li>
      </ul>
    </nav>
  </header>

  <main class="amo-container" style="padding-block: 48px">
    <form class="amo-stack" style="gap: 24px">
      <h1>Subscribe</h1>
      <div class="amo-field">
        <label class="amo-field__label" for="email">Email</label>
        <input class="amo-input" id="email" type="email" aria-describedby="email-hint">
        <p class="amo-field__hint" id="email-hint">One letter a month.</p>
      </div>
      <p><label class="amo-check"><input type="checkbox"><span>I agree</span></label></p>
      <button type="button" class="amo-btn amo-btn--accent" id="open">Subscribe</button>
    </form>

    <dialog class="amo-dialog" id="done" aria-labelledby="done-title">
      <div class="amo-dialog__head"><span>Sent</span></div>
      <div class="amo-dialog__body"><h2 class="amo-dialog__title" id="done-title">Check your inbox</h2></div>
      <form method="dialog" class="amo-dialog__foot"><button class="amo-btn">Close</button></form>
    </dialog>
  </main>

  <script type="module">
    import { enhance } from "./enhance.js";
    enhance();
    document.getElementById("open").onclick = () => document.getElementById("done").showModal();
  </script>
</body>
</html>
```

Browsers load modules only over HTTP, so open the page through a local server: `npx serve`.

The page follows the system's light or dark setting. Set `data-theme="dark"` or `data-accent="cobalt"` on `<html>` or any element to choose.

## What works without React

| Works | Components |
|---|---|
| With CSS alone | Layout, type, patterns, `Button`, `Link`, `Tag`, `Status`, `KeyValue`, `Steps`, `Card`, `SpecCard`, `Panel`, `Stat`, `Terminal`, `Alert`, `Progress`, `Spinner`, `Table` without sorting, `Breadcrumb`, `SiteFooter`, `Badge`, `Avatar`, `Skeleton`, `Empty` |
| With what the browser has built in | Text fields, `Select`, `Checkbox`, `Radio`, `Switch`, `Accordion` (`<details>`), `Dialog` and `Sheet` (`<dialog>` and one line of script) |
| With `enhance()` | The menu of `TopBar` on phones |
| Only with React | Menus, popovers and tooltips, `Combobox`, `SearchList`, `Tabs`, toasts, `CommandPalette`, `Sidebar`, dates, `DataTable`, interactive charts, `Carousel`, the conversation parts |

For the markup of a component, render it once with React, or copy it from the docs with your browser's inspector. With a JavaScript build step, `renderToStaticMarkup()` writes the HTML for you and no React reaches the page.
