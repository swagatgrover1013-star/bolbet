import { Component } from "react";
import Section from "./Section";
import { ErrorState } from "./StateViews";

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

  render() {
    if (this.state.error) {
      return (
        <Section title="Something broke">
          <ErrorState message={String(this.state.error.message || this.state.error)}
                      onRetry={() => this.setState({ error: null })} />
        </Section>
      );
    }
    return this.props.children;
  }
}
