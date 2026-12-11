import { createRoot, hydrateRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { installIamFloaterLoader } from "./lib/iamFloaterLoader";

installIamFloaterLoader();

const rootEl = document.getElementById("root")!;
// The server includes fresh article links so they are available before hydration.
// The journal's React view loads the same live articles into its existing grid.
document.getElementById("iam-server-latest-journal")?.remove();
const tree = (
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
// react-snap pre-renders each route to static HTML at build time.
// If the root already has children, hydrate the existing markup;
// otherwise render from scratch (dev, non-prerendered routes).
if (rootEl.hasChildNodes() && !document.getElementById("iam-journal-post")) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
