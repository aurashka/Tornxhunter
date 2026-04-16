import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';

const STORAGE_KEY = 'torn_api_key';

export default function App() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem(STORAGE_KEY);
    if (savedKey) {
      setApiKey(savedKey);
    }
    setIsReady(true);
  }, []);

  const handleLogin = (key: string, remember: boolean) => {
    setApiKey(key);
    if (remember) {
      localStorage.setItem(STORAGE_KEY, key);
    }
  };

  const handleLogout = () => {
    setApiKey(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  if (!isReady) return null;

  return (
    <div className="min-h-screen bg-surface">
      {apiKey ? (
        <Dashboard apiKey={apiKey} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
}
