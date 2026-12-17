import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#070D0A] p-6 text-[#ECFDF5]">
          <div className="w-full max-w-lg rounded-2xl border border-red-500/40 bg-[#0B1510] p-7">
            <div className="flex items-center gap-3 text-red-300">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h1 className="font-display text-xl font-semibold text-white">
                ECOTWIN Runtime Notice
              </h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
              A database or rendering error was caught safely. Check the details below and reload to continue.
            </p>
            <pre className="mt-4 max-h-44 overflow-auto rounded-xl border border-emerald-900/60 bg-[#070D0A] p-3 font-mono text-xs text-red-200 whitespace-pre-wrap">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#07110B] hover:bg-[#BEF264]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reload ECOTWIN</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
