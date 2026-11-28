import { useEffect } from "react";
import { useBlocker } from "react-router-dom";

export default function useOrderExitGuard(shouldBlock, allowNavigation) {
  const blocker = useBlocker(() => {
    if (allowNavigation.current) { allowNavigation.current = false; return false; }
    return shouldBlock;
  });
  useEffect(() => {
    if (!shouldBlock) return;
    const beforeUnload = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [shouldBlock]);
  return blocker;
}
