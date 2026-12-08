import type { Metadata } from "next";
import { BornTodayRedirect } from "@/components/birthdays/born-today-redirect";

export const metadata: Metadata = { title: "Born on this day", robots: { index: false, follow: true } };

/** /born opens today's date page, using the visitor's own calendar date. */
export default function BornTodayPage() {
  return <BornTodayRedirect />;
}
