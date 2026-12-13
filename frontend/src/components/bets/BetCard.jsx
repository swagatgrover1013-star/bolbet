import { lazy, memo, Suspense, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Icon from "../ui/Icon";
import OptionButton from "./OptionButton";
import Countdown from "./Countdown";
import { voteOnBet, deleteBet, toggleReaction } from "../../store/betsSlice";
import { fetchFeed } from "../../store/feedSlice";
import { useToast } from "../../context/ToastContext";
import { useSettings } from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import { useHasPassed } from "../../hooks/useHasPassed";
import { CATEGORY_COLOUR, CATEGORY_ICON, REACTIONS } from "../../data/constants";
import { totalVotes } from "../../utils/format";

// Lazy loading: the share modal (canvas drawing code) is only downloaded
// the first time someone opens it, not with every bet card.
const ShareModal = lazy(() => import("./ShareModal"));

function BetCard({ bet }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { play } = useSettings();
  const { user } = useAuth();
  const timeIsUp = useHasPassed(bet.closesAt);              // flips once, no per-second re-render
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);

  const total = totalVotes(bet);
  const percentA = total === 0 ? 50 : Math.round(bet.votesA / total * 100);
  const showBars = bet.myVote !== null || bet.closed;     // percentages appear after you vote
  const expired = !bet.closed && timeIsUp;                 // waiting for the server to resolve it
  const mine = Boolean(user && bet.creatorId === user.id);

  function requireLogin(action) {
    if (user) return true;
    toast("Log in to " + action, "info");
    navigate("/login");
    return false;
  }

  async function handleVote(side) {
    if (busy || !requireLogin("vote")) return;
    setBusy(true);
    try {
      await dispatch(voteOnBet({ id: bet.id, side })).unwrap();
      play(560);
      toast("Vote placed, +10 clout");
      dispatch(fetchFeed());
    } catch (message) {
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleReact(type) {
    if (!requireLogin("react")) return;
    try {
      await dispatch(toggleReaction({ id: bet.id, type })).unwrap();
      play(880);
    } catch (message) {
      toast(message, "error");
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this bet? Everyone's votes on it go too.")) return;
    try {
      await dispatch(deleteBet(bet.id)).unwrap();
      toast("Bet deleted", "info");
    } catch (message) {
      toast(message, "error");
    }
  }

  let footRight = expired ? "Resolving..." : "Pick a side";
  if (bet.closed && bet.myVote) {
    footRight = bet.payout > 0
      ? <span className="result win">You won +{bet.payout} clout</span>
      : <span className="result loss">You lost {Math.abs(bet.payout)} clout</span>;
  } else if (bet.closed) {
    footRight = "Closed";
  } else if (bet.myVote) {
    footRight = "You picked " + (bet.myVote === "A" ? bet.optionA : bet.optionB);
  }

  return (
    <article className="bet">
      <div className="bet-top">
        <span className="category">{bet.category}</span>
        <Countdown closesAt={bet.closesAt} closed={bet.closed} />
      </div>
      <Icon name={CATEGORY_ICON[bet.category] || "dice"} size={28} color={CATEGORY_COLOUR[bet.category]} />
      <div className="question">{bet.question}</div>
      <div className="by">{bet.creator ? "by @" + bet.creator : "by the house"}</div>

      <OptionButton side="A" label={bet.optionA} percent={percentA} showBars={showBars}
                    picked={bet.myVote === "A"} won={bet.winner === "A"}
                    disabled={showBars || busy || expired} onClick={() => handleVote("A")} />
      <OptionButton side="B" label={bet.optionB} percent={100 - percentA} showBars={showBars}
                    picked={bet.myVote === "B"} won={bet.winner === "B"}
                    disabled={showBars || busy || expired} onClick={() => handleVote("B")} />

      <div className="bet-foot"><span>{total} votes</span><span>{footRight}</span></div>

      <div className="reactions">
        {REACTIONS.map(([key, text, icon]) => (
          <button key={key} className={"react" + (bet.myReactions.includes(key) ? " on" : "")}
                  aria-label={text} title={text} aria-pressed={bet.myReactions.includes(key)}
                  onClick={() => handleReact(key)}>
            <Icon name={icon} size={14} /> {bet.reactions[key]}
          </button>
        ))}
        {bet.myVote && (
          <button className="react push-right" onClick={() => setSharing(true)}><Icon name="share" size={14} /> Share</button>
        )}
        {mine && (
          <button className={"react danger" + (bet.myVote ? "" : " push-right")} onClick={handleDelete} aria-label="Delete bet">
            <Icon name="trash" size={14} />
          </button>
        )}
      </div>

      {sharing && (
        <Suspense fallback={null}>
          <ShareModal bet={bet} open={sharing} onClose={() => setSharing(false)} />
        </Suspense>
      )}
    </article>
  );
}

/*
 * React.memo: skip re-rendering a card when its `bet` prop is the same object.
 * Redux Toolkit (Immer) keeps unchanged bets as the same object after an update,
 * so typing in the search box or voting on ONE bet no longer re-renders every card.
 */
export default memo(BetCard);
