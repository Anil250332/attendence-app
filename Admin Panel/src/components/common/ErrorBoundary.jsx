import { Component } from "react";
import ErrorBanner from "./ErrorBanner";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("UI crashed:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const message =
        this.state.error?.message ||
        "Please reload and try again.";

      return (
        <div className="p-6">
          <ErrorBanner
            title="Page error"
            message={message}
            onRetry={this.handleReload}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
