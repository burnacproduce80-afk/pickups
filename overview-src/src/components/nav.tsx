import { motion } from "motion/react"
import {
  Archive,
  LayoutGrid,
  ListTodo,
  LogOut,
  Moon,
  SquarePen,
  Sun,
} from "lucide-react"

import { BoardIcon } from "@/components/board-icon"
import { Dot } from "@/components/status"
import { cn } from "@/lib/utils"
import { BOARDS, type Board, type Load } from "@/lib/work"

export type View = "overview" | "action" | "closed" | Board

export function Nav({
  id,
  view,
  open,
  action,
  boards,
  dark,
  onGo,
  onDark,
  onBoards,
  onSignOut,
}: {
  id: string
  view: View
  open: Load[]
  action: number | string
  /** The sections, with whether their loads have arrived. */
  boards: [Board, boolean][]
  dark: boolean
  onGo: (v: View) => void
  onDark: (dark: boolean) => void
  onBoards?: () => void
  onSignOut?: () => void
}) {
  const item = (
    v: View,
    label: string,
    icon: React.ReactNode,
    count?: number | string,
    late?: boolean
  ) => (
    <li key={v} className="relative">
      {view === v && (
        <motion.span
          aria-hidden
          layoutId={`nav-bar-${id}`}
          className="absolute inset-y-2 left-0 w-[3px] bg-ink"
          transition={{ type: "spring", stiffness: 480, damping: 38 }}
        />
      )}
      <button
        aria-current={view === v ? "page" : undefined}
        onClick={() => onGo(v)}
        className={cn(
          "flex h-11 w-full items-center gap-4 pr-5 pl-9 text-left text-sm transition-colors hover:text-foreground",
          view === v ? "font-semibold text-foreground" : "text-muted-foreground"
        )}
      >
        {icon}
        {label}
        {count !== undefined && (
          <span className="ml-auto flex items-center gap-2 text-[13px] font-normal text-muted-foreground tabular-nums">
            {late && (
              <>
                <Dot className="bg-late" />
                <span className="sr-only">Has late loads,</span>
              </>
            )}
            {count}
          </span>
        )}
      </button>
    </li>
  )
  const icon = "size-[18px] shrink-0"
  const small =
    "flex h-11 w-full items-center gap-4 pr-5 pl-9 text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
  return (
    <div className="flex h-full flex-col overflow-y-auto py-9">
      <p className="mb-10 pl-9 text-[27px] leading-none font-extrabold tracking-[-0.045em]">
        NRV Dash
      </p>
      <nav aria-label="Main">
        <ul>
          {item("overview", "Overview", <LayoutGrid className={icon} />)}
          {item(
            "action",
            "Needs action",
            <ListTodo className={icon} />,
            action
          )}
          {item("closed", "Closed", <Archive className={icon} />)}
        </ul>
        <h2 className="mt-8 mb-3 pl-7 text-sm font-semibold">Sections</h2>
        <ul>
          {boards.map(([b, loaded]) => {
            const mine = open.filter((l) => l.board === b)
            return item(
              b,
              BOARDS[b].name,
              <BoardIcon board={b} className={icon} />,
              loaded ? mine.length : "–",
              mine.some((l) => l.overdue)
            )
          })}
        </ul>
      </nav>
      <div className="mt-auto pt-8">
        {onBoards && (
          <button className={small} onClick={onBoards}>
            <SquarePen aria-hidden className={icon} />
            Edit and add loads
          </button>
        )}
        <button className={small} onClick={() => onDark(!dark)}>
          {dark ? (
            <Sun aria-hidden className={icon} />
          ) : (
            <Moon aria-hidden className={icon} />
          )}
          {dark ? "Light mode" : "Dark mode"}
        </button>
        {onSignOut && (
          <button className={small} onClick={onSignOut}>
            <LogOut aria-hidden className={icon} />
            Sign out
          </button>
        )}
      </div>
    </div>
  )
}
