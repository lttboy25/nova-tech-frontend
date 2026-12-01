import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ComingSoonProvider } from './context/ComingSoonContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ComingSoonProvider>
            <AppRoutes />
          </ComingSoonProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
