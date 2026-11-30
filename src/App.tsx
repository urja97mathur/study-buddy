import { useEffect, useState } from 'react';
import './styles.css';
import { Gallery } from './dev/Gallery';

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export function App() {
  const hash = useHash();
  return <div className="app">{hash === '#gallery' ? <Gallery /> : <p style={{ padding: 24 }}>Study Buddy</p>}</div>;
}
