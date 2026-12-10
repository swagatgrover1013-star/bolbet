import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/ui/Icon";
import Section from "../components/ui/Section";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState } from "../components/ui/StateViews";
import BetCard from "../components/bets/BetCard";
import GithubViewer from "../components/profile/GithubViewer";
import { selectBets } from "../store/betsSlice";
import { selectClout } from "../store/walletSlice";
import { usersApi } from "../api/usersApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks/useAsync";
import { YEAR_LABEL } from "../data/constants";
import { avatarUrl, timeAgo } from "../utils/format";

const REASON_LABEL = {
  WELCOME: "Welcome bonus", VOTE_BONUS: "Voted", BET_WIN: "Called it", BET_LOSS: "Wrong call", ADJUSTMENT: "Adjustment"
};

export default function ProfilePage() {
  const { user, logout, checking } = useAuth();

  if (!user) {
    return (
      <Section title="Your profile">
        <EmptyState title={checking ? "Loading your profile…" : "You're browsing as a guest"}>
          {!checking && (
            <div className="hero-buttons" style={{ marginTop: 6 }}>
              <Link to="/login" className="btn">Log in</Link>
              <Link to="/join" className="btn-outline">Join, +100 clout</Link>
            </div>
          )}
        </EmptyState>
      </Section>
    );
  }
  return <Profile user={user} logout={logout} />;
}

function Profile({ user, logout }) {
  const bets = useSelector(selectBets);
  const clout = useSelector(selectClout);
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState("badges");

  // Numbers computed in MySQL: view v_user_stats -> fn_user_accuracy, fn_win_streak
  const stats = useAsync();
  const badges = useAsync();
  const ledger = useAsync();
  const { run: runStats } = stats;
  const { run: runBadges } = badges;
  const { run: runLedger } = ledger;

  useEffect(() => {
    runStats(() => usersApi.stats().then(r => r.data));
    runBadges(() => usersApi.badges().then(r => r.data));
    runLedger(() => usersApi.ledger().then(r => r.data));
  }, [clout, runStats, runBadges, runLedger]);         // refresh when your clout changes

  const myBets = bets.filter(b => b.myVote);
  const created = bets.filter(b => b.creatorId === user.id);
  const s = stats.data;

  async function handleLogout() {
    await logout();
    toast("Logged out", "info");
    navigate("/");
  }

  return (
    <Section title="Your profile">
      <div className="profile">
        <img src={avatarUrl(user.avatar)} alt="Your avatar" />
        <div className="who">
          <h3>{user.fullName}</h3>
          <p>@{user.username} · {user.college}{user.year ? ", " + YEAR_LABEL[user.year] : ""}</p>
          {user.interests.length > 0 && (
            <div className="tag-row" style={{ marginTop: 8 }}>{user.interests.map(i => <span className="tag" key={i}>{i}</span>)}</div>
          )}
        </div>
        <div className="numbers">
          <div><b>{s ? s.betsPlaced : "…"}</b><span>Bets placed</span></div>
          <div><b>{s ? s.streak : "…"}</b><span>Streak</span></div>
          <div><b>{s ? (s.accuracy == null ? "-" : s.accuracy + "%") : "…"}</b><span>Accuracy</span></div>
          <div><b>{(clout ?? user.clout).toLocaleString()}</b><span>{s ? s.rankTitle : "Clout"}</span></div>
        </div>
      </div>
      {stats.status === "error" && <div className="grid" style={{ marginBottom: 20 }}><ErrorState message={stats.error} onRetry={stats.retry} /></div>}

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "badges", label: "Badges" },
        { id: "bets", label: "My calls", count: myBets.length },
        { id: "created", label: "Bets I made", count: created.length },
        { id: "ledger", label: "Clout history" },
        { id: "github", label: "GitHub" }
      ]} />

      {tab === "badges" && (
        badges.status === "error"
          ? <div className="grid"><ErrorState message={badges.error} onRetry={badges.retry} /></div>
          : <div className="badges">
              {(badges.data || []).map(badge => (
                <div className={"badge" + (badge.unlocked ? " unlocked" : "")} key={badge.id}>
                  <Icon name={badge.icon} color="var(--lime)" />
                  <div className="title">{badge.title}</div>
                  <div className="need">{badge.unlocked ? "Unlocked " + timeAgo(badge.earnedAt) : badge.need + " bets to unlock"}</div>
                </div>
              ))}
            </div>
      )}

      {tab === "bets" && (
        myBets.length === 0
          ? <EmptyState title="No calls yet"><Link to="/bets" className="btn">Go vote on something</Link></EmptyState>
          : myBets.map(bet => {
              let text = "Open", cls = "";
              if (bet.closed) {
                if (bet.payout > 0) { text = "Won +" + bet.payout; cls = "win"; }
                else { text = "Lost " + Math.abs(bet.payout); cls = "loss"; }
              }
              return (
                <div className="my-bet" key={bet.id}>
                  <span className="q">{bet.question}</span>
                  <span className="pick">You: {bet.myVote === "A" ? bet.optionA : bet.optionB}</span>
                  <span className={"status " + cls}>{text}</span>
                </div>
              );
            })
      )}

      {tab === "created" && (
        created.length === 0
          ? <EmptyState title="You haven't posted a bet">Use the + New Bet button, or turn a TV show into one on Discover.</EmptyState>
          : <div className="grid">{created.map(bet => <BetCard key={bet.id} bet={bet} />)}</div>
      )}

      {tab === "ledger" && (
        ledger.status === "error"
          ? <div className="grid"><ErrorState message={ledger.error} onRetry={ledger.retry} /></div>
          : <div className="list-box">
              {(ledger.data || []).map(entry => (
                <div className="row" key={entry.id}>
                  <div className="grow">
                    <div className="name">{REASON_LABEL[entry.reason] || entry.reason}</div>
                    <div className="role">{entry.question ? entry.question + " · " : ""}{timeAgo(entry.createdAt)}</div>
                  </div>
                  <span className="score" style={{ color: entry.amount < 0 ? "var(--pink)" : undefined }}>
                    {entry.amount > 0 ? "+" : ""}{entry.amount}
                  </span>
                </div>
              ))}
            </div>
      )}

      {tab === "github" && <GithubViewer />}

      <div style={{ display: "flex", gap: 20 }}>
        <button className="link-btn" onClick={handleLogout}>Log out</button>
      </div>
    </Section>
  );
}
