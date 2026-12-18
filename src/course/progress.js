// Remembers which lessons the learner has finished, in this browser only.
import { useEffect, useState } from 'react';

const KEY = 'gis-course-progress-v1';
const listeners = new Set();

function read() {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function setDone(id, done) {
  const s = read();
  if (done) s.add(id);
  else s.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* storage may be unavailable (private mode); progress just isn't kept */
  }
  listeners.forEach((fn) => fn(new Set(s)));
}

export function useProgress() {
  const [done, setState] = useState(() => read());
  useEffect(() => {
    listeners.add(setState);
    return () => listeners.delete(setState);
  }, []);
  return done;
}
