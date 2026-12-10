export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export const shorten = (text, max = 30) => (text.length > max ? text.slice(0, max) + "..." : text);
export const totalVotes = bet => bet.votesA + bet.votesB;
export const byVotes = (x, y) => totalVotes(y) - totalVotes(x);
export const stripHtml = html => (html || "").replace(/<[^>]+>/g, "");
export const avatarUrl = seed =>
  "https://api.dicebear.com/7.x/adventurer/svg?seed=" + encodeURIComponent(seed || "you") + "&backgroundColor=1b1730";

export function formatTimeLeft(ms) {
  if (ms <= 0) return "closing...";
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  if (hours >= 24) return Math.floor(hours / 24) + "d " + (hours % 24) + "h left";
  if (hours > 0) return hours + "h " + (totalMinutes % 60) + "m left";
  if (totalMinutes > 0) return totalMinutes + "m left";
  return Math.ceil(ms / 1000) + "s left";
}

export function timeAgo(timestamp) {
  const minutes = Math.floor((Date.now() - timestamp) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + "m ago";
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? hours + "h ago" : Math.floor(hours / 24) + "d ago";
}
