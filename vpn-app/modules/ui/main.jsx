import React from "react";
import {createRoot} from "react-dom/client";
import {applyTheme} from "@vanya/ui";
import {VpnPanel} from "./VpnPanel.jsx";
import {createBridge} from "./bridge.js";
import "./style.css";

// This native panel always follows the system; no persisted theme overrides.
const appearance=window.matchMedia("(prefers-color-scheme: dark)");
const syncTheme=()=>applyTheme("system");
syncTheme();appearance.addEventListener("change",syncTheme);
createRoot(document.getElementById("root")).render(<VpnPanel controller={createBridge(window)}/>);
