import { Container, Package, Plane, Undo2, Warehouse } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Board } from "@/lib/work"

const ICONS = {
  air: Plane,
  farm: Warehouse,
  smp: Package,
  trl: Container,
  rec: Undo2,
}

export function BoardIcon({
  board,
  className,
}: {
  board: Board
  className?: string
}) {
  const Icon = ICONS[board]
  return <Icon aria-hidden className={cn("size-4 shrink-0", className)} />
}
