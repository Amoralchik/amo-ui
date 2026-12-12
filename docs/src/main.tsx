import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles/index.css";
import "../../src/styles/skins/editorial.css";
import "../../src/styles/skins/workspace.css";
import "./docs.css";
import { ThemeProvider } from "amo-ui";
import { App } from "./App";
import { themeOptions } from "./theme";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider
      {...themeOptions}
      migrate={() => JSON.parse(localStorage.getItem("amo-docs") ?? "null") /* theme and accent lived here */}
    >
      <App />
    </ThemeProvider>
  </StrictMode>,
);
