import { useEffect, useState, type ReactNode } from "react";

/** Starts a slide only once the transition lets it be seen, so no video or count begins in the dark. */
export function Arriving({ after, children }: { after: number; children: ReactNode }) {
  const [here, setHere] = useState(after === 0);
  useEffect(() => {
    if (here) return;
    const timer = setTimeout(() => setHere(true), after * 1000);
    return () => clearTimeout(timer);
  }, [here, after]);
  return here ? children : null;
}
