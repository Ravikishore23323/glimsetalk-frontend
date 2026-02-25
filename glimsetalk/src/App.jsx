import { useState } from 'react';
import { useAuth, AuthProvider } from './contexts/AuthContext';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Dashboard from './components/Dashboard/Dashboard';
import './styles/globals.css';

function AppContent() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [currentView, setCurrentView] = useState('login');

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading GlimseTalk...</p>
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Dashboard />;
  }

  if (currentView === 'register') {
    return (
      <Register onSwitchToLogin={() => setCurrentView('login')} />
    );
  }

  return (
    <Login onSwitchToRegister={() => setCurrentView('register')} />
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
