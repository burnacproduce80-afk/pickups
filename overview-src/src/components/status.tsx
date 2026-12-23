import { AnimatePresence, motion } from "motion/react"
import { ChevronDown } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import {
  dueText,
  names,
  statusName,
  toneOf,
  type Load,
  type Tone,
} from "@/lib/work"

const DOTS: Record<Tone, string> = {
  todo: "border-2 border-muted-foreground",
  moving: "bg-moving",
  hold: "bg-hold",
  done: "bg-done",
  off: "bg-muted-foreground",
}

/** Only ever shown beside the word it stands for. */
export function Dot({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-2 shrink-0 rounded-full", className)}
    />
  )
}

/** The status is a menu: every status of that section, with the ones that finish a load kept apart. */
export function StatusMenu({
  load,
  onChange,
  className,
}: {
  load: Load
  onChange: (status: string) => void
  className?: string
}) {
  // Reclamation: the trailer belongs with the status once it is known.
  const trailer = load.unit
  const now = statusName(load)
  const all = load.statuses ?? []
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Status of ${names(load).name}: ${now}${trailer ? `, trailer ${trailer}` : ""}. Change status`}
        className={cn(
          "inline-flex min-h-10 max-w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm transition-colors perspective-near hover:bg-muted aria-expanded:bg-muted",
          className
        )}
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={load.status + trailer}
            className="flex min-w-0 items-center gap-3"
            initial={{ rotateX: 90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            exit={{ rotateX: -90, opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            <Dot className={DOTS[toneOf(load.status, load.closed)]} />
            <span className="min-w-0">
              <span className="block">{now}</span>
              {trailer && (
                <span className="block text-xs text-muted-foreground">
                  Trailer {trailer}
                </span>
              )}
            </span>
          </motion.span>
        </AnimatePresence>
        <ChevronDown
          aria-hidden
          className="ml-auto size-3.5 shrink-0 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60" align="start">
        <DropdownMenuRadioGroup value={load.status} onValueChange={onChange}>
          {[false, true].map((finished) => (
            <div key={String(finished)} role="group">
              <DropdownMenuLabel>
                {finished ? "Finished" : "Open"}
              </DropdownMenuLabel>
              {all
                .filter((s) => !!s[2] === finished)
                .map(([value, name]) => (
                  <DropdownMenuRadioItem
                    key={value}
                    value={value}
                    className="min-h-9 gap-3 pl-2.5"
                  >
                    <Dot className={DOTS[toneOf(value, finished)]} />
                    {name}
                  </DropdownMenuRadioItem>
                ))}
            </div>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Due({ load, now }: { load: Load; now: Date }) {
  const { text, more } = dueText(load, now)
  return (
    <span>
      <span
        className={cn(
          "inline-flex items-center gap-2 whitespace-nowrap",
          load.overdue && "font-semibold",
          text === "No date" && "text-muted-foreground"
        )}
      >
        {load.overdue && <Dot className="bg-late" />}
        {load.overdue && <span className="sr-only">Overdue, </span>}
        {text}
      </span>
      {more.map((line) => (
        <span key={line} className="block text-xs text-muted-foreground">
          {line}
        </span>
      ))}
    </span>
  )
}

/** The next things dispatch can do with a load. The first one marked as main is the usual one. */
export function Steps({
  load,
  onAct,
  className,
}: {
  load: Load
  onAct: (l: Load, step: string) => void
  className?: string
}) {
  if (!load.steps?.length) return null
  return (
    <span className={cn("flex flex-wrap gap-2", className)}>
      {load.steps.map(([step, name, main]) => (
        <button
          key={step}
          aria-label={`${name}, ${names(load).name}`}
          onClick={() => onAct(load, step)}
          className={cn(
            "min-h-11 rounded-lg px-3.5 text-[13px] font-medium transition-colors md:min-h-9",
            main
              ? "bg-ink text-on-ink hover:bg-ink/85"
              : "bg-muted hover:bg-foreground/12"
          )}
        >
          {name}
        </button>
      ))}
    </span>
  )
}
