// Runs before every test file.
import "@testing-library/jest-dom";          // toBeInTheDocument(), toHaveAttribute(), ...

// Values Vite would normally inject at build time.
globalThis.__APP_VERSION__ = "test";
process.env.MODE = "test";

// Browser APIs that jsdom does not implement.
window.scrollTo = jest.fn();
class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.IntersectionObserver = MockIntersectionObserver;

afterEach(() => {
  localStorage.clear();
});
