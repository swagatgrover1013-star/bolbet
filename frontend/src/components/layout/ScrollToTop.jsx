import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/* Jump to the top only when the page changes, not when a filter in the URL changes. */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}
