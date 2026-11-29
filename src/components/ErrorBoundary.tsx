import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Maison Harmane ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[#050505] text-[#F5EFE6] p-6"
        >
          <div className="max-w-md w-full rounded-3xl border border-[#D4AF37]/40 bg-[#0D0C0A] p-7 text-center space-y-5 shadow-2xl">
            <div className="font-serif-luxury text-2xl font-bold text-[#D4AF37] tracking-wider">
              MAISON HARMANE
            </div>
            <h1 className="text-lg font-bold">
              عذراً، حدث خطأ غير متوقع أثناء تحميل المتجر
            </h1>
            <p className="text-xs text-[#BFB5A3] leading-relaxed">
              لا تقلق، بياناتك بأمان. يمكنك إعادة تحديث الصفحة للمتابعة فوراً.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F2D57E] to-[#B88C24] text-[#050505] font-extrabold text-sm cursor-pointer"
            >
              إعادة تحميل المتجر
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
