import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@nen/config/tokens.css";
import "./styles.css";
import "./share.css";
import "./nen-ds-knigi.css";
import { App } from "./app/App";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
