import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Section from "../components/ui/Section";
import Tabs from "../components/ui/Tabs";
import { ErrorState } from "../components/ui/StateViews";
import { metaApi } from "../api/metaApi";
import { selectClout } from "../store/walletSlice";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { avatarUrl } from "../utils/format";

/* GET /api/leaderboard -> CALL sp_get_leaderboard(period, 10) -> views with RANK() */
export default function LeaderboardPage() {
  const [tab, setTab] = useState("weekly");
  const { user } = useAuth();
  const clout = useSelector(selectClout);           // refetch when your clout changes
  const board = useAsync();
  const { run } = board;

  useEffect(() => {
    run(() => metaApi.leaderboard(tab).then(res => res.data));
  }, [tab, clout, run]);

  const data = board.data;
  const rows = data ? [...data.rows, ...(data.me ? [data.me] : [])] : [];

  return (
    <Section title="Clout leaderboard" subtitle="These legends called it right more often than not.">
      <Tabs tabs={[{ id: "weekly", label: "This week" }, { id: "alltime", label: "All time" }]} active={tab} onChange={setTab} />

      {board.status === "error" && <div className="grid"><ErrorState message={board.error} onRetry={board.retry} /></div>}
      {board.status !== "error" && (
        <div className="list-box" style={{ opacity: board.status === "loading" ? 0.6 : 1 }}>
          {rows.length === 0 && board.status !== "loading" && (
            <p style={{ padding: 16, color: "var(--text-dim)" }}>Nobody has scored yet this period.</p>
          )}
          {rows.map(p => (
            <div className={"row" + (p.me ? " me" : "")} key={p.userId}>
              <span className={"rank" + (p.position === 1 ? " top" : "")}>#{p.position}</span>
              <img src={avatarUrl(p.avatar)} alt="" />
              <div className="grow">
                <div className="name">{p.fullName}{p.me ? " (you)" : ""}</div>
                <div className="role">@{p.username} · {p.title}</div>
              </div>
              <span className="score">{p.score.toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
      {!user && <p className="credit"><Link to="/join" style={{ textDecoration: "underline" }}>Join</Link> to see yourself on the board.</p>}
      {tab === "weekly" && <p className="credit">Weekly score = clout earned in the last 7 days (SUM over the clout ledger).</p>}
    </Section>
  );
}
