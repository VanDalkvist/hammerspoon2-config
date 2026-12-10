import React from "react";
import {createRoot} from "react-dom/client";
import {VpnPanel} from "./VpnPanel.jsx";
import {createBridge} from "./bridge.js";
import "./style.css";

createRoot(document.getElementById("root")).render(<VpnPanel controller={createBridge(window)}/>);
