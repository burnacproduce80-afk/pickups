import { Bell, RefreshCw } from "lucide-react"
import { motion } from "motion/react"

import { BoardIcon } from "@/components/board-icon"
import { RollingNumber, Tilt } from "@/components/motion-bits"
import { cn } from "@/lib/utils"
import { isDone, model, names, type Load } from "@/lib/work"

function Today({
  loads,
  now,
  ready,
}: {
  loads: Load[]
  now: Date
  ready: boolean
}) {
  // Counts what is due today, so sections that do not record a finish time count too.
  const today = model().isoDay(now)
  const done = loads.filter(
    (l) =>
      isDone(l) &&
      (l.day === today ||
        (l.completedAt && model().isoDay(l.completedAt) === today))
  ).length
  const left = loads.filter((l) => l.dueToday).length
  const all = done + left
  const share = all ? Math.round((done / all) * 100) : 0
  return (
    <Tilt className="relative isolate overflow-hidden rounded-3xl bg-feature p-7 text-feature-foreground shadow-feature xl:-mr-14 xl:p-8">
      <span
        aria-hidden
        className="absolute inset-0 -z-10 bg-feature-sheen [clip-path:polygon(58%_0,100%_0,100%_100%,30%_100%)]"
      />
      <h2 className="text-xl leading-snug font-semibold tracking-[-0.01em]">
        {!ready ? (
          "Loading today…"
        ) : all ? (
          <>
            <RollingNumber value={done} /> done today,
            <br />
            <RollingNumber value={left} /> still due
          </>
        ) : (
          "Nothing due today"
        )}
      </h2>
      <p className="mt-3 text-[13px] text-feature-muted">
        Every section together. Late loads are not counted.
      </p>
      <div className="mt-7 flex justify-between text-[13px]">
        <span className="font-medium text-done">
          {ready && all ? `${share}% done` : "\u00a0"}
        </span>
        <span className="text-feature-muted">
          {ready && all ? `${all} ${all === 1 ? "load" : "loads"}` : ""}
        </span>
      </div>
      <div className="mt-2.5 h-1 rounded-full bg-white/15">
        <motion.div
          className="h-full rounded-full bg-done"
          initial={{ width: 0 }}
          animate={{ width: `${ready ? share : 0}%` }}
          transition={{ type: "spring", stiffness: 90, damping: 20 }}
        />
      </div>
    </Tilt>
  )
}

function SideList({
  title,
  loads,
  end,
  sub,
  onOpen,
  empty,
}: {
  title: string
  loads: Load[]
  end: (l: Load) => string
  sub: (l: Load) => string
  onOpen: (l: Load) => void
  empty: string
}) {
  return (
    <section className="min-w-0">
      <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
      {!loads.length && (
        <p className="mt-4 text-sm text-muted-foreground">{empty}</p>
      )}
      <ul className="mt-3">
        {loads.map((l) => (
          <li key={l.key}>
            <button
              onClick={() => onOpen(l)}
              className="group flex w-full items-center gap-4 py-2.5 text-left"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-card shadow-tile transition-shadow group-hover:shadow-row">
                <BoardIcon board={l.board} className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="line-clamp-2 min-w-0 text-sm font-semibold wrap-anywhere">
                    {names(l).name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {end(l)}
                  </span>
                </span>
                <span
                  title={sub(l)}
                  className="mt-0.5 block truncate text-[13px] text-muted-foreground"
                >
                  {sub(l)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

const round =
  "relative grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-tile transition-shadow hover:shadow-row disabled:cursor-default"

export function BellButton({
  count,
  onClick,
}: {
  count: number
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      aria-label={`${count} ${count === 1 ? "load needs" : "loads need"} action`}
      title="Needs action"
      className={round}
    >
      <Bell aria-hidden className="size-[18px]" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-semibold text-on-ink tabular-nums">
          {count}
        </span>
      )}
    </button>
  )
}

export function RefreshButton({
  busy,
  asks,
  onClick,
}: {
  busy: boolean
  asks: boolean
  onClick: () => void
}) {
  const name = asks
    ? "Check for new emails and update the board"
    : "Reload the board"
  return (
    <button
      onClick={onClick}
      disabled={busy}
      aria-label={name}
      title={name}
      className={round}
    >
      <RefreshCw
        aria-hidden
        className={cn("size-[18px]", busy && "animate-spin")}
      />
    </button>
  )
}

export function SidePanel({
  loads,
  now,
  ready,
  who,
  sync,
  buttons,
  onOpen,
}: {
  loads: Load[]
  now: Date
  ready: boolean
  who: string
  sync: React.ReactNode
  buttons: React.ReactNode
  onOpen: (l: Load) => void
}) {
  const open = loads.filter((l) => l.open)
  const trailers = open
    .filter((l) => l.board === "trl")
    .sort((a, b) => (b.sitting?.days ?? 0) - (a.sitting?.days ?? 0))
  const returns = open
    .filter((l) => l.board === "rec")
    .sort((a, b) => +(a.came ?? 0) - +(b.came ?? 0))
  return (
    <aside
      aria-label="Today"
      className="bg-side px-5 py-8 md:px-9 xl:px-7 xl:py-9"
    >
      <div className="mb-9 flex items-center gap-3 max-xl:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{who}</span>
          {sync}
        </span>
        {buttons}
      </div>
      <Today loads={loads} now={now} ready={ready} />
      <div className="mt-11 grid grid-cols-1 gap-9 md:max-xl:grid-cols-2">
        <SideList
          title="Trailers sitting longest"
          loads={trailers.slice(0, 4)}
          end={(l) => l.sitting?.text ?? ""}
          sub={(l) => l.sitting?.place || "Place not known"}
          onOpen={onOpen}
          empty={ready ? "No trailers are sitting." : "Loading…"}
        />
        <SideList
          title="Reclamation"
          loads={returns.slice(0, 4)}
          end={(l) => (l.unit ? `Trailer ${l.unit}` : "No trailer")}
          sub={(l) => l.brief?.[0]?.replace(" · ", ", ") || names(l).more}
          onOpen={onOpen}
          empty={ready ? "Nothing to bring back." : "Loading…"}
        />
      </div>
    </aside>
  )
}
