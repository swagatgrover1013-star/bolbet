// Prints a bcrypt hash, handy for adding demo users to 07_seed.sql.
// Usage:  npm run hash -- MyPassword@1
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password) {
  console.error("Usage: npm run hash -- <password>");
  process.exit(1);
}
console.log(bcrypt.hashSync(password, 10));
