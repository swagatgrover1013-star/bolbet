/* Shown by <Suspense> while a page's JavaScript chunk is downloading. */
export default function PageLoader() {
  return (
    <div className="load-row page-loader" role="status" aria-live="polite">
      <span className="spinner" /> Loading page…
    </div>
  );
}
