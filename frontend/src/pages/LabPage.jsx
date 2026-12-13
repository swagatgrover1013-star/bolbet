import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Icon from "../components/ui/Icon";
import Section from "../components/ui/Section";
import Tabs from "../components/ui/Tabs";
import { ErrorState } from "../components/ui/StateViews";
import { metaApi } from "../api/metaApi";
import { useActionLog } from "../hooks/useActionLog";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";

const HOOKS_USED = [
  ["useDebounce", "Waits until typing stops before searching (Bets, Discover, Wall, username check)."],
  ["useLocalStorage", "useState that survives a refresh (sound setting, login token)."],
  ["useForm", "Values, touched fields, validation errors and submit for every form."],
  ["useUsernameCheck", "Async validation: asks the backend if a username is free, cancels stale requests."],
  ["useAsync", "Loading / success / error / retry for one-off requests (profile, leaderboard, GitHub)."],
  ["useShowSearch", "Searches TVMaze, cancels the previous request with AbortController."],
  ["useShowBrowser", "useReducer-based paging through the TVMaze catalogue."],
  ["useInfiniteScroll", "IntersectionObserver on a sentinel div to load more on scroll."],
  ["useInterval", "Polls the backend for new bets, results and feed items."],
  ["useClickOutside", "Closes dropdowns when you click elsewhere."],
  ["useNow", "One shared clock for every countdown, via useSyncExternalStore."],
  ["useActionLog", "Subscribes to the Redux logger middleware (the Action log tab)."],
  ["useHasPassed", "Flips to true once at a given time (bet closing) instead of re-rendering every second."],
  ["useSortableData", "Memoised column sorting for the dashboard table; empty values always last."],
  ["useRenderCount", "Counts a component's renders for the Performance lab, without causing extra renders."]
];

const DB_OBJECTS = [
  ["Tables (17)", "users, colleges, categories, user_interests, sessions, bets, votes, reactions, clout_ledger, badges, user_badges, posts, tags, post_tags, post_likes, activity_feed, audit_log"],
  ["Procedures", "sp_register_user, sp_create_bet, sp_place_vote, sp_toggle_reaction, sp_resolve_bet, sp_resolve_expired_bets, sp_delete_bet, sp_get_leaderboard, sp_generate_bots, sp_seed_bot_votes, sp_cleanup_sessions"],
  ["Functions", "fn_time_left, fn_vote_share, fn_user_accuracy, fn_win_streak (cursor), fn_rank_title"],
  ["Triggers", "users (before/after insert), clout_ledger (before/after insert), bets (before insert/update, after insert/update/delete), votes (after insert), posts (after insert, before/after update, after delete)"],
  ["Views", "v_bet_summary, v_open_bets (WITH CHECK OPTION), v_leaderboard_weekly, v_leaderboard_alltime, v_user_stats, v_wall_posts, v_category_stats, v_public_profiles, v_db_overview"],
  ["Events", "ev_resolve_expired_bets (every minute), ev_cleanup_sessions (daily)"],
  ["Accounts", "bolbet_app (the API, least privilege), bolbet_analyst (read-only views)"]
];

const LAYERS = [
  { title: "MySQL (the source of truth)", colour: "var(--lime)", icon: "database",
    text: "Bets, votes, clout, posts and users live in 17 normalised tables. Procedures do the multi-step work in transactions, triggers keep totals and the feed in step." },
  { title: "Node.js + Express API", colour: "var(--purple)", icon: "code",
    text: "Checks the login token, validates input, then calls a stored procedure or reads a view. SQL errors raised with SIGNAL come back as readable messages." },
  { title: "Redux Toolkit (shared client cache)", colour: "var(--cyan)", icon: "layers",
    text: "bets, wallet, feed and wall slices. createAsyncThunk talks to the API; extraReducers let the wallet react to votes." },
  { title: "Context + local state", colour: "var(--pink)", icon: "share",
    text: "Auth, toasts, sound and the bet composer live in Context. Search text, open tabs and modals stay in local useState." }
];

export default function LabPage() {
  const [tab, setTab] = useState("arch");
  const state = {
    bets: useSelector(s => s.bets),
    wallet: useSelector(s => s.wallet),
    feed: useSelector(s => s.feed),
    wall: useSelector(s => s.wall)
  };
  const log = useActionLog();
  const { user } = useAuth();
  const { soundOn } = useSettings();
  const overview = useAsync();
  const { run } = overview;

  useEffect(() => {
    if (tab === "db") run(() => metaApi.dbOverview().then(r => r.data));
  }, [tab, run]);

  const snapshot = {
    bets: {
      status: state.bets.status,
      total: state.bets.items.length,
      open: state.bets.items.filter(b => !b.closed).length,
      votedByYou: state.bets.items.filter(b => b.myVote).length
    },
    wallet: state.wallet,
    feed: { items: state.feed.items.length, latest: state.feed.items[0] && state.feed.items[0].text },
    wall: {
      status: state.wall.status, page: state.wall.page, query: state.wall.query, total: state.wall.total,
      loadedPosts: state.wall.items.length, busyIds: state.wall.busyIds
    }
  };

  return (
    <Section title="Under the hood" subtitle="How the app and its database fit together, with live data.">
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "arch", label: "Architecture" }, { id: "db", label: "Database" }, { id: "store", label: "Live store" },
        { id: "log", label: "Action log", count: log.length }, { id: "hooks", label: "Hooks" }
      ]} />

      {tab === "arch" && (
        <>
          <div className="grid">
            {LAYERS.map(l => (
              <div className="card" key={l.title}>
                <Icon name={l.icon} color={l.colour} />
                <h4>{l.title}</h4><p>{l.text}</p>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 18 }}>
            <h4>A vote, end to end</h4>
            <p>Click an option → Redux thunk voteOnBet → POST /api/bets/:id/vote → CALL sp_place_vote → locks the bet row,
               inserts into votes and clout_ledger in one transaction → triggers update users.clout, write the feed and
               award badges → the API returns the fresh bet and clout → Redux updates every card on screen.</p>
          </div>
        </>
      )}

      {tab === "db" && (
        <div className="grid">
          <div>
            <h4 style={{ marginBottom: 10 }}>Rows per table (view v_db_overview)</h4>
            {overview.status === "error"
              ? <ErrorState message={overview.error} onRetry={overview.retry} />
              : <div className="list-box">
                  {(overview.data || []).map(r => (
                    <div className="log-row" key={r.table}><span className="type">{r.table}</span><span className="n">{r.rows}</span></div>
                  ))}
                </div>}
          </div>
          <div>
            <h4 style={{ marginBottom: 10 }}>Database objects</h4>
            <div className="list-box">
              <table className="hook-table"><tbody>
                {DB_OBJECTS.map(([name, text]) => <tr key={name}><td>{name}</td><td>{text}</td></tr>)}
              </tbody></table>
            </div>
          </div>
        </div>
      )}

      {tab === "store" && (
        <div className="grid">
          <div><h4 style={{ marginBottom: 10 }}>Redux store</h4><pre className="code">{JSON.stringify(snapshot, null, 2)}</pre></div>
          <div><h4 style={{ marginBottom: 10 }}>Context values</h4>
            <pre className="code">{JSON.stringify({ auth: user ? { id: user.id, username: user.username, college: user.college, github: user.github || null } : null, settings: { soundOn } }, null, 2)}</pre>
          </div>
        </div>
      )}

      {tab === "log" && (
        <div className="list-box">
          {log.length === 0
            ? <p style={{ padding: 16, color: "var(--text-dim)" }}>No actions yet. Vote on a bet or open the Wall, then come back.</p>
            : log.map(entry => (
                <div className="log-row" key={entry.id}><span className="t">{entry.time}</span><span className="type">{entry.type}</span></div>
              ))}
        </div>
      )}

      {tab === "hooks" && (
        <div className="list-box">
          <table className="hook-table"><tbody>
            {HOOKS_USED.map(([name, text]) => <tr key={name}><td>{name}</td><td>{text}</td></tr>)}
          </tbody></table>
        </div>
      )}
    </Section>
  );
}
