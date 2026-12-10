/* Fixed data the UI needs. Everything that changes (bets, users, posts)
   now comes from the backend / MySQL instead. */

export const CATEGORIES = ["All", "Campus Drama", "Sports", "Academics", "Love Life", "Pop Culture", "Random"];

export const CATEGORY_COLOUR = {
  "Campus Drama": "var(--pink)", "Sports": "var(--cyan)", "Academics": "var(--lime)",
  "Love Life": "var(--pink)", "Pop Culture": "var(--orange)", "Random": "var(--purple)"
};

export const CATEGORY_ICON = {
  "Campus Drama": "masks", "Sports": "ball", "Academics": "book",
  "Love Life": "heart", "Pop Culture": "tv", "Random": "dice"
};

export const TESTIMONIALS = [
  { name: "Priya S.",  seed: "priya",  role: "WiFi bet survivor",  text: "Called the wifi bet at 2am and felt like a genius by morning." },
  { name: "Yash R.",   seed: "yash",   role: "#7 on the board",    text: "The clout is fake but my bragging rights in the group chat are very real." },
  { name: "Ananya M.", seed: "ananya", role: "curry bet believer", text: "Lost forty clout on the curry bet and honestly I regret nothing." }
];

export const FAQS = [
  { q: "Wait, is this real gambling?", a: "No. Zero real money ever changes hands. Clout is a made-up number that only fuels bragging rights." },
  { q: "How do bets actually resolve?", a: "Every bet has a closing timer. When it hits zero, a stored procedure in MySQL picks the winning side and pays clout to everyone who called it." },
  { q: "Can I lose clout?", a: "Yes. If your call is wrong when a bet resolves you lose some clout. A database trigger makes sure it never drops below zero." },
  { q: "Do I need an account?", a: "You can browse as a guest. To vote, post or react you need an account, which comes with a 100 clout welcome bonus." },
  { q: "Where does the data live?", a: "Bets, votes, clout, posts and users live in a MySQL database behind a Node.js API. Shows come live from the TVMaze API." }
];

export const AVATAR_SEEDS = ["you", "nova", "pixel", "mango", "zara", "echo"];

export const YEARS = [
  { value: "1", label: "1st year" }, { value: "2", label: "2nd year" },
  { value: "3", label: "3rd year" }, { value: "4", label: "4th year" }
];

export const YEAR_LABEL = { 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year" };

export const DURATIONS = [
  { value: "1", label: "1 hour" }, { value: "6", label: "6 hours" },
  { value: "24", label: "1 day" }, { value: "72", label: "3 days" }
];

export const REACTIONS = [
  ["doubt", "Doubt", "skull"],
  ["hype", "Hype", "flame"],
  ["shook", "Shook", "bolt"]
];

export const DEMO_LOGIN = { username: "meera", password: "Password@123" };
