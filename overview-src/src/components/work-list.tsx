import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Inbox } from "lucide-react"

import { BoardIcon } from "@/components/board-icon"
import { Dot, Due, StatusMenu, Steps } from "@/components/status"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { dueText, names, timeLabel, type Load } from "@/lib/work"

const PAGE = 20

export function WorkList({
  loads,
  now,
  steps,
  empty,
  onOpen,
  onStatus,
  onAct,
}: {
  loads: Load[]
  now: Date
  /** Show why each load needs someone, and the buttons for what to do next. */
  steps: boolean
  empty: string
  onOpen: (l: Load) => void
  onStatus: (l: Load, status: string) => void
  onAct: (l: Load, step: string) => void
}) {
  const [shown, setShown] = useState(PAGE)
  const rows = loads.slice(0, shown)

  if (!loads.length)
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-muted-foreground">
        <Inbox aria-hidden className="size-6" />
        {empty}
      </div>
    )

  return (
    <>
      <ul className="-mx-3 md:-mx-4">
        <AnimatePresence initial={false}>
          {rows.map((l, i) => {
            const { name, type, more } = names(l)
            const why = l.reason || l.blocker
            const said = `Sitting ${dueText(l, now).text}`
            return (
              <motion.li
                key={l.key}
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 40, transition: { duration: 0.16 } }}
                transition={{
                  layout: { type: "spring", stiffness: 420, damping: 38 },
                  opacity: { duration: 0.18 },
                }}
                className={cn(
                  "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-xl px-3 py-3.5 transition-colors md:px-4 lg:grid-cols-[auto_minmax(0,1fr)_4.5rem_6.75rem_13.75rem]",
                  // The first load is the most urgent one, so it keeps a white card.
                  i === 0
                    ? "bg-card shadow-tile"
                    : "hover:bg-card dark:hover:bg-card/50"
                )}
                onClick={(e) => {
                  // Menus are drawn elsewhere on the page but still report their clicks here.
                  const t = e.target as HTMLElement
                  if (e.currentTarget.contains(t) && !t.closest("button"))
                    onOpen(l)
                }}
              >
                <span className="grid size-11 place-items-center self-start rounded-lg bg-ink text-on-ink">
                  <BoardIcon board={l.board} className="size-[18px]" />
                </span>
                <span className="min-w-0">
                  <button
                    className="block max-w-full text-left text-[15px] font-semibold tracking-[-0.01em] wrap-anywhere"
                    onClick={() => onOpen(l)}
                  >
                    {name}
                  </button>
                  <span className="mt-0.5 block text-[13px] text-pretty text-muted-foreground tabular-nums">
                    {[type, more].filter(Boolean).join(", ")}
                  </span>
                  {l.brief?.map((line) => (
                    <span
                      key={line}
                      className="block text-[13px] text-muted-foreground"
                    >
                      {line.replace(" · ", ", ")}
                    </span>
                  ))}
                  {l.came && l.board !== "rec" && (
                    <span className="block text-xs text-muted-foreground">
                      Came in {timeLabel(l.came)}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "text-sm wrap-anywhere max-lg:hidden",
                    !l.owner && "text-muted-foreground"
                  )}
                >
                  {l.owner ?? "No driver"}
                </span>
                <span className="text-sm tabular-nums max-lg:self-start max-lg:pt-0.5 max-lg:text-right">
                  {l.closed && l.completedAt ? (
                    timeLabel(l.completedAt)
                  ) : (
                    <Due load={l} now={now} />
                  )}
                </span>
                <span className="flex items-center justify-between max-lg:col-span-2 max-lg:col-start-2 max-lg:-ml-3 max-lg:pt-1">
                  <StatusMenu
                    load={l}
                    onChange={(s) => onStatus(l, s)}
                    className="lg:w-full"
                  />
                  <span className="shrink-0 text-[13px] text-muted-foreground lg:hidden">
                    {l.owner ?? "No driver"}
                  </span>
                </span>
                {steps && !l.closed && (why || !!l.steps?.length) && (
                  <span className="col-start-2 -col-end-1 mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Steps load={l} onAct={onAct} />
                    {why && !said.startsWith(why) && (
                      <span className="flex items-center gap-2 text-[13px]">
                        {l.alert === "late" && <Dot className="bg-late" />}
                        {why}
                      </span>
                    )}
                  </span>
                )}
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {loads.length > shown && (
        <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
          Showing {shown} of {loads.length}
          <Button size="lg" onClick={() => setShown(shown + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </>
  )
}
