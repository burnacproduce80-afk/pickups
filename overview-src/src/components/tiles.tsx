import {
  CalendarClock,
  CircleAlert,
  CirclePause,
  type LucideIcon,
} from "lucide-react"
import { motion } from "motion/react"

import { RollingNumber } from "@/components/motion-bits"
import { cn } from "@/lib/utils"
import type { Load, Metric } from "@/lib/work"

export const METRICS: Record<Metric, { name: string; icon: LucideIcon }> = {
  overdue: { name: "Overdue", icon: CircleAlert },
  dueToday: { name: "Due today", icon: CalendarClock },
  blocked: { name: "On hold", icon: CirclePause },
}

export function Tiles({
  loads,
  ready,
  active,
  onPick,
}: {
  loads: Load[]
  ready: boolean
  active: Metric | null
  onPick: (m: Metric | null) => void
}) {
  return (
    <div className="grid grid-cols-3 gap-2.5 md:gap-5">
      {(Object.keys(METRICS) as Metric[]).map((m) => {
        const { name, icon: Icon } = METRICS[m]
        const on = active === m
        return (
          <motion.button
            key={m}
            aria-pressed={on}
            onClick={() => onPick(on ? null : m)}
            whileHover={{ y: -4 }}
            whileTap={{ y: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="rounded-2xl bg-card p-4 text-left shadow-tile transition-[background-color,color,box-shadow] duration-200 hover:shadow-row aria-pressed:bg-feature aria-pressed:text-feature-foreground md:rounded-3xl md:p-6"
          >
            <span
              className={cn(
                "grid size-10 place-items-center rounded-lg md:size-12",
                on ? "bg-white text-black" : "bg-ink text-on-ink"
              )}
            >
              <Icon aria-hidden className="size-5" />
            </span>
            <span
              className={cn(
                "mt-5 block text-[13px] md:mt-7",
                on ? "text-feature-muted" : "text-muted-foreground"
              )}
            >
              {name}
            </span>
            <span className="mt-1 block text-[26px] leading-none font-bold tracking-[-0.03em]">
              {ready ? (
                <RollingNumber value={loads.filter((l) => l[m]).length} />
              ) : (
                <span aria-label="not loaded yet">–</span>
              )}
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}
