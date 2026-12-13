import { passwordScore, validateBet, validateJoin, validateLogin, validatePost } from "./validators";

describe("passwordScore", () => {
  test.each([
    ["abc", 0],
    ["abcdefgh", 1],
    ["Abcdefgh", 2],
    ["Abcdefg1", 3],
    ["Abcdef1!", 4]
  ])("%s scores %i", (password, score) => {
    expect(passwordScore(password)).toBe(score);
  });
});

describe("validateLogin", () => {
  test("both fields are required", () => {
    expect(validateLogin({ username: "  ", password: "" })).toEqual({
      username: "Enter your username.",
      password: "Enter your password."
    });
  });
  test("valid input has no errors", () => {
    expect(validateLogin({ username: "meera", password: "x" })).toEqual({});
  });
});

describe("validateBet", () => {
  const good = { question: "Will it rain on fest day?", optionA: "Yes", optionB: "No" };

  test("a good bet passes", () => {
    expect(validateBet(good)).toEqual({});
  });
  test("question must be long enough and end with ?", () => {
    expect(validateBet({ ...good, question: "Rain?" }).question).toMatch(/Too short/);
    expect(validateBet({ ...good, question: "It will rain on fest day" }).question).toMatch(/end it with \?/);
  });
  test("both options must differ (ignoring case)", () => {
    expect(validateBet({ ...good, optionB: "YES" }).optionB).toMatch(/same thing/);
  });
});

describe("validatePost", () => {
  test("title and body minimum lengths", () => {
    const errors = validatePost({ title: "Hey", body: "short" });
    expect(errors.title).toBe("At least 5 characters.");
    expect(errors.body).toBe("At least 10 characters.");
  });
});

describe("validateJoin", () => {
  const valid = {
    fullName: "Meera Kapoor", username: "meera_k", email: "meera@college.edu", phone: "",
    collegeId: "1", year: "2", password: "Strong@123", confirm: "Strong@123",
    interests: ["Sports", "Academics"], terms: true
  };

  test("a complete form is valid", () => {
    expect(validateJoin(valid)).toEqual({});
  });

  test("reports each broken rule", () => {
    const errors = validateJoin({
      ...valid, username: "Bad Name", email: "nope", phone: "12345",
      password: "weakpass", confirm: "different", interests: ["Sports"], terms: false
    });
    expect(Object.keys(errors).sort()).toEqual(["confirm", "email", "interests", "password", "phone", "terms", "username"]);
  });

  test("phone is optional but must be a 10-digit Indian mobile if given", () => {
    expect(validateJoin({ ...valid, phone: "9876543210" }).phone).toBeUndefined();
    expect(validateJoin({ ...valid, phone: "5876543210" }).phone).toBeDefined();
  });
});
