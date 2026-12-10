import { createContext, useCallback, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import NewBetModal from "../components/bets/NewBetModal";

/* Any page can open the "new bet" modal, optionally pre-filled. */
const ComposerContext = createContext(null);
export const useComposer = () => useContext(ComposerContext);

export function ComposerProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [state, setState] = useState({ open: false, prefill: null });

  const openComposer = useCallback((prefill = null) => {
    if (!user) {
      toast("Log in to post a bet", "info");
      navigate("/login");
      return;
    }
    setState({ open: true, prefill });
  }, [user, toast, navigate]);

  const closeComposer = useCallback(() => setState(s => ({ ...s, open: false })), []);

  return (
    <ComposerContext.Provider value={openComposer}>
      {children}
      <NewBetModal open={state.open} prefill={state.prefill} onClose={closeComposer} />
    </ComposerContext.Provider>
  );
}
