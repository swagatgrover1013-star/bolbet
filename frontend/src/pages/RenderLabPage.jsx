import { Profiler, useSyncExternalStore } from "react";
import Section from "../components/ui/Section";
import RenderDemo from "../components/perf/RenderDemo";
import { profilerStore } from "../components/perf/profilerStore";
import { ROUTES, preloadRoute } from "../routes";
import { useNow } from "../hooks/useNow";
import { config } from "../config/appConfig";

const OPTIMISATIONS = [
  ["Route-based code splitting", "Every page except Home is loaded with React.lazy + Suspense, so the first visit downloads less JavaScript (see the table below)."],
  ["Prefetch on hover", "Hovering a link in the navbar starts downloading that page's chunk, so the click feels instant."],
  ["Lazy component", "The bet share modal (canvas drawing code) is only downloaded the first time someone opens it."],
  ["Vendor chunks", "React, Redux and axios are split into their own files that stay cached between deployments."],
  ["React.memo on cards", "BetCard and PostCard skip re-rendering when their bet/post object hasn't changed. Redux keeps unchanged items as the same object."],
  ["Isolated countdown", "Only the small Countdown component subscribes to the 1-second clock; closed bets don't subscribe at all. Before, every card re-rendered every second."],
  ["Lazy clock", "The shared clock's setInterval only runs while a countdown is on screen."],
  ["Memoised selectors", "createSelector computes dashboard stats once per change of the bets list, not on every render or poll."],
  ["useMemo / useCallback", "Filtered lists, chart data and sort callbacks keep their identity, so memoised children don't re-render."],
  ["Debounced search", "Search boxes wait 300 ms after typing stops before filtering or calling an API."]
];

function ProfilerLog() {
  const entries = useSyncExternalStore(profilerStore.subscribe, profilerStore.get);
  return (
    <div className="card">
      <div className="chart-head">
        <h3>React Profiler: last commits of the demo</h3>
        <button type="button" className="btn-outline btn-sm" onClick={profilerStore.clear}>Clear</button>
      </div>
      {config.isProd && (
        <p className="field-hint">
          React only reports Profiler timings in development builds. Run <code>npm run dev</code> locally to see them.
        </p>
      )}
      {!config.isProd && entries.length === 0 && <p className="field-hint">Type in the box above to record renders.</p>}
      {entries.length > 0 && (
        <table className="data-table compact">
          <thead>
            <tr><th scope="col">#</th><th scope="col">Phase</th><th scope="col" className="num">Actual (ms)</th><th scope="col" className="num">Base (ms)</th></tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.n}><td>{e.n}</td><td>{e.phase}</td><td className="num">{e.actual.toFixed(2)}</td><td className="num">{e.base.toFixed(2)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="field-hint" style={{ marginTop: 10 }}>
        <b>Actual</b> = time spent rendering what changed in this commit (memoised children that skipped cost nothing).{" "}
        <b>Base</b> = how long the whole subtree would take with no memoisation.
      </p>
    </div>
  );
}

function ChunkTable() {
  useNow();                                   // re-check every second while this page is open
  return (
    <div className="card">
      <div className="chart-head">
        <h3>Code splitting: which page chunks has your browser downloaded?</h3>
        <button type="button" className="btn-outline btn-sm" onClick={() => ROUTES.forEach(r => preloadRoute(r.path))}>Preload all</button>
      </div>
      <table className="data-table compact">
        <thead><tr><th scope="col">Route</th><th scope="col">How it loads</th><th scope="col">Downloaded?</th></tr></thead>
        <tbody>
          {ROUTES.map(({ path, component }) => (
            <tr key={path}>
              <td><code>#{path}</code></td>
              <td>{component.preload ? "React.lazy (own chunk)" : "In the main bundle"}</td>
              <td>{!component.isLoaded || component.isLoaded() ? <span className="pill live">yes</span> : <span className="pill done">not yet</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="field-hint" style={{ marginTop: 10 }}>
        Open DevTools, go to Network → JS, then visit a page for the first time: its chunk downloads only then.
      </p>
    </div>
  );
}

export default function RenderLabPage() {
  return (
    <Section title="Performance lab" subtitle="See when React re-renders, and what this app does to avoid wasted work.">
      <div className="card">
        <h3 style={{ marginBottom: 6 }}>When does a component re-render?</h3>
        <p className="field-hint" style={{ marginBottom: 14 }}>
          When its own state changes, when a context it reads changes, or when its parent re-renders.
          Each card flashes and counts its renders. In development, React.StrictMode mounts everything twice on purpose,
          so counts can start at 2.
        </p>
        <Profiler id="RenderDemo" onRender={profilerStore.record}>
          <RenderDemo />
        </Profiler>
      </div>

      <div className="lab-grid">
        <ProfilerLog />
        <ChunkTable />
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>What BOLBET does to stay fast</h3>
        <ul className="opt-list">
          {OPTIMISATIONS.map(([title, text]) => <li key={title}><b>{title}.</b> {text}</li>)}
        </ul>
      </div>
    </Section>
  );
}
