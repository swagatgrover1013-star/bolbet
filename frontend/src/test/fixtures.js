/* Sample data shaped exactly like the API's JSON (see backend/src/utils/mappers.js). */
const HOUR = 3600000;

export function makeBet(overrides = {}) {
  return {
    id: 1,
    question: "Will the canteen's mystery curry survive another semester?",
    optionA: "It's a legend now",
    optionB: "Someone will complain",
    category: "Campus Drama",
    votesA: 60,
    votesB: 40,
    reactions: { doubt: 1, hype: 2, shook: 0 },
    myReactions: [],
    myVote: null,
    payout: 0,
    closed: false,
    winner: null,
    createdAt: Date.now() - HOUR,
    closesAt: Date.now() + 5 * HOUR,
    timeLeft: "5h 0m left",
    creatorId: null,
    creator: null,
    ...overrides
  };
}

export const SAMPLE_BETS = [
  makeBet({ id: 1, category: "Campus Drama", votesA: 60, votesB: 40 }),
  makeBet({ id: 2, question: "Will the library wifi work during finals week?", category: "Academics",
            votesA: 10, votesB: 290, closed: true, winner: "B", closesAt: Date.now() - HOUR }),
  makeBet({ id: 3, question: "Will our team win the inter-college final?", category: "Sports",
            votesA: 51, votesB: 49 }),
  makeBet({ id: 4, question: "Is the new mess menu an upgrade?", category: "Academics",
            votesA: 0, votesB: 0 })
];

export const SAMPLE_USER = {
  id: 2, username: "meera", fullName: "Meera Kapoor", avatar: "meera", clout: 1250, role: "student"
};

export const SAMPLE_CATEGORIES = [
  { id: 1, name: "Campus Drama", liveBets: 1, totalBets: 3, totalVotes: 509 },
  { id: 2, name: "Sports", liveBets: 0, totalBets: 1, totalVotes: 262 },
  { id: 3, name: "Academics", liveBets: 0, totalBets: 4, totalVotes: 797 }
];

export const SAMPLE_LEADERBOARD = {
  period: "weekly",
  rows: [
    { userId: 4, username: "simran", fullName: "Simran Gill", avatar: "simran", score: 2165, title: "Campus legend", position: 1, me: false },
    { userId: 2, username: "meera", fullName: "Meera Kapoor", avatar: "meera", score: 1999, title: "Campus legend", position: 2, me: false }
  ],
  me: null
};

/* What axios gives back: the payload is in .data */
export const ok = data => Promise.resolve({ data });

/* An axios-style HTTP error (errorMessage() in api/client.js reads response.data.error). */
export function httpError(status, message) {
  const error = new Error("Request failed with status code " + status);
  error.response = { status, data: { error: message } };
  return error;
}
