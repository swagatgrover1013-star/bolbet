/* Turn database rows (snake_case) into the JSON shape the React app uses. */

const toMs = date => (date ? new Date(date).getTime() : null);

export function mapBet(row, myReactions = []) {
  return {
    id: row.bet_id,
    question: row.question,
    optionA: row.option_a,
    optionB: row.option_b,
    category: row.category,
    votesA: row.votes_a,
    votesB: row.votes_b,
    reactions: { doubt: row.doubt, hype: row.hype, shook: row.shook },
    myReactions,
    myVote: row.my_vote || null,
    payout: row.my_payout ?? 0,
    closed: row.status === "CLOSED",
    winner: row.winning_option || null,
    createdAt: toMs(row.created_at),
    closesAt: toMs(row.closes_at),
    timeLeft: row.time_left,
    creatorId: row.creator_id,
    creator: row.creator_username || null
  };
}

export function mapUser(row, interests = []) {
  return {
    id: row.user_id,
    username: row.username,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || "",
    collegeId: row.college_id,
    college: row.college || "",
    year: row.year_of_study,
    interests,
    avatar: row.avatar_seed,
    github: row.github_login || "",
    clout: row.clout,
    role: row.role,
    joinedAt: toMs(row.created_at)
  };
}

export function mapPost(row) {
  return {
    id: row.post_id,
    userId: row.user_id,
    author: row.username,
    avatar: row.avatar_seed,
    title: row.title,
    body: row.body,
    tags: row.tags ? row.tags.split(",") : [],
    likes: row.likes,
    liked: Boolean(row.liked),
    edited: Boolean(row.is_edited),
    createdAt: toMs(row.created_at)
  };
}

export function mapFeed(row) {
  return { id: row.feed_id, text: row.message, highlight: row.highlight, createdAt: toMs(row.created_at) };
}
