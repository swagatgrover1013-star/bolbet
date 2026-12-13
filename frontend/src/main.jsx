import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { HashRouter } from "react-router-dom";
import App from "./App";
import { store } from "./store";
import { SettingsProvider } from "./context/SettingsContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import { ComposerProvider } from "./context/ComposerContext";
import "./styles/index.css";
import { config } from "./config/appConfig";
import { ROUTER_FUTURE } from "./routes";

document.title = config.appName + " — bet on the chaos";

/*
 * Providers wrap the app so every component can reach them:
 * Redux store > router > sound > toasts > logged-in user > bet composer > App
 * (HashRouter keeps URLs like /#/bets, which work on any static host.)
 */
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <HashRouter future={ROUTER_FUTURE}>
        <SettingsProvider>
          <ToastProvider>
            <AuthProvider>
              <ComposerProvider>
                <App />
              </ComposerProvider>
            </AuthProvider>
          </ToastProvider>
        </SettingsProvider>
      </HashRouter>
    </Provider>
  </React.StrictMode>
);
