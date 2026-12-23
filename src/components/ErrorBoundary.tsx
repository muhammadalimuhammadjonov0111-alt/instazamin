import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Trash2, TriangleAlert } from 'lucide-react';
import '../styles/error-boundary.css';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
  stack: string;
}

/** Kutilmagan xatolik bo'lsa bo'sh ekran o'rniga tushunarli xabar ko'rsatadi. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, stack: '' };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Ilova xatosi:', error, info);
    this.setState({ stack: info.componentStack || '' });
  }

  private clearCache = () => {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i) || '';
        if (key.startsWith('instazamin_') && key !== 'instazamin_token') localStorage.removeItem(key);
      }
    } catch {
      /* jim */
    }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="error-screen">
        <span className="es-icon">
          <TriangleAlert />
        </span>
        <h1>Nimadir xato ketdi</h1>
        <p>Sahifani qayta yuklash yoki keshni tozalash yordam beradi.</p>
        <pre>{String(this.state.error.message).slice(0, 200)}</pre>
        {this.state.stack && (
          <details className="es-stack">
            <summary>Qaysi komponentda?</summary>
            <pre>{this.state.stack.slice(0, 1200)}</pre>
          </details>
        )}
        <div className="es-actions">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            <RefreshCw /> Qayta yuklash
          </button>
          <button type="button" className="btn-outline" onClick={this.clearCache}>
            <Trash2 /> Keshni tozalash
          </button>
        </div>
      </div>
    );
  }
}
