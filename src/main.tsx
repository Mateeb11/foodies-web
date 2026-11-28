import "./no-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { config } from "./config";
import "./styles.css";

// The agent sleeps on Render's free tier: start waking it while the user is still signing in.
if (!config.useMocks && config.agentUrl) fetch(`${config.agentUrl}/health`).catch(() => {});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
