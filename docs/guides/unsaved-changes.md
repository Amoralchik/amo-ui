# Unsaved changes

`<UnsavedChanges>` shows one bar with Discard and Save for all forms of a page, and asks before changes are lost. Closing or reloading the tab works out of the box. Links inside your app go through your router, and routers differ, so you give it a small hook: `useNavigationBlock`.

The hook gets two functions. Call `shouldBlock()` when the user is about to go to another page. If it says yes, stop the router and call `onBlocked()` with the two ways on.

## React Router

```sh
npm install react-router
```

Blocking needs a data router, such as `createBrowserRouter`:

```tsx
// src/navigation-block.ts
import { useEffect } from "react";
import { useBlocker } from "react-router";
import type { UseNavigationBlock } from "amo-ui";

export const useNavigationBlock: UseNavigationBlock = (shouldBlock, onBlocked) => {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && shouldBlock());
  useEffect(() => {
    if (blocker.state === "blocked") onBlocked({ leave: blocker.proceed, stay: blocker.reset });
  }, [blocker, onBlocked]);
};
```

The Back button asks too. React Router blocks one hook at a time, so use one `<UnsavedChanges>` per page.

```tsx
// src/App.tsx
import { AmoProvider, Field, Input, Link, UnsavedChanges, useDirtySection, useDraft, type RenderLink } from "amo-ui";
import "amo-ui/styles.css";
import { createBrowserRouter, Link as RouterLink, Outlet, RouterProvider } from "react-router";
import { useNavigationBlock } from "./navigation-block";

const renderLink: RenderLink = ({ href, ...rest }) => <RouterLink to={href} {...rest} />;

function General() {
  const draft = useDraft({ name: "Night shift" });
  const { ref } = useDirtySection({
    id: "general",
    label: "General",
    dirty: draft.dirty,
    save: async () => {
      const sent = draft.value;
      // await fetch("/api/general", { method: "PUT", body: JSON.stringify(sent) });
      draft.commit(sent);
    },
    discard: draft.reset,
  });
  return (
    <section ref={ref}>
      <Field label="Server name">
        <Input value={draft.value.name} onChange={(e) => draft.set({ name: e.target.value })} />
      </Field>
    </section>
  );
}

const router = createBrowserRouter([{
  element: <AmoProvider renderLink={renderLink}><Link href="/">Settings</Link> <Link href="/about">About</Link><Outlet /></AmoProvider>,
  children: [
    { path: "/", element: <UnsavedChanges useNavigationBlock={useNavigationBlock}><General /></UnsavedChanges> },
    { path: "/about", element: <h1>About</h1> },
  ],
}]);

export default function App() {
  return <RouterProvider router={router} />;
}
```

## Next.js App Router

Next.js has no way to block its router. This hook catches clicks on links before Next.js sees them:

```tsx
// app/navigation-block.ts
"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { UseNavigationBlock } from "amo-ui";

export const useNavigationBlock: UseNavigationBlock = (shouldBlock, onBlocked) => {
  const router = useRouter();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opens somewhere else
      const link = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      if (link.origin !== location.origin || link.pathname === location.pathname) return; // the browser asks, or nothing is lost
      if (!shouldBlock()) return;
      e.preventDefault();
      e.stopPropagation();
      onBlocked({ leave: () => router.push(link.pathname + link.search + link.hash), stay: () => {} });
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router, shouldBlock, onBlocked]);
};
```

The hook is a function, so `<UnsavedChanges>` has to be in a file with `"use client"`:

```tsx
// app/settings/page.tsx
"use client";

import { Field, Input, Link, UnsavedChanges, useDirtySection, useDraft } from "amo-ui";
import { useNavigationBlock } from "../navigation-block";

export default function Settings() {
  return (
    <main>
      <Link href="/">Deploys</Link>
      <UnsavedChanges useNavigationBlock={useNavigationBlock}><General /></UnsavedChanges>
    </main>
  );
}

function General() {
  const draft = useDraft({ name: "Night shift" });
  const { ref } = useDirtySection({
    id: "general",
    label: "General",
    dirty: draft.dirty,
    save: async () => {
      const sent = draft.value;
      // await saveGeneral(sent);
      draft.commit(sent);
    },
    discard: draft.reset,
  });
  return (
    <section ref={ref}>
      <Field label="Server name">
        <Input value={draft.value.name} onChange={(e) => draft.set({ name: e.target.value })} />
      </Field>
    </section>
  );
}
```

It does not catch the Back button or your own `router.push()`. Before a `router.push()`, check `useUnsavedChanges().dirty` yourself.

## A save that goes to another page

Creating something often ends on its own page. Call `release()` right before you navigate, and nobody is asked:

```tsx
const { release } = useUnsavedChanges();

const save = async () => {
  const { id } = await createServer(draft.value);
  release();
  navigate(`/servers/${id}`);
};
```

## Only the question

For a single form without the bar, `useUnsavedGuard(dirty, { useNavigationBlock })` gives you `blocked`, `leave()` and `stay()`. Show a dialog of your own with them.
