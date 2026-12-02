import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { Alert } from './Alert';
import { useWallet } from '../context/WalletContext';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function Layout() {
  const { error, clearError } = useWallet();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:shadow-lift"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <Navbar />
      {error && (
        <div className="container-page pt-4">
          <Alert
            tone="error"
            title="Wallet request failed"
            action={
              <button
                type="button"
                onClick={clearError}
                className="rounded-lg p-1 text-muted transition-colors hover:bg-bg/50 hover:text-text"
                aria-label="Dismiss wallet error"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          >
            {error}
          </Alert>
        </div>
      )}
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
