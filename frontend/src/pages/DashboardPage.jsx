import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Section from "../components/ui/Section";
import Tabs from "../components/ui/Tabs";
import Icon from "../components/ui/Icon";
import { ErrorState } from "../components/ui/StateViews";
import StatCard from "../components/dashboard/StatCard";
import BarChart from "../components/dashboard/BarChart";
import DataTable from "../components/dashboard/DataTable";
import { metaApi } from "../api/metaApi";
import { fetchBets, selectBets, selectBetsError, selectBetsStatus } from "../store/betsSlice";
import { selectBetStats, shareOfA } from "../store/selectors";
import { selectClout } from "../store/walletSlice";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { CATEGORIES } from "../data/constants";
import { shorten, totalVotes } from "../utils/format";

const PERIODS = [{ id: "weekly", label: "This week" }, { id: "alltime", label: "All time" }];

/*
 * Columns are defined OUTSIDE the component, so they are the same array on
 * every render. DataTable's sort callback depends on them; a new array each
 * render would recreate it and undo React.memo.
 */
const BET_COLUMNS = [
  { key: "question", label: "Question", render: b => <span title={b.question}>{shorten(b.question, 60)}</span> },
  { key: "category", label: "Category" },
  { key: "votes", label: "Votes", align: "right", defaultDirection: "desc", sortValue: totalVotes,
    render: b => totalVotes(b).toLocaleString() },
  { key: "split", label: "Split A / B", align: "right", sortValue: shareOfA,
    render: b => shareOfA(b) + "% / " + (100 - shareOfA(b)) + "%" },
  { key: "status", label: "Status", sortValue: b => (b.closed ? 1 : 0),
    render: b => (b.closed
      ? <span className="pill done">Closed · {b.winner === "A" ? b.optionA : b.winner === "B" ? b.optionB : "no winner"}</span>
      : <span className="pill live">Open</span>) },
  { key: "closesAt", label: "Closes", align: "right", defaultDirection: "desc",
    render: b => new Date(b.closesAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) }
];

export default function DashboardPage() {
  const dispatch = useDispatch();
  const bets = useSelector(selectBets);
  const betsStatus = useSelector(selectBetsStatus);
  const betsError = useSelector(selectBetsError);
  const stats = useSelector(selectBetStats);          // memoised selector
  const clout = useSelector(selectClout);
  const { user } = useAuth();

  const [period, setPeriod] = useState("weekly");
  const [category, setCategory] = useState("All");

  // Two independent requests, each with its own loading / error / retry state.
  const categories = useAsync();
  const board = useAsync();
  const loadCategories = categories.run;
  const loadBoard = board.run;

  useEffect(() => { loadCategories(() => metaApi.categories().then(res => res.data)); }, [loadCategories]);
  useEffect(() => { loadBoard(() => metaApi.leaderboard(period).then(res => res.data)); }, [loadBoard, period]);

  const refresh = useCallback(() => {
    dispatch(fetchBets({ force: true }));
    loadCategories(() => metaApi.categories().then(res => res.data));
    loadBoard(() => metaApi.leaderboard(period).then(res => res.data));
  }, [dispatch, loadCategories, loadBoard, period]);

  // useMemo: chart data only changes when the API answer changes, so the
  // memoised BarChart skips re-rendering when you sort the table, for example.
  const votesByCategory = useMemo(
    () => (categories.data || []).map(c => ({ label: c.name, value: c.totalVotes })).sort((x, y) => y.value - x.value),
    [categories.data]
  );
  const topPlayers = useMemo(
    () => (board.data ? board.data.rows : []).map(r => ({ label: "@" + r.username, value: r.score })),
    [board.data]
  );
  const tableRows = useMemo(
    () => (category === "All" ? bets : bets.filter(b => b.category === category)),
    [bets, category]
  );
  const categoryTabs = useMemo(
    () => CATEGORIES.map(c => ({ id: c, label: c, count: c === "All" ? bets.length : bets.filter(b => b.category === c).length })),
    [bets]
  );

  const betsLoading = betsStatus === "idle" || betsStatus === "loading";
  const busiest = votesByCategory[0];

  return (
    <Section title="Dashboard" subtitle="Live numbers from the MySQL database: bets, votes and who is winning."
             action={<button className="btn-outline" onClick={refresh}><Icon name="refresh" size={16} /> Refresh</button>}>

      {betsStatus === "failed" && (
        <div className="grid"><ErrorState message={betsError} onRetry={() => dispatch(fetchBets({ force: true }))} /></div>
      )}

      <div className="stat-grid">
        <StatCard label="Total bets" icon="dice" tone="purple" loading={betsLoading}
                  value={stats.total.toLocaleString()} hint={stats.live + " open · " + stats.closed + " closed"} />
        <StatCard label="Votes cast" icon="check" tone="cyan" loading={betsLoading}
                  value={stats.votes.toLocaleString()} hint={"about " + stats.avgVotes + " per bet"} />
        <StatCard label="Busiest category" icon="flame" tone="pink" loading={categories.status === "loading" && !busiest}
                  value={busiest ? busiest.label : "—"} hint={busiest ? busiest.value.toLocaleString() + " votes" : null} />
        {user
          ? <StatCard label="Your clout" icon="bolt" tone="lime" value={(clout ?? user.clout).toLocaleString()} hint={"@" + user.username} />
          : <StatCard label="Closest call" icon="aim" tone="lime" loading={betsLoading}
                      value={stats.mostDivided ? shareOfA(stats.mostDivided) + "% / " + (100 - shareOfA(stats.mostDivided)) + "%" : "—"}
                      hint={stats.mostDivided ? shorten(stats.mostDivided.question, 42) : null} />}
      </div>

      <div className="chart-grid">
        {categories.status === "error"
          ? <ErrorState title="Couldn't load categories" message={categories.error} onRetry={categories.retry} />
          : <BarChart title="Votes by category" data={votesByCategory}
                      loading={categories.status === "loading" && votesByCategory.length === 0} />}
        <div>
          <Tabs tabs={PERIODS} active={period} onChange={setPeriod} />
          {board.status === "error"
            ? <ErrorState title="Couldn't load the leaderboard" message={board.error} onRetry={board.retry} />
            : <BarChart title={"Top 10 by clout · " + (period === "weekly" ? "this week" : "all time")} data={topPlayers}
                        loading={board.status === "loading" && topPlayers.length === 0}
                        emptyText="Nobody has scored yet this period." />}
        </div>
      </div>

      <h3 className="dash-subhead">Every bet</h3>
      <Tabs tabs={categoryTabs} active={category} onChange={setCategory} />
      <DataTable columns={BET_COLUMNS} rows={tableRows} caption="All bets, sortable by any column"
                 initialSort={{ key: "votes", direction: "desc" }}
                 emptyText={betsLoading ? "Loading bets…" : "No bets in this category yet."} />
    </Section>
  );
}
