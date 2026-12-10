import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import ScrollToTop from "./components/layout/ScrollToTop";
import ApiStatusBanner from "./components/layout/ApiStatusBanner";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import HomePage from "./pages/HomePage";
import BetsPage from "./pages/BetsPage";
import DiscoverPage from "./pages/DiscoverPage";
import WallPage from "./pages/WallPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import ProfilePage from "./pages/ProfilePage";
import JoinPage from "./pages/JoinPage";
import LoginPage from "./pages/LoginPage";
import HowPage from "./pages/HowPage";
import LabPage from "./pages/LabPage";
import NotFoundPage from "./pages/NotFoundPage";
import { fetchBets, selectBets } from "./store/betsSlice";
import { fetchFeed } from "./store/feedSlice";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import { useSettings } from "./context/SettingsContext";
import { useInterval } from "./hooks/useInterval";

const POLL_MS = 15000;

export default function App() {
  const dispatch = useDispatch();
  const bets = useSelector(selectBets);
  const { user, checking } = useAuth();
  const toast = useToast();
  const { play } = useSettings();
  const location = useLocation();
  const userId = user ? user.id : null;

  // Load bets + feed at start and whenever a different user logs in or out
  // (the server adds "your vote" and "your clout" for the logged-in user).
  useEffect(() => {
    if (checking) return;
    dispatch(fetchBets({ force: true }));
    dispatch(fetchFeed());
  }, [dispatch, userId, checking]);

  // Poll so new bets, other people's votes and results show up by themselves.
  useInterval(() => {
    dispatch(fetchBets());
    dispatch(fetchFeed());
  }, POLL_MS);

  // When the next open bet's timer runs out, ask the server straight away
  // (it resolves expired bets before answering).
  useEffect(() => {
    const now = Date.now();
    const next = bets.filter(b => !b.closed && b.closesAt > now).map(b => b.closesAt).sort((a, b) => a - b)[0];
    if (!next || next - now > POLL_MS) return;
    const timer = setTimeout(() => { dispatch(fetchBets()); dispatch(fetchFeed()); }, next - now + 1500);
    return () => clearTimeout(timer);
  }, [bets, dispatch]);

  // Toast the result of any bet you voted on that just resolved.
  const previous = useRef({ userId, open: new Set() });
  useEffect(() => {
    const before = previous.current;
    if (before.userId === userId) {
      bets.forEach(bet => {
        if (bet.closed && bet.myVote && before.open.has(bet.id)) {
          if (bet.payout > 0) { toast("You called it! +" + bet.payout + " clout"); play(880); }
          else { toast("Wrong call. " + bet.payout + " clout", "error"); play(300); }
        }
      });
    }
    previous.current = { userId, open: new Set(bets.filter(b => !b.closed && b.myVote).map(b => b.id)) };
  }, [bets, userId, toast, play]);

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <ApiStatusBanner />
      <main>
        <ErrorBoundary key={location.pathname}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/bets" element={<BetsPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/wall" element={<WallPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/join" element={<JoinPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/how" element={<HowPage />} />
            <Route path="/lab" element={<LabPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </>
  );
}
