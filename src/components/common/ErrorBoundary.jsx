import React from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';
import Button from './Button.jsx';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: 'var(--bg-primary)',
          }}
        >
          <div className="lv-card" style={{ maxWidth: 480, textAlign: 'center' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <AlertOctagon size={28} />
            </div>
            <h2 className="section-heading" style={{ marginBottom: 8 }}>
              Something went wrong
            </h2>
            <p className="supporting-text" style={{ marginBottom: 18 }}>
              {this.state.message}
            </p>
            <Button
              variant="primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
            >
              <RotateCcw size={16} />
              Reload LifeVault
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
