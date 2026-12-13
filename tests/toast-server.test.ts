// @vitest-environment node
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { ToastProvider, toast, useToast } from "amo-ui";
import { toastStore } from "../src/toast-store";

test("a server render never stores a toast", () => {
  function App() {
    useToast().toast({ title: "Hook" });
    toast.ok("Import");
    return null;
  }
  expect(renderToString(createElement(ToastProvider, null, createElement(App)))).toBe("");
  expect(toast("Handler", { id: "a" })).toBe("a");
  toast.dismiss();
  expect(toastStore.items()).toEqual([]);
});
