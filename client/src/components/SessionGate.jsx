import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { sessionCleared, sessionSet } from "../redux/store";
import { api } from "../services/api";

export function SessionGate({ children }) {
  const dispatch = useDispatch();

  useEffect(() => {
    let active = true;
    api.get("/auth/session")
      .then(({ data }) => active && dispatch(sessionSet(data)))
      .catch(() => active && dispatch(sessionCleared()));
    return () => { active = false; };
  }, [dispatch]);

  return children;
}
