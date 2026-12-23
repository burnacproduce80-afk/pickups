import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { MotionConfig, motion } from "motion/react"
import { Menu, Search, SlidersHorizontal, X } from "lucide-react"

import { LoadSheet } from "@/components/load-sheet"
import { Nav, type View } from "@/components/nav"
import { BellButton, RefreshButton, SidePanel } from "@/components/side-panel"
import { Dot } from "@/components/status"
import { METRICS, Tiles } from "@/components/tiles"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkList } from "@/components/work-list"
import type { Store } from "@/lib/store"
import { cn } from "@/lib/utils"
import {
  BOARDS,
  model,
  statusName,
  names,
  type Board,
  type Config,
  type Load,
  type Metric,
} from "@/lib/work"

const isBoard = (v: View): v is Board => v in BOARDS
/** The section is kept in the address, so Back, Forward and reload stay in place. */
const viewInAddress = (): View => {
  const v = location.hash.slice(1)
  return v === "action" || v === "closed" || Object.hasOwn(BOARDS, v)
    ? (v as View)
    : "overview"
}

const SORTS = {
  urgent: "Most urgent",
  driver: "Driver",
  status: "Status",
  name: "Name",
}
type Sort = keyof typeof SORTS
const sortValue: Record<Exclude<Sort, "urgent">, (l: Load) => string> = {
  driver: (l) => l.owner ?? "\uffff",
  status: statusName,
  name: (l) => names(l).name,
}
const NOBODY = "Unassigned" // the word work-model.js uses for loads without a driver

const greeting = (hour: number) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"

export default function App({
  config,
  store,
}: {
  config: Config
  store: Store
}) {
  const version = useSyncExternalStore(store.subscribe, store.version)
  const [tick, setTick] = useState(0)
  const [view, setView] = useState<View>(viewInAddress)
  const [metric, setMetric] = useState<Metric | null>(null)
  const [tab, setTab] = useState("open")
  const [query, setQuery] = useState("")
  const [driver, setDriver] = useState("")
  const [sort, setSort] = useState<Sort>("urgent")
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const main = useRef<HTMLElement>(null)
  // How far down each section was left, and where the next one should start.
  const places = useRef<Partial<Record<View, number>>>({})
  const startAt = useRef<number | null>(null)
  const looked = useDeferredValue(query)
  const { boards, sources } = store

  // Lateness and "ago" texts depend on the clock, so look again every 30 seconds and on coming back.
  useEffect(() => {
    const again = () => !document.hidden && setTick((n) => n + 1)
    const timer = setInterval(again, 30_000)
    document.addEventListener("visibilitychange", again)
    window.addEventListener("pageshow", again)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", again)
      window.removeEventListener("pageshow", again)
    }
  }, [])

  useEffect(() => {
    const back = () => {
      const v = viewInAddress()
      setOpenKey(null)
      setMenu(false)
      if (v === view) return
      places.current[view] = scrollY
      startAt.current = places.current[v] ?? 0
      setView(v)
      setTab("open")
      setMetric(null)
    }
    window.addEventListener("popstate", back)
    return () => window.removeEventListener("popstate", back)
  }, [view])

  useLayoutEffect(() => {
    if (startAt.current !== null) window.scrollTo(0, startAt.current)
    startAt.current = null
  }, [view])

  useEffect(() => {
    const find = (e: KeyboardEvent) => {
      const box = search.current
      const palette =
        (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k"
      const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey
      if (!(palette || slash) || !box?.getClientRects().length) return
      if (document.querySelector("dialog[open], [role=dialog], [role=menu]"))
        return
      if (
        slash &&
        e.target instanceof Element &&
        e.target.closest("input, select, textarea")
      )
        return
      e.preventDefault()
      box.focus()
      box.select()
    }
    window.addEventListener("keydown", find)
    return () => window.removeEventListener("keydown", find)
  }, [])

  const data = useMemo(() => {
    void version
    void tick
    const now = new Date()
    const raw = boards.flatMap((b) => sources[b].items?.() ?? [])
    const { select } = model()
    const by = { query: looked, owner: driver }
    return {
      now,
      all: select(raw, {}, now).base,
      found: select(raw, by, now).base,
      action: select(raw, { ...by, metric: "action" }, now).queue,
    }
  }, [version, tick, looked, driver, boards, sources])
  const { now, all, found, action } = data

  const ready = boards.every((b) => sources[b].items)
  const failed = boards.filter((b) => sources[b].error)
  const allAction = all.filter((l) => l.alert).length
  const drivers = [
    ...new Set([...all.map((l) => l.owner ?? NOBODY), driver].filter(Boolean)),
  ].sort((a, b) => +(a === NOBODY) - +(b === NOBODY) || a.localeCompare(b))
  const open = found.filter((l) => l.open)
  const at = (l: Load) => +(l.completedAt ?? l.updated ?? 0)
  const closed = found.filter((l) => l.closed).sort((a, b) => at(b) - at(a))

  const go = (v: View) => {
    setTab("open")
    setMetric(null)
    setMenu(false)
    // No further up than the top of the list, so the menu stays under the pointer.
    const box = main.current!.getBoundingClientRect()
    const top = Math.min(scrollY, Math.max(0, box.top + scrollY))
    if (v === view) return window.scrollTo({ top, behavior: "smooth" })
    places.current[view] = scrollY
    startAt.current = top
    setView(v)
    history.pushState(
      {},
      "",
      v === "overview" ? location.pathname + location.search : "#" + v
    )
  }
  // Back closes the panel, which matters most on a phone.
  const openLoad = (l: Load) => {
    if (!history.state?.panel) history.pushState({ panel: true }, "")
    setOpenKey(l.key)
  }
  const closeLoad = () => {
    setOpenKey(null)
    if (history.state?.panel) history.back()
  }
  // These open the boards' own windows, so the panel goes first.
  const act = (l: Load, step: string) => {
    closeLoad()
    config.act(l, step)
  }
  const edit =
    config.openSource &&
    ((l?: { board: Board; id?: string }) => {
      setOpenKey(null)
      setMenu(false)
      config.openSource!(l)
    })

  const searching = view === "overview" && !metric && !!looked.trim()
  const showClosed = view === "closed" || (isBoard(view) && tab === "closed")
  const base = isBoard(view)
    ? (showClosed ? closed : open).filter((l) => l.board === view)
    : view === "closed"
      ? closed
      : metric
        ? open.filter((l) => l[metric])
        : searching
          ? [...open, ...closed]
          : action
  const list =
    sort === "urgent"
      ? base
      : [...base].sort((a, b) =>
          sortValue[sort](a).localeCompare(sortValue[sort](b))
        )
  const loaded = isBoard(view) ? !!sources[view].items : ready
  const waiting =
    !list.length &&
    (isBoard(view) ? [view] : boards).some(
      (b) => sources[b].loading && !sources[b].items
    )
  const heading =
    view === "overview"
      ? greeting(now.getHours())
      : view === "action"
        ? "Needs action"
        : view === "closed"
          ? "Closed"
          : BOARDS[view].name
  const about = isBoard(view)
    ? BOARDS[view].about
    : view === "action"
      ? "Late, on hold, or waiting for someone."
      : view === "closed"
        ? "Finished or cancelled, newest first."
        : now.toLocaleDateString("en-CA", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })
  const empty = !loaded
    ? "These loads could not be shown yet."
    : looked || driver
      ? "Nothing matches the search or driver."
      : showClosed
        ? "Nothing is closed yet."
        : "Nothing here right now."

  const sync = store.sync(now)
  const syncLine = (
    <span
      role="status"
      title={sync.title}
      className={cn(
        "flex items-center gap-2 text-[13px]",
        sync.warn ? "text-foreground" : "text-muted-foreground"
      )}
    >
      {sync.warn && <Dot className="bg-hold" />}
      {sync.text}
    </span>
  )
  const buttons = (
    <>
      <RefreshButton
        busy={sync.busy}
        asks={!!config.askRefresh}
        onClick={store.refresh}
      />
      <BellButton count={allAction} onClick={() => go("action")} />
    </>
  )
  const nav = {
    view,
    open: all.filter((l) => l.open),
    action: ready ? allAction : "–",
    boards: boards.map((b): [Board, boolean] => [b, !!sources[b].items]),
    dark: store.isDark(),
    onGo: go,
    onDark: (dark: boolean) => {
      store.setDark(dark)
      config.onTheme?.(dark)
    },
    onBoards: edit && (() => edit()),
    onSignOut: config.signOut,
  }
  const sortName =
    showClosed && sort === "urgent" ? "Newest first" : SORTS[sort]

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto min-h-svh max-w-[1560px] xl:px-12 xl:py-12">
        <div className="grid min-h-[inherit] lg:grid-cols-[232px_minmax(0,1fr)] xl:min-h-[calc(100svh-6rem)] xl:grid-cols-[220px_minmax(0,1fr)_320px]">
          <div className="bg-side max-lg:hidden lg:max-xl:row-span-2">
            <div className="sticky top-0 h-svh max-h-[1000px] xl:h-[calc(100svh-6rem)]">
              <Nav id="side" {...nav} />
            </div>
          </div>

          <main
            ref={main}
            className="min-w-0 bg-background px-5 pt-5 pb-12 md:px-9 lg:pt-9"
          >
            <div className="sticky top-0 z-20 -mx-5 -mt-5 mb-3 flex items-center gap-3 bg-background px-5 py-3 md:-mx-9 md:px-9 lg:hidden">
              <button
                aria-label="Open menu"
                onClick={() => setMenu(true)}
                className="-ml-2 grid size-11 place-items-center rounded-lg"
              >
                <Menu aria-hidden className="size-5" />
              </button>
              <span className="mr-auto text-xl font-extrabold tracking-[-0.045em]">
                NRV Dash
              </span>
              {buttons}
            </div>

            <div className="mb-8 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
              <div className="min-w-0">
                <h1 className="text-[28px] leading-tight font-medium tracking-[-0.03em]">
                  {heading}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {about}
                  {isBoard(view) && edit && (
                    <>
                      {" "}
                      <button
                        className="-my-2 py-2 font-medium text-foreground underline underline-offset-4"
                        onClick={() => edit({ board: view })}
                      >
                        {view === "trl" ? "Edit trailers" : "Edit or add"}
                      </button>
                    </>
                  )}
                </p>
                <div className="mt-1 xl:hidden">{syncLine}</div>
              </div>
              <div className="flex items-center gap-3 max-sm:w-full">
                <label className="relative block max-sm:w-full">
                  <span className="sr-only">
                    Search PO, driver, trailer or place
                  </span>
                  <input
                    ref={search}
                    type="text"
                    autoComplete="off"
                    placeholder="Search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                    className="h-11 w-44 rounded-lg bg-transparent pr-11 pl-4 text-base transition-[width,background-color,box-shadow] duration-200 not-placeholder-shown:w-64 not-placeholder-shown:bg-card placeholder:text-muted-foreground hover:bg-card focus:w-64 focus:bg-card focus:shadow-tile max-sm:w-full! max-sm:bg-card md:text-sm"
                  />
                  {query ? (
                    <button
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery("")
                        search.current?.focus()
                      }}
                      className="absolute top-0 right-0 grid size-11 place-items-center"
                    >
                      <X aria-hidden className="size-[18px]" />
                    </button>
                  ) : (
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute top-3 right-3.5 size-[18px]"
                    />
                  )}
                </label>
                <span className="hidden gap-3 lg:max-xl:flex">{buttons}</span>
              </div>
            </div>

            {failed.length > 0 && (
              <ul className="mb-8 grid gap-2">
                {failed.map((b) => (
                  <li
                    key={b}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-card px-4 py-2 text-sm shadow-tile"
                  >
                    <Dot className="bg-late" />
                    {BOARDS[b].name}:{" "}
                    {sources[b].error === "Access denied"
                      ? "this login can't open these loads."
                      : sources[b].items
                        ? "could not update. Showing the last loads."
                        : "could not load."}
                    <button
                      disabled={sources[b].loading}
                      onClick={() => store.reload([b])}
                      className="ml-auto min-h-10 px-2 font-medium underline underline-offset-4"
                    >
                      Try again
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <motion.div
              key={view}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
            >
              {view === "overview" && (
                <div className="mb-10">
                  <Tiles
                    loads={found}
                    ready={ready}
                    active={metric}
                    onPick={setMetric}
                  />
                </div>
              )}

              <div className="mb-3 flex min-h-11 items-center justify-between gap-4">
                {isBoard(view) ? (
                  <Tabs value={tab} onValueChange={setTab}>
                    <TabsList variant="line" className="-ml-1.5 gap-4">
                      {(["open", "closed"] as const).map((t) => (
                        <TabsTrigger
                          key={t}
                          value={t}
                          className="flex-none text-base font-semibold capitalize"
                        >
                          {t}{" "}
                          <span className="font-normal text-muted-foreground tabular-nums">
                            {loaded
                              ? (t === "open" ? open : closed).filter(
                                  (l) => l.board === view
                                ).length
                              : "–"}
                          </span>
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                ) : (
                  <h2 className="text-lg font-semibold tracking-[-0.01em]">
                    {view === "overview"
                      ? metric
                        ? METRICS[metric].name
                        : searching
                          ? "Found"
                          : "Needs action"
                      : view === "closed"
                        ? "All sections"
                        : "Loads"}{" "}
                    <span className="font-normal text-muted-foreground tabular-nums">
                      {loaded ? list.length : "–"}
                    </span>
                  </h2>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger className="-mr-3 flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted aria-expanded:bg-muted">
                    <span className="sr-only">Sort and driver:</span>
                    {[sortName, driver].filter(Boolean).join(", ")}
                    <SlidersHorizontal
                      aria-hidden
                      className="size-[18px] shrink-0"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={sort}
                      onValueChange={(v) => setSort(v as Sort)}
                    >
                      {(Object.keys(SORTS) as Sort[]).map((s) => (
                        <DropdownMenuRadioItem
                          key={s}
                          value={s}
                          className="min-h-9"
                        >
                          {s === "urgent" && showClosed
                            ? "Newest first"
                            : SORTS[s]}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Driver</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={driver}
                      onValueChange={setDriver}
                    >
                      {["", ...drivers].map((d) => (
                        <DropdownMenuRadioItem
                          key={d}
                          value={d}
                          className="min-h-9"
                        >
                          {d === ""
                            ? "All drivers"
                            : d === NOBODY
                              ? "No driver"
                              : d}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {waiting ? (
                <ul aria-label="Loading" className="grid gap-3">
                  {[0, 1, 2, 3].map((n) => (
                    <li
                      key={n}
                      className="h-[72px] animate-pulse rounded-xl bg-muted"
                    />
                  ))}
                </ul>
              ) : (
                <WorkList
                  key={view + tab + metric + searching}
                  loads={list}
                  now={now}
                  steps={view === "action" || view === "overview"}
                  onOpen={openLoad}
                  onStatus={config.setStatus}
                  onAct={act}
                  empty={empty}
                />
              )}
            </motion.div>
          </main>

          <SidePanel
            loads={found}
            now={now}
            ready={ready}
            who={
              config.demo
                ? "Sample data"
                : config.role === "admin"
                  ? "Admin"
                  : "Dispatch"
            }
            sync={syncLine}
            buttons={buttons}
            onOpen={openLoad}
          />
        </div>
      </div>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-72! bg-side p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Pages and sections
          </SheetDescription>
          <Nav id="menu" {...nav} />
        </SheetContent>
      </Sheet>
      <LoadSheet
        load={all.find((l) => l.key === openKey)}
        now={now}
        onClose={closeLoad}
        onStatus={config.setStatus}
        onAct={act}
        onEdit={edit}
      />
    </MotionConfig>
  )
}
