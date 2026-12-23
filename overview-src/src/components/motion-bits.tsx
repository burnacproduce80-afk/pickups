import { useState } from "react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
} from "motion/react"

/** Leans a little toward the pointer. Touch and reduced motion get a still surface. */
export function Tilt({ children, ...props }: HTMLMotionProps<"section">) {
  const still = useReducedMotion()
  const spring = { stiffness: 220, damping: 22 }
  const rotateX = useSpring(useMotionValue(0), spring)
  const rotateY = useSpring(useMotionValue(0), spring)
  return (
    <motion.section
      {...props}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return
        const box = e.currentTarget.getBoundingClientRect()
        rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 2)
        rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -2)
      }}
      onPointerLeave={() => {
        rotateX.set(0)
        rotateY.set(0)
      }}
    >
      {children}
    </motion.section>
  )
}

/** A number that rolls up or down to its new value. */
export function RollingNumber({ value }: { value: number }) {
  const [seen, setSeen] = useState({ value, up: true })
  if (seen.value !== value) setSeen({ value, up: value > seen.value })
  return (
    <span className="inline-grid">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className="col-start-1 row-start-1"
          initial={{ y: seen.up ? "70%" : "-70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: seen.up ? "-70%" : "70%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
