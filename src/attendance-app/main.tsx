import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { AttendanceApp } from "./attendance-app";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AttendanceApp />
  </StrictMode>,
);
