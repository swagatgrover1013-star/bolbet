import Icon from "../ui/Icon";
import { useComposer } from "../../context/ComposerContext";
import { shorten, stripHtml } from "../../utils/format";

/* One TV show from TVMaze, with a button that turns it into a bet. */
export default function ShowCard({ show }) {
  const openComposer = useComposer();
  const year = show.premiered ? show.premiered.slice(0, 4) : "—";
  const rating = show.rating && show.rating.average;
  const running = show.status === "Running";
  const name = shorten(show.name, 45);

  function makeBet() {
    openComposer(running
      ? { question: "Will " + name + " get another season?", optionA: "Renewed, easy", optionB: "Cancelled, RIP", category: "Pop Culture", hours: "72" }
      : { question: "Is " + name + " worth a full rewatch?", optionA: "Peak TV, yes", optionB: "Leave it in the past", category: "Pop Culture", hours: "24" });
  }

  return (
    <article className="show">
      {show.image
        ? <img src={show.image.medium} alt={show.name + " poster"} loading="lazy" />
        : <div className="no-img"><Icon name="tv" size={30} /></div>}
      <div>
        <h4>{show.name}</h4>
        <div className="meta">
          {year} · {rating ? "★ " + rating : "no rating"} · <span className={running ? "running" : "ended"}>{show.status}</span>
        </div>
        <div className="tag-row">{(show.genres || []).slice(0, 3).map(g => <span className="tag" key={g}>{g}</span>)}</div>
        {show.summary && <p className="summary">{stripHtml(show.summary)}</p>}
        <div className="show-actions">
          <button className="btn btn-sm" onClick={makeBet}>Bet on it</button>
          <a className="btn-outline btn-sm" href={show.url} target="_blank" rel="noopener noreferrer">
            Details <Icon name="external" size={13} />
          </a>
        </div>
      </div>
    </article>
  );
}
