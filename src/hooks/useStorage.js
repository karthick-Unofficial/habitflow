import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';

/**
 * Call this once in <App>.
 * Returns { ready, serverOk } so the UI can show a loading state
 * and a "server offline" banner when needed.
 */
export function useStorage() {
  const [ready,    setReady]    = useState(false);
  const [serverOk, setServerOk] = useState(true);

  useEffect(() => {
    storage.loadAll().then(() => {
      setReady(true);
      setServerOk(storage.isServerReachable());
    });
  }, []);

  return { ready, serverOk };
}
