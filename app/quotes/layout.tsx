import type { ReactNode } from "react";
import "../rails.css";
import "../theme-light.css";

// The quote page uses the same bk-done / theme-light styles as /book and /trip. Without this layout
// the stylesheets were never loaded on /quotes and the page rendered as unstyled text.
export default function QuotesLayout({ children }: { children: ReactNode }) {
  return children;
}
