import { SquarePen } from "lucide-react"

import { BoardIcon } from "@/components/board-icon"
import { Due, StatusMenu, Steps } from "@/components/status"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { names, timeLabel, type Load } from "@/lib/work"

export function LoadSheet({
  load,
  now,
  onClose,
  onStatus,
  onAct,
  onEdit,
}: {
  load: Load | undefined
  now: Date
  onClose: () => void
  onStatus: (l: Load, status: string) => void
  onAct: (l: Load, step: string) => void
  onEdit?: (l: Load) => void
}) {
  const { name, type, more } = load
    ? names(load)
    : { name: "", type: "", more: "" }
  const why = load?.reason || load?.blocker
  const rows: [string, React.ReactNode][] = load
    ? [
        [
          load.sitting
            ? "Sitting for"
            : load.board === "rec"
              ? "Rejected"
              : "Due",
          load.board === "rec" ? (
            load.came && timeLabel(load.came)
          ) : (
            <Due load={load} now={now} />
          ),
        ],
        [
          "Came in",
          load.came && load.board !== "rec" ? timeLabel(load.came) : "",
        ],
        ["Needs action", why !== load.notes ? why : ""],
        ["Notes", load.notes],
      ]
    : []
  const seen = new Set(["Notes", "Driver name", "Status"])
  const details = (load?.details ?? []).filter(([k]) => !seen.has(k))
  return (
    <Sheet open={!!load} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full! gap-0 overflow-y-auto sm:w-[460px]! sm:max-w-[460px]!">
        {load && (
          <>
            <SheetHeader className="gap-1 border-b p-5 pr-14">
              <SheetTitle className="text-2xl font-semibold tracking-[-0.03em] wrap-anywhere">
                {name}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-2 tabular-nums">
                <BoardIcon board={load.board} />
                {[type, more].filter(Boolean).join(", ")}
              </SheetDescription>
            </SheetHeader>

            <div className="grid gap-4 border-b p-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid content-start gap-1.5">
                  <span className="text-[13px] text-muted-foreground">
                    Status
                  </span>
                  <StatusMenu
                    load={load}
                    onChange={(s) => onStatus(load, s)}
                    className="w-full border"
                  />
                </div>
                <div className="grid content-start gap-1.5">
                  <span className="text-[13px] text-muted-foreground">
                    Driver
                  </span>
                  <span className="flex min-h-10 items-center">
                    {load.owner ?? "No driver"}
                  </span>
                </div>
              </div>
              <Steps load={load} onAct={onAct} />
            </div>

            <dl className="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-3 border-b p-5">
              {[...rows, ...details].map(
                ([k, v]) =>
                  !!v && (
                    <div key={k} className="contents">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="wrap-anywhere whitespace-pre-line tabular-nums">
                        {typeof v === "object"
                          ? (v as React.ReactNode)
                          : String(v)}
                      </dd>
                    </div>
                  )
              )}
            </dl>

            {!!load.history?.length && (
              <section className="p-5">
                <h3 className="mb-3 font-medium">History</h3>
                <ol className="grid gap-3">
                  {[...load.history].reverse().map(([label, at], i) => (
                    <li key={i} className="flex justify-between gap-4">
                      <span>{label}</span>
                      <time className="shrink-0 text-muted-foreground tabular-nums">
                        {timeLabel(at)}
                      </time>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {onEdit && (
              <div className="sticky bottom-0 mt-auto border-t bg-popover p-5">
                <button
                  onClick={() => onEdit(load)}
                  className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg bg-muted text-sm font-medium transition-colors hover:bg-foreground/12"
                >
                  <SquarePen aria-hidden className="size-4" />
                  Edit this load
                </button>
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
