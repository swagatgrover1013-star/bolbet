import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { makeStore } from "../store";
import { ROUTER_FUTURE } from "../routes";
import { SettingsProvider } from "../context/SettingsContext";
import { ToastProvider } from "../context/ToastContext";
import { AuthProvider } from "../context/AuthContext";
import { ComposerProvider } from "../context/ComposerContext";

/* Shows the current path so tests can check where a click navigated to. */
export function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

/*
 * Renders a component inside the same providers the real app uses
 * (Redux store, router, settings, toasts, auth, composer), but with a fresh
 * store and an in-memory router so every test starts clean.
 *   renderWithProviders(<LoginPage />, { route: "/login", path: "/login", preloadedState })
 */
export function renderWithProviders(ui, { route = "/", path, preloadedState, store = makeStore(preloadedState) } = {}) {
  const content = path ? <Routes><Route path={path} element={ui} /><Route path="*" element={null} /></Routes> : ui;
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]} future={ROUTER_FUTURE}>
        <SettingsProvider>
          <ToastProvider>
            <AuthProvider>
              <ComposerProvider>
                {content}
                <LocationDisplay />
              </ComposerProvider>
            </AuthProvider>
          </ToastProvider>
        </SettingsProvider>
      </MemoryRouter>
    </Provider>
  );
  return { store, ...utils };
}
