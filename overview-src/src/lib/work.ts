// The rules live in work-model.js, which the page loads first. This file only describes them and words them.
export type Board = "air" | "farm" | "smp" | "trl" | "rec"
export type Tone = "todo" | "moving" | "hold" | "done" | "off"
export type Step = [step: string, name: string, main?: boolean]
export type Status = [value: string, name: string, finished?: boolean]

export type Raw = { board: Board; id: string; closed: boolean }
export type Load = Raw & {
  key: string
  project: string
  title: string
  status: string
  statuses?: Status[]
  steps?: Step[]
  owner: string | null
  kind?: string
  unit?: string
  brief?: string[] | null
  sitting?: {
    days: number
    text: string
    since: string
    seen: string
    place: string
  } | null
  blocker: string | null
  alert: string | null | undefined
  reason?: string
  notes?: string
  due: string | Date | null
  day: string | null
  end: number
  came?: Date | null
  updated?: Date
  completedAt?: Date | null
  history?: [string, Date][]
  details?: [string, unknown][]
  overdue: boolean
  dueToday: boolean
  blocked: boolean
  open: boolean
}
export type Metric = "overdue" | "dueToday" | "blocked"

export type Source = {
  items?: (() => Raw[]) | null
  loading?: boolean
  error?: string | null
  success?: Date | null
  active?: boolean
}
export type Sources = Record<Board, Source>
export type MailCheck = {
  busy: boolean
  text: string
  finished?: boolean
  warning?: string
}

type Model = {
  isoDay(d: Date): string
  select(
    items: Raw[],
    by: {
      board?: string
      owner?: string
      query?: string
      metric?: string
    },
    now: Date
  ): { base: Load[]; queue: Load[] }
  mailCheck(asked: string, status: unknown): MailCheck
  connect(
    sources: Sources,
    subscribe: unknown,
    notify: (announce: boolean) => void
  ): (list: Board[]) => void
}
declare const WorkModel: Model
export const model = () => WorkModel

export type Config = {
  projects: Partial<Record<Board, string>>
  demo?: boolean
  role?: string
  dark?: boolean
  onTheme?: (dark: boolean) => void
  act: (l: Load, step: string) => void
  setStatus: (l: Load, status: string) => void
  askRefresh?: (at: string) => Promise<unknown>
  refreshStatus?: () => unknown
  emailCheck?: () => Date | null
  signOut?: () => void
  openSource?: (l?: { board: Board; id?: string }) => void
  subscribe: unknown
}

export const BOARDS: Record<
  Board,
  { name: string; one: string; about: string }
> = {
  air: {
    name: "Airport",
    one: "Airport pickup",
    about: "Air freight to collect. Due the day it is ready.",
  },
  farm: {
    name: "NRV pick ups",
    one: "NRV pick up",
    about: "Pick ups from farms and warehouses.",
  },
  smp: {
    name: "Samples",
    one: "Sample",
    about: "Samples, marketing and sprinter deliveries.",
  },
  trl: {
    name: "Trailers",
    one: "Trailer",
    about: "Trailers sitting in one place.",
  },
  rec: {
    name: "Reclamation",
    one: "Reclamation",
    about: "Loblaws rejections to bring back.",
  },
}

const HOLD = [
  "Check",
  "Off list - check",
  "Arrived - not ready",
  "Not ready yet",
  "Waiting for trailer",
]
const TODO = [
  "Ready - not picked up",
  "Ready to pick up",
  "Scheduled",
  "Requested",
  "Sitting",
]
const OFF = ["Cancelled", "Dump or donate", "Past - no update"]
export const toneOf = (status: string, finished?: boolean): Tone =>
  OFF.includes(status)
    ? "off"
    : finished
      ? "done"
      : HOLD.includes(status)
        ? "hold"
        : TODO.includes(status)
          ? "todo"
          : "moving"
export const statusName = (l: Load) =>
  l.statuses?.find(([value]) => value === l.status)?.[1] ?? l.status

/** "PO 48312 · Menzies" becomes the name, with the PO in the line under it. */
export function names(l: Load) {
  const [, po, name] = /^(PO .+?) · (.+)$/.exec(l.title) ?? []
  const type = l.kind || BOARDS[l.board].one
  const place = l.sitting?.place ?? ""
  return { name: name ?? l.title, type, more: po ?? place }
}

export const isDone = (l: Load) => l.closed && !OFF.includes(l.status)

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`
const daysFrom = (day: string, now: Date) =>
  Math.round(
    (+new Date(day + "T12:00") - +new Date(model().isoDay(now) + "T12:00")) /
      864e5
  )
export const clock = (d: Date) =>
  d.toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" })
export const shortDay = (d: Date) =>
  d.toLocaleDateString("en-CA", { month: "short", day: "numeric" })
export const timeLabel = (d: Date) => `${shortDay(d)}, ${clock(d)}`

/** When it is due, with a quieter second line. Trailers and rejections have no deadline, only an age. */
export function dueText(l: Load, now: Date): { text: string; more: string[] } {
  if (l.sitting) {
    const { text, since, seen } = l.sitting
    return {
      text: text || "Days not known",
      more: [
        since && `since ${since}`,
        seen && !l.closed && `last seen ${seen}`,
      ].filter(Boolean) as string[],
    }
  }
  if (l.board === "rec") {
    if (!l.came) return { text: "", more: [] }
    const n = -daysFrom(model().isoDay(l.came), now)
    return {
      text: n < 1 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`,
      more: ["rejected"],
    }
  }
  if (!l.day) return { text: "No date", more: [] }
  const n = daysFrom(l.day, now)
  const more = l.due instanceof Date ? [clock(l.due)] : []
  if (l.overdue && n < 0) return { text: `${plural(-n, "day")} late`, more }
  const text =
    n === 0
      ? "Today"
      : n === 1
        ? "Tomorrow"
        : n === -1
          ? "Yesterday"
          : shortDay(new Date(l.day + "T12:00"))
  return { text, more }
}
