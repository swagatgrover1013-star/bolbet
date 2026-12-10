/* Plain validation functions used with useForm. Each returns { field: "message" }.
   The backend and MySQL check the same rules again. */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_RE = /^[a-z0-9_]{3,15}$/;
export const GH_USER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function passwordScore(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

export function validateBet(v) {
  const errors = {};
  const question = v.question.trim();
  if (!question) errors.question = "Ask something.";
  else if (question.length < 10) errors.question = "Too short, use at least 10 characters.";
  else if (!question.endsWith("?")) errors.question = "Make it a question (end it with ?).";
  if (!v.optionA.trim()) errors.optionA = "Option A can't be empty.";
  if (!v.optionB.trim()) errors.optionB = "Option B can't be empty.";
  else if (v.optionA.trim().toLowerCase() === v.optionB.trim().toLowerCase()) errors.optionB = "Both sides can't say the same thing.";
  return errors;
}

export function validatePost(v) {
  const errors = {};
  const title = v.title.trim(), body = v.body.trim();
  if (!title) errors.title = "Give it a headline.";
  else if (title.length < 5) errors.title = "At least 5 characters.";
  if (!body) errors.body = "Say what you actually think.";
  else if (body.length < 10) errors.body = "At least 10 characters.";
  return errors;
}

export function validateGithub(v) {
  const name = v.username.trim();
  if (!name) return { username: "Enter a GitHub username." };
  if (!GH_USER_RE.test(name)) return { username: "That isn't a valid GitHub username." };
  return {};
}

export function validateLogin(v) {
  const e = {};
  if (!v.username.trim()) e.username = "Enter your username.";
  if (!v.password) e.password = "Enter your password.";
  return e;
}

export function validateJoin(v) {
  const e = {};
  const name = v.fullName.trim();
  if (!name) e.fullName = "We need your name.";
  else if (name.length < 3) e.fullName = "At least 3 characters.";
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(name)) e.fullName = "Letters and spaces only.";

  if (!v.username) e.username = "Pick a username.";
  else if (!USERNAME_RE.test(v.username)) e.username = "3–15 characters: lowercase letters, numbers or _.";

  if (!v.email.trim()) e.email = "Email is required.";
  else if (!EMAIL_RE.test(v.email.trim())) e.email = "That email doesn't look right.";

  if (v.phone.trim() && !/^[6-9]\d{9}$/.test(v.phone.trim())) e.phone = "Use a 10-digit Indian mobile number.";
  if (!v.collegeId) e.collegeId = "Choose your college.";
  if (!v.year) e.year = "Choose your year.";

  if (!v.password) e.password = "Create a password.";
  else if (v.password.length < 8) e.password = "At least 8 characters.";
  else if (passwordScore(v.password) < 3) e.password = "Add upper and lower case, a number or a symbol.";

  if (!v.confirm) e.confirm = "Type the password again.";
  else if (v.confirm !== v.password) e.confirm = "Passwords don't match.";

  if (v.interests.length < 2) e.interests = "Pick at least two vibes.";
  if (!v.terms) e.terms = "You need to accept the house rules.";
  return e;
}
