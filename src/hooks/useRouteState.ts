import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

/** Hands over navigation state once, also when the page is already open, and clears it so Back and reload do not repeat it. */
export function useRouteState<T>(open: (state: T) => void) {
  const { state, pathname, search } = useLocation() as { state: T | null; pathname: string; search: string };
  const navigate = useNavigate();
  const [taken, setTaken] = useState<T | null>(null);
  if (state !== null && state !== taken) {
    setTaken(state);
    open(state);
  }
  useEffect(() => {
    if (state !== null) void navigate(pathname + search, { replace: true, state: null });
  }, [state, pathname, search, navigate]);
}
