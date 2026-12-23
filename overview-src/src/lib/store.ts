import {
  model,
  type Board,
  type Config,
  type MailCheck,
  type Sources,
} from "@/lib/work"

const localTime = (d: Date) =>
  d.toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" })

/** The boards' live data and the email check, outside React. The screen redraws when `version` changes. */
export function createStore(config: Config, visible: () => boolean) {
  const boards = Object.keys(config.projects) as Board[]
  const sources = Object.fromEntries(
    boards.map((b) => [b, { loading: true }])
  ) as Sources
  const listeners = new Set<() => void>()
  let version = 0
  let dark = !!config.dark
  let asked = ""
  let poll = 0
  let warning = ""

  const changed = () => {
    version++
    if (visible()) listeners.forEach((f) => f())
  }
  const reload = model().connect(sources, config.subscribe, changed)

  function followCheck() {
    const s = model().mailCheck(asked, config.refreshStatus?.())
    if (s.finished) {
      asked = ""
      clearInterval(poll)
      warning = s.warning ?? ""
      if (warning)
        setTimeout(() => {
          warning = ""
          changed()
        }, 60_000)
    }
    changed()
  }
  /** Reload the boards and ask the office PC to run the email checks. New loads arrive by themselves. */
  async function refresh() {
    reload(boards)
    if (!config.askRefresh || asked) return
    warning = ""
    asked = new Date().toISOString()
    clearInterval(poll)
    poll = window.setInterval(followCheck, 5000)
    changed()
    try {
      await config.askRefresh(asked)
    } catch {
      asked = ""
      clearInterval(poll)
      warning = "Could not ask for new emails"
      changed()
    }
  }

  /** One short line: what the email check is doing, or when it last ran. */
  function sync(now: Date) {
    const check: MailCheck = model().mailCheck(asked, config.refreshStatus?.())
    const loading = boards.some((b) => sources[b].loading)
    const failed = boards.some((b) => sources[b].error)
    const mail = config.emailCheck?.()
    const old = !!mail && +now - +mail > 90 * 60_000
    const last = boards
      .map((b) => sources[b].success)
      .filter((d) => !!d)
      .sort((a, b) => +a - +b)[0]
    const day =
      mail && model().isoDay(mail) !== model().isoDay(now)
        ? mail.toLocaleDateString("en-CA", { month: "short", day: "numeric" }) +
          ", "
        : ""
    const text =
      (!check.finished && check.text) ||
      (loading
        ? "Loading…"
        : warning ||
          (failed
            ? "Some loads are out of date"
            : mail
              ? `Emails checked ${day}${localTime(mail)}`
              : last
                ? `Loaded ${localTime(last)}`
                : "Connecting…"))
    return {
      text,
      busy: loading || (check.busy && !check.finished),
      warn: !!warning || failed || old,
      title: old
        ? "The office PC has not checked emails for over 90 minutes."
        : undefined,
    }
  }

  return {
    boards,
    sources,
    reload,
    refresh,
    sync,
    changed: () => (asked ? followCheck() : changed()),
    subscribe(f: () => void) {
      listeners.add(f)
      return () => void listeners.delete(f)
    },
    version: () => version,
    isDark: () => dark,
    setDark(on: boolean) {
      if (on === dark) return
      dark = on
      changed()
    },
  }
}
export type Store = ReturnType<typeof createStore>
