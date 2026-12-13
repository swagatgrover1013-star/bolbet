import { memo } from "react";
import { useNow } from "../../hooks/useNow";
import { formatTimeLeft } from "../../utils/format";

/*
 * The only part of a bet card that changes every second.
 * Keeping the clock subscription in this small component means a tick
 * re-renders one <span>, not the whole card with its buttons and modal.
 * Closed bets render a static label and never subscribe to the clock.
 */
function LiveCountdown({ closesAt }) {
  const msLeft = closesAt - useNow();
  return <span className={"timer" + (msLeft < 3600000 ? " soon" : "")}>{formatTimeLeft(msLeft)}</span>;
}

function Countdown({ closesAt, closed }) {
  if (closed) return <span className="timer soon">CLOSED</span>;
  return <LiveCountdown closesAt={closesAt} />;
}

export default memo(Countdown);
