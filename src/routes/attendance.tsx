import { createFileRoute } from "@tanstack/react-router";
import { AttendanceApp } from "@/attendance-app/attendance-app";
import { meta } from "@/lib/club-rules";

/** The attendance app for iPhones, which add this page to the Home Screen from Safari. */
export const Route = createFileRoute("/attendance")({
  head: () => ({
    meta: [
      ...meta("Attendance", "Mark who came to a morning session.").meta,
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { name: "apple-mobile-web-app-title", content: "MFC Attendance" },
    ],
    links: [
      { rel: "manifest", href: "/attendance.webmanifest" },
      { rel: "apple-touch-icon", href: "/attendance-icon-180.png" },
    ],
  }),
  component: AttendanceApp,
});
