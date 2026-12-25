import { Component, type ReactNode } from "react";
import { useRouteError } from "react-router";
import { ErrorState } from "./states";

/** Last resort for the parts of the shell outside the router. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) return <ErrorState error={this.state.error} onRetry={() => this.setState({ error: null })} />;
    return this.props.children;
  }
}

export const RouteError = () => <ErrorState error={useRouteError()} onRetry={() => window.location.reload()} />;
