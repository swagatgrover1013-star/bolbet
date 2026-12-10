import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import Section from "../components/ui/Section";
import SearchBox from "../components/ui/SearchBox";
import Dropdown from "../components/ui/Dropdown";
import Pagination from "../components/ui/Pagination";
import { EmptyState, ErrorState, Skeletons } from "../components/ui/StateViews";
import BetCard from "../components/bets/BetCard";
import { fetchBets, selectBets, selectBetsError, selectBetsStatus } from "../store/betsSlice";
import { useComposer } from "../context/ComposerContext";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import { CATEGORIES } from "../data/constants";
import { byVotes, totalVotes } from "../utils/format";

const SORTS = [
  { value: "trending", label: "Trending" }, { value: "closing", label: "Closing soon" },
  { value: "newest", label: "Newest" }, { value: "split", label: "Most divided" }
];
const STATUS = [
  { value: "all", label: "Everything" }, { value: "open", label: "Open only" },
  { value: "voted", label: "I voted" }, { value: "mine", label: "I posted" }, { value: "closed", label: "Closed" }
];
const PER_PAGE = 6;

export default function BetsPage() {
  const dispatch = useDispatch();
  const bets = useSelector(selectBets);
  const loadStatus = useSelector(selectBetsStatus);
  const loadError = useSelector(selectBetsError);
  const openComposer = useComposer();
  const { user } = useAuth();

  // The category lives in the URL (#/bets?cat=Sports) so tiles on Home can link to it.
  const [params, setParams] = useSearchParams();
  const category = CATEGORIES.includes(params.get("cat")) ? params.get("cat") : "All";
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search.trim().toLowerCase(), 300);
  const [sortBy, setSortBy] = useState(params.get("sort") || "trending");
  const [status, setStatus] = useState("all");

  // Derived state: when any filter changes the "key" changes and we're back on page 1.
  const filterKey = [category, debounced, sortBy, status].join("|");
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;

  const list = useMemo(() => {
    const result = bets.filter(bet => {
      if (category !== "All" && bet.category !== category) return false;
      if (status === "open" && bet.closed) return false;
      if (status === "closed" && !bet.closed) return false;
      if (status === "voted" && !bet.myVote) return false;
      if (status === "mine" && (!user || bet.creatorId !== user.id)) return false;
      if (!debounced) return true;
      const haystack = (bet.question + " " + bet.optionA + " " + bet.optionB + " " + bet.category).toLowerCase();
      return haystack.includes(debounced);
    });
    const split = b => Math.abs(50 - (totalVotes(b) ? b.votesA / totalVotes(b) * 100 : 50));
    if (sortBy === "closing") result.sort((x, y) => (x.closed - y.closed) || (x.closesAt - y.closesAt));
    else if (sortBy === "newest") result.sort((x, y) => y.createdAt - x.createdAt);
    else if (sortBy === "split") result.sort((x, y) => split(x) - split(y));
    else result.sort(byVotes);
    return result;
  }, [bets, category, debounced, sortBy, status, user]);

  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visible = list.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  function goToPage(p) { setPaging({ key: filterKey, page: p }); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function chooseCategory(cat) { setParams(cat === "All" ? {} : { cat }); }

  let body;
  if (loadStatus === "loading" || loadStatus === "idle") body = <Skeletons count={6} />;
  else if (loadStatus === "failed") body = <ErrorState message={loadError} onRetry={() => dispatch(fetchBets({ force: true }))} />;
  else if (visible.length === 0) body = <EmptyState title="No bets match that">Try another search, category or filter.</EmptyState>;
  else body = visible.map(bet => <BetCard key={bet.id} bet={bet} />);

  return (
    <Section title="The board" subtitle="Pick a side. You can't un-vote, so choose wisely."
             action={<button className="btn" onClick={() => openComposer(category !== "All" ? { category } : null)}>+ New Bet</button>}>
      <div className="filters">
        <SearchBox value={search} onChange={setSearch} placeholder="Search bets... 'wifi', 'quiz', 'drama'"
                   pending={search.trim().toLowerCase() !== debounced} />
        <Dropdown label="Show" items={STATUS} value={status} onSelect={setStatus} align="right" />
        <Dropdown label="Sort" items={SORTS} value={sortBy} onSelect={setSortBy} align="right" />
      </div>

      <div className="chips">
        {CATEGORIES.map(cat => (
          <button key={cat} className={"chip" + (cat === category ? " active" : "")} onClick={() => chooseCategory(cat)}>{cat}</button>
        ))}
      </div>

      {list.length > 0 && (
        <p className="result-meta">
          Showing {(safePage - 1) * PER_PAGE + 1}–{Math.min(safePage * PER_PAGE, list.length)} of {list.length} bets
        </p>
      )}

      <div className="grid">{body}</div>

      <Pagination page={safePage} totalPages={totalPages} onChange={goToPage} />
    </Section>
  );
}
