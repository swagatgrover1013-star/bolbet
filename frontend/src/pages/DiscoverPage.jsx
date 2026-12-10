import { useMemo, useState } from "react";
import Section from "../components/ui/Section";
import SearchBox from "../components/ui/SearchBox";
import Dropdown from "../components/ui/Dropdown";
import { EmptyState, ErrorState, Skeletons } from "../components/ui/StateViews";
import ShowCard from "../components/shows/ShowCard";
import { useDebounce } from "../hooks/useDebounce";
import { useShowSearch } from "../hooks/useShowSearch";
import { useShowBrowser } from "../hooks/useShowBrowser";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";

/* TVMaze: debounced search + infinite scroll (third-party API, no backend involved). */
const GENRES = ["All", "Drama", "Comedy", "Thriller", "Romance", "Science-Fiction", "Action", "Crime", "Horror"];
const SORTS = [
  { value: "default", label: "Best match" }, { value: "rating", label: "Top rated" },
  { value: "newest", label: "Newest" }, { value: "name", label: "A to Z" }
];

export default function DiscoverPage() {
  const [input, setInput] = useState("");
  const query = useDebounce(input.trim(), 450);
  const searching = query.length > 0;
  const search = useShowSearch(query);
  const browser = useShowBrowser();
  const [genre, setGenre] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  const source = searching ? search.data : browser.items.slice(0, browser.visible);
  const shows = useMemo(() => {
    let list = genre === "All" ? source : source.filter(s => (s.genres || []).includes(genre));
    const rate = s => (s.rating && s.rating.average) || 0;
    if (sortBy === "rating") list = [...list].sort((a, b) => rate(b) - rate(a));
    else if (sortBy === "newest") list = [...list].sort((a, b) => (b.premiered || "").localeCompare(a.premiered || ""));
    else if (sortBy === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [source, genre, sortBy]);

  const scrollEnabled = !searching && browser.hasMore && browser.status !== "error";
  const sentinelRef = useInfiniteScroll(browser.loadMore, scrollEnabled,
                                        [browser.visible, browser.items.length, browser.status, genre]);

  let body;
  if (searching) {
    if (search.status === "loading") body = <Skeletons count={6} height={170} />;
    else if (search.status === "error") body = <ErrorState message={search.error} onRetry={search.retry} />;
    else if (shows.length === 0) body = <EmptyState title={'Nothing for "' + query + '"'}>Check the spelling or try another genre.</EmptyState>;
    else body = shows.map(show => <ShowCard key={show.id} show={show} />);
  } else if (browser.items.length === 0 && browser.status !== "error") {
    body = <Skeletons count={6} height={170} />;
  } else {
    body = shows.map(show => <ShowCard key={show.id} show={show} />);
  }

  return (
    <Section title="Discover" subtitle="Search any TV show and turn it into a bet. Scroll forever, we'll keep loading.">
      <div className="filters">
        <SearchBox value={input} onChange={setInput} placeholder="Search shows... 'friends', 'kota', 'office'"
                   pending={input.trim() !== query} />
        <Dropdown label="Genre" items={GENRES.map(g => ({ value: g, label: g }))} value={genre} onSelect={setGenre} align="right" />
        <Dropdown label="Sort" items={SORTS} value={sortBy} onSelect={setSortBy} align="right" />
      </div>
      {searching && search.status === "success" && (
        <p className="result-meta">{shows.length} result{shows.length === 1 ? "" : "s"} for "{query}"</p>
      )}

      <div className="grid">{body}</div>

      {!searching && (
        <>
          {browser.status === "loading" && browser.items.length > 0 && (
            <div className="load-row"><span className="spinner" /> Loading more shows…</div>
          )}
          {browser.status === "error" && (
            <div className="grid" style={{ marginTop: 18 }}>
              <ErrorState title="Couldn't load more shows" message={browser.error} onRetry={browser.retry} />
            </div>
          )}
          {scrollEnabled && <div ref={sentinelRef} className="sentinel" />}
          {!browser.hasMore && <div className="load-row">That's every show. You've reached the end.</div>}
        </>
      )}
      <p className="credit">TV data from <a href="https://www.tvmaze.com/api" target="_blank" rel="noopener noreferrer">TVMaze</a> (CC BY-SA).</p>
    </Section>
  );
}
