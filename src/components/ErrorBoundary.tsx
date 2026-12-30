import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  details: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, details: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      details: error.message || 'Error inesperado',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isQuota = this.state.details.toLowerCase().includes('quota exceeded');

    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="shadow-shell w-full max-w-md rounded-[24px] border-2 border-[#18181B] bg-white p-6 text-center">
          <h1 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            {isQuota ? 'Límite diario alcanzado' : 'Algo salió mal'}
          </h1>
          <p className="mt-2 text-sm font-medium text-[#52525B]">
            {isQuota
              ? 'Se alcanzó el límite diario gratuito de la base de datos. Intenta de nuevo mañana.'
              : 'No se pudo cargar o sincronizar tu espacio de trabajo. Recarga la página para intentarlo de nuevo.'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="btn-pop shadow-pop-sm mt-5 inline-flex items-center justify-center rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-5 py-2 text-sm font-extrabold text-[#18181B] cursor-pointer"
          >
            Recargar página
          </button>
        </div>
      </div>
    );
  }
}
