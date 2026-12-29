import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children?: React.ReactNode;
  fallbackTitle?: string;
  resetKey?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isChunkError: boolean;
}

// Type-safe base matching React 19 class component contract when @types/react is absent.
const ReactComponentBase = React.Component as new <P, S>(props: P) => {
  props: P;
  state: S;
  setState: (partial: Partial<S>) => void;
};

export class ErrorBoundary extends ReactComponentBase<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '', isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = String(error?.message || '');
    const isChunkError =
      /loading chunk|dynamically imported module|failed to fetch/i.test(raw);
    return {
      hasError: true,
      isChunkError,
      message: isChunkError
        ? 'Modul gagal dimuat karena koneksi jaringan terputus atau versi aplikasi baru tersedia.'
        : 'Terjadi kendala saat menampilkan halaman ini. Data tersimpan tetap aman.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '', isChunkError: false });
    }
  }

  componentDidCatch(_error: Error, _errorInfo: unknown) {
    // Error boundary captures render failures cleanly without crashing the app shell.
  }

  private handleRetry = () => {
    if (this.state.isChunkError) {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, message: '', isChunkError: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  private handleHardReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="w-full min-h-[260px] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full bg-white border border-black/8 rounded-xl p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 text-[#7a2426] flex items-center justify-center mx-auto">
            <AlertTriangle size={22} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1f1a17]">
              {this.props.fallbackTitle || 'Halaman tidak dapat ditampilkan'}
            </h2>
            <p className="text-sm text-[#5c534c] leading-relaxed">
              {this.state.message}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="btn-enterprise-secondary"
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={this.handleHardReload}
              className="btn-enterprise-primary"
            >
              <RefreshCw size={14} />
              Muat Ulang
            </button>
          </div>
        </div>
      </div>
    );
  }
}
