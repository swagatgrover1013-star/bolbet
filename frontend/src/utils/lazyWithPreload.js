import { lazy } from "react";

/*
 * React.lazy + a .preload() method.
 *   const Page = lazyWithPreload(() => import("./pages/Page"));
 *   <Page />          renders it (inside <Suspense>), downloading the chunk if needed
 *   Page.preload()    starts the download early, e.g. when a link is hovered
 *   Page.isLoaded()   true once the chunk has arrived (shown in the Performance lab)
 * A failed download is not cached, so the next attempt tries again.
 */
export function lazyWithPreload(factory) {
  let promise = null;
  let loaded = false;
  const load = () => {
    if (!promise) {
      promise = factory().then(module => { loaded = true; return module; }).catch(error => {
        promise = null;
        throw error;
      });
    }
    return promise;
  };
  const Component = lazy(load);
  Component.preload = load;
  Component.isLoaded = () => loaded;
  return Component;
}
