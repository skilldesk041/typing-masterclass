import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SuperAdminProvider } from './context/SuperAdminContext';
import { GlobalSettingsProvider } from './context/GlobalSettingsContext';
import { PWAProvider } from './context/PWAContext';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';
import './index.css';
import './styles/responsive.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <SuperAdminProvider>
              <GlobalSettingsProvider>
                <PWAProvider>
                  <ErrorBoundary>
                    <App />
                  </ErrorBoundary>
                </PWAProvider>
              </GlobalSettingsProvider>
            </SuperAdminProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>
);
