"use client"

import { useEffect, useState } from "react"
import { WallClock } from "@/components/wall-clock"

const WORLD_CLOCKS = [
  { label: "Toronto", timeZone: "America/Toronto" },
  { label: "London, UK", timeZone: "Europe/London" },
  { label: "Mumbai, IN", timeZone: "Asia/Kolkata" },
  { label: "Sydney, AUS", timeZone: "Australia/Sydney" },
] as const

export function WorldClocks() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-10">
      <WallClock timeZone="UTC" label="UTC" size="lg" now={now} />

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-4 border-t border-border/50">
        {WORLD_CLOCKS.map((clock) => (
          <WallClock
            key={clock.timeZone}
            timeZone={clock.timeZone}
            label={clock.label}
            size="sm"
            now={now}
          />
        ))}
      </div>
    </div>
  )
}
