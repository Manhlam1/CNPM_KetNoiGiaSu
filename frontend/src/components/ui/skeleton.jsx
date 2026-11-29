import { cn } from "@/lib/utils"
function Skeleton({ className, ...props }) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-[var(--radius-sm)] bg-line", className)}
      {...props}
    />
  )
}
export { Skeleton }
