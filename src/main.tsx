import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";
import { createAppRouter } from "@/app/router";
import "@/i18n/config";
import "@/styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App router={createAppRouter()} />
  </StrictMode>,
);
