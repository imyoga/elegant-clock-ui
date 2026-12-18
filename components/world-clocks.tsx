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
  const [is24Hour, setIs24Hour] = useState(true)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const toggleFormat = () => setIs24Hour((prev) => !prev)

  return (
    <main
      onClick={toggleFormat}
      className="min-h-screen w-full flex flex-col items-center justify-center gap-8 p-8 cursor-pointer select-none"
    >
      {/* 12h / 24h format toggle button in top-right corner */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          toggleFormat()
        }}
        aria-pressed={!is24Hour}
        aria-label={is24Hour ? "Switch to 12-hour format" : "Switch to 24-hour format"}
        className="fixed top-4 right-4 z-50 px-3 py-1.5 rounded-md bg-accent/10 border border-accent/30 backdrop-blur-sm text-xs font-medium text-accent tracking-wider hover:bg-accent/20 transition-colors cursor-pointer"
      >
        {is24Hour ? "24H" : "12H"}
      </button>

      <div className="w-full max-w-5xl flex flex-col items-center gap-10">
        <WallClock timeZone="UTC" label="UTC" size="lg" now={now} is24Hour={is24Hour} />

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-4 border-t border-border/50">
          {WORLD_CLOCKS.map((clock) => (
            <WallClock
              key={clock.timeZone}
              timeZone={clock.timeZone}
              label={clock.label}
              size="sm"
              now={now}
              is24Hour={is24Hour}
            />
          ))}
        </div>
      </div>

      <p className="text-muted-foreground text-sm tracking-widest uppercase font-light">
        Time in motion
      </p>
    </main>
  )
}
