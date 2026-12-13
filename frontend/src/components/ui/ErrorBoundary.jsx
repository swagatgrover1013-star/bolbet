import { Component } from "react";
import Section from "./Section";
import { ErrorState } from "./StateViews";

/* A lazy page's JavaScript file failed to download (offline, or a new version
   was deployed and the old file name no longer exists). */
export function isChunkLoadError(error) {
  const text = String((error && (error.message || error)) || "");
  return (error && error.name === "ChunkLoadError")
    || /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(text);
}

/* If a page crashes, show a message instead of a blank screen.
   (Error boundaries must still be class components.) */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Production apps send this to an error tracker (Sentry etc.); we log it.
    console.error("[ErrorBoundary]", error, info && info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (isChunkLoadError(error)) {
      return (
        <Section title="Couldn't load this page">
          <ErrorState title="A newer version may be available"
                      message="Part of the app failed to download. Check your connection, then reload."
                      onRetry={() => window.location.reload()} />
        </Section>
      );
    }

    return (
      <Section title="Something broke">
        <ErrorState message={String(error.message || error)} onRetry={() => this.setState({ error: null })} />
      </Section>
    );
  }
}
