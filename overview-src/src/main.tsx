import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "@/App"
import { layer } from "@/lib/layer"
import { createStore } from "@/lib/store"
import type { Config } from "@/lib/work"

/** Draws the overview in `host`. index.html (real loads) and demo.html (sample loads) call this. */
function mountDashboard(host: HTMLElement, config: Config) {
  const place = document.createElement("div")
  place.className = "nrv nrv-page"
  host.append(place)
  document.body.append(layer)

  // The page puts the scroll position back itself, and starts clean after a reload.
  history.scrollRestoration = "manual"
  history.replaceState({}, "")

  const store = createStore(config, () => !host.hidden)
  let scrolled = 0
  const app = {
    ...config,
    openSource:
      config.openSource &&
      ((l) => {
        scrolled = scrollY
        const step = history.state?.panel ? "replaceState" : "pushState"
        history[step]({ edit: true }, "", "#edit")
        config.openSource!(l)
      }),
  } satisfies Config

  createRoot(place).render(
    <StrictMode>
      <App config={app} store={store} />
    </StrictMode>
  )
  store.reload(store.boards)
  return {
    update: store.changed,
    setDark: store.setDark,
    show() {
      host.hidden = false
      store.changed()
      window.scrollTo(0, scrolled)
    },
  }
}
Object.assign(window, { mountDashboard })
