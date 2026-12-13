import { memo, useCallback, useMemo, useState } from "react";
import { useRenderCount } from "../../hooks/useRenderCount";

/*
 * Re-render demo.
 * Typing in the box changes the PARENT's state, so the parent re-renders.
 * By default React then re-renders every child too. React.memo lets a child
 * skip that render, but only if each prop is the same value as last time
 * (compared with Object.is). A new function or object each render counts as
 * "changed", which is what useCallback and useMemo prevent.
 */

function RenderCard({ title, note, children }) {
  const countRef = useRenderCount();
  return (
    <div className="render-card" data-render-card data-testid={"card-" + title}>
      <div className="render-count">renders: <b ref={countRef} data-testid={"count-" + title}>0</b></div>
      <h4>{title}</h4>
      <p>{note}</p>
      {children}
    </div>
  );
}

// 1. A normal component: re-renders whenever its parent does.
function PlainChild({ label }) {
  return <RenderCard title="Plain child" note={"Not memoised. Gets label=\"" + label + "\"."} />;
}

// 2-4. The same component wrapped in React.memo.
const MemoChild = memo(function MemoChild({ label }) {
  return <RenderCard title="memo child" note={"React.memo, gets only label=\"" + label + "\" (a string that never changes)."} />;
});

const MemoWithCallback = memo(function MemoWithCallback({ onPing, stable }) {
  return (
    <RenderCard title="memo + function prop"
                note={stable ? "onPing comes from useCallback: the same function every render, so memo works."
                             : "onPing is a new arrow function every render, so memo sees a changed prop and re-renders."}>
      <button type="button" className="btn-outline btn-sm" onClick={onPing}>Ping</button>
    </RenderCard>
  );
});

const MemoWithObject = memo(function MemoWithObject({ options, stable }) {
  return (
    <RenderCard title="memo + object prop"
                note={stable ? "options comes from useMemo: same object until its inputs change."
                             : "options is a new {...} object every render, so memo re-renders it."}>
      <code>{JSON.stringify(options)}</code>
    </RenderCard>
  );
});

export default function RenderDemo() {
  const [text, setText] = useState("");
  const [pings, setPings] = useState(0);
  const [stable, setStable] = useState(true);

  const stablePing = useCallback(() => setPings(p => p + 1), []);
  const stableOptions = useMemo(() => ({ sort: "votes", pageSize: 8 }), []);

  // When "stable" is off we deliberately pass fresh values every render.
  const onPing = stable ? stablePing : () => setPings(p => p + 1);
  const options = stable ? stableOptions : { sort: "votes", pageSize: 8 };

  return (
    <div className="render-demo">
      <div className="render-controls">
        <label className="label" htmlFor="render-text">Type here to re-render the parent</label>
        <input id="render-text" className="input" value={text} onChange={e => setText(e.target.value)}
               placeholder="Each key press = one parent render" />
        <label className="check-line">
          <input type="checkbox" checked={stable} onChange={e => setStable(e.target.checked)} />
          Use useCallback / useMemo for the props
        </label>
        <p className="field-hint">Pings: {pings}. Parent text: “{text}”</p>
      </div>
      <div className="render-grid">
        <PlainChild label="hello" />
        <MemoChild label="hello" />
        <MemoWithCallback onPing={onPing} stable={stable} />
        <MemoWithObject options={options} stable={stable} />
      </div>
    </div>
  );
}
