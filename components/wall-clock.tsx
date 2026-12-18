"use client"

import { useEffect, useState, useRef } from "react"

export interface WallClockProps {
  timeZone?: string
  label?: string
  size?: "lg" | "sm"
  now?: Date | null
  is24Hour?: boolean
}

interface ZoneTimeParts {
  hours24: number
  minutes: number
  seconds: number
  tzAbbr: string
  isDst: boolean
}

function getZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)

  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  )
  const roundedUtc = Math.floor(date.getTime() / 1000) * 1000
  return Math.round((asUtc - roundedUtc) / 60000)
}

function getTimeInZone(date: Date, timeZone: string): ZoneTimeParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).formatToParts(date)

  const getVal = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""

  const hours24 = Number(getVal("hour")) % 24
  const minutes = Number(getVal("minute"))
  const seconds = Number(getVal("second"))
  const tzAbbr = getVal("timeZoneName") || timeZone

  const year = date.getUTCFullYear()
  const janOffset = getZoneOffsetMinutes(new Date(Date.UTC(year, 0, 1, 12, 0, 0)), timeZone)
  const julOffset = getZoneOffsetMinutes(new Date(Date.UTC(year, 6, 1, 12, 0, 0)), timeZone)
  const currentOffset = getZoneOffsetMinutes(date, timeZone)
  const isDst = janOffset !== julOffset && currentOffset > Math.min(janOffset, julOffset)

  return { hours24, minutes, seconds, tzAbbr, isDst }
}

// Precompute static dial markers
const HOUR_MARKERS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 - 90) * (Math.PI / 180)
  const isMainHour = i % 3 === 0
  const outerRadius = 44
  const innerRadius = isMainHour ? 38 : 40

  return {
    x1: 50 + Math.cos(angle) * innerRadius,
    y1: 50 + Math.sin(angle) * innerRadius,
    x2: 50 + Math.cos(angle) * outerRadius,
    y2: 50 + Math.sin(angle) * outerRadius,
    isMain: isMainHour,
  }
})

const MINUTE_MARKERS = Array.from({ length: 60 }, (_, i) => {
  if (i % 5 === 0) return null
  const angle = (i * 6 - 90) * (Math.PI / 180)
  const outerRadius = 44
  const innerRadius = 42

  return {
    x1: 50 + Math.cos(angle) * innerRadius,
    y1: 50 + Math.sin(angle) * innerRadius,
    x2: 50 + Math.cos(angle) * outerRadius,
    y2: 50 + Math.sin(angle) * outerRadius,
  }
}).filter((m): m is NonNullable<typeof m> => m !== null)

export function WallClock({
  timeZone = "UTC",
  label = "UTC",
  size = "lg",
  now,
  is24Hour = true,
}: WallClockProps) {
  const [internalTime, setInternalTime] = useState<Date | null>(null)

  // Track cumulative rotations to avoid counter-clockwise snap at 12 o'clock
  const secondRotation = useRef(0)
  const minuteRotation = useRef(0)
  const hourRotation = useRef(0)
  const prevSeconds = useRef(-1)
  const prevMinutes = useRef(-1)
  const prevHours = useRef(-1)

  useEffect(() => {
    if (now !== undefined) return
    setInternalTime(new Date())
    const timer = setInterval(() => {
      setInternalTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [now])

  const time = now !== undefined ? now : internalTime
  const { hours24, minutes, seconds, tzAbbr, isDst } = time
    ? getTimeInZone(time, timeZone)
    : { hours24: 0, minutes: 0, seconds: 0, tzAbbr: timeZone === "UTC" ? "UTC" : "", isDst: false }

  const hours = hours24 % 12

  // Calculate base rotation angles
  const baseSecondDegrees = seconds * 6
  const baseMinuteDegrees = minutes * 6 + seconds * 0.1
  const baseHourDegrees = hours * 30 + minutes * 0.5

  if (time) {
    // Handle seconds wrap-around (59 -> 0)
    if (prevSeconds.current !== -1 && prevSeconds.current > 45 && seconds < 15) {
      secondRotation.current += 360
    }
    prevSeconds.current = seconds

    // Handle minutes wrap-around (59 -> 0)
    if (prevMinutes.current !== -1 && prevMinutes.current > 45 && minutes < 15) {
      minuteRotation.current += 360
    }
    prevMinutes.current = minutes

    // Handle hours wrap-around (11 -> 0)
    if (prevHours.current !== -1 && prevHours.current > 9 && hours < 3) {
      hourRotation.current += 360
    }
    prevHours.current = hours
  }

  const secondDegrees = baseSecondDegrees + secondRotation.current
  const minuteDegrees = baseMinuteDegrees + minuteRotation.current
  const hourDegrees = baseHourDegrees + hourRotation.current

  const hours12 = hours24 % 12 || 12
  const period = hours24 >= 12 ? "PM" : "AM"

  const digitalTime = time
    ? `${(is24Hour ? hours24 : hours12).toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    : "--:--:--"

  const isLarge = size === "lg"

  return (
    <div className="relative flex flex-col items-center gap-3">
      {/* City / Timezone label */}
      <div className="flex items-center gap-2">
        <span
          className={
            isLarge
              ? "text-sm font-medium tracking-widest uppercase text-foreground"
              : "text-xs font-medium tracking-widest uppercase text-foreground"
          }
        >
          {label}
        </span>
        {tzAbbr && (
          <span className="px-2 py-0.5 rounded-md bg-accent/10 border border-accent/30 text-[11px] font-medium text-accent tracking-wider">
            {tzAbbr}
          </span>
        )}
        {isDst && (
          <span
            title="Daylight Saving Time active"
            className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-medium text-muted-foreground tracking-wider uppercase"
          >
            DST
          </span>
        )}
      </div>

      {/* Clock container */}
      <div className="relative">
        {/* Subtle shadow effect */}
        <div className="absolute inset-0 rounded-full bg-foreground/5 blur-2xl scale-110" />

        <svg
          viewBox="0 0 100 100"
          className={
            isLarge
              ? "w-72 h-72 md:w-96 md:h-96 drop-shadow-lg"
              : "w-40 h-40 md:w-44 md:h-44 drop-shadow-md"
          }
        >
          {/* Clock face background */}
          <circle cx="50" cy="50" r="48" className="fill-card stroke-border" strokeWidth="0.5" />

          {/* Inner subtle ring */}
          <circle cx="50" cy="50" r="46" fill="none" className="stroke-border/50" strokeWidth="0.3" />

          {/* Minute markers */}
          {MINUTE_MARKERS.map((marker, i) => (
            <line
              key={`minute-${i}`}
              x1={marker.x1}
              y1={marker.y1}
              x2={marker.x2}
              y2={marker.y2}
              className="stroke-muted-foreground/30"
              strokeWidth="0.3"
              strokeLinecap="round"
            />
          ))}

          {/* Hour markers */}
          {HOUR_MARKERS.map((marker, i) => (
            <line
              key={`hour-${i}`}
              x1={marker.x1}
              y1={marker.y1}
              x2={marker.x2}
              y2={marker.y2}
              className={marker.isMain ? "stroke-foreground" : "stroke-foreground/70"}
              strokeWidth={marker.isMain ? "1.2" : "0.6"}
              strokeLinecap="round"
            />
          ))}

          {/* Hour hand */}
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="26"
            className="stroke-foreground"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{
              transformOrigin: "50px 50px",
              transform: `rotate(${hourDegrees}deg)`,
              transition: "transform 0.5s cubic-bezier(0.4, 2.08, 0.55, 0.44)",
            }}
          />

          {/* Minute hand */}
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="16"
            className="stroke-foreground"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{
              transformOrigin: "50px 50px",
              transform: `rotate(${minuteDegrees}deg)`,
              transition: "transform 0.5s cubic-bezier(0.4, 2.08, 0.55, 0.44)",
            }}
          />

          {/* Second hand */}
          <g
            style={{
              transformOrigin: "50px 50px",
              transform: `rotate(${secondDegrees}deg)`,
              transition: "transform 0.1s cubic-bezier(0.4, 2.08, 0.55, 0.44)",
            }}
          >
            <line x1="50" y1="58" x2="50" y2="12" className="stroke-accent" strokeWidth="0.8" strokeLinecap="round" />
            {/* Second hand counterweight */}
            <circle cx="50" cy="56" r="1.5" className="fill-accent" />
          </g>

          {/* Center cap */}
          <circle cx="50" cy="50" r="3" className="fill-foreground" />
          <circle cx="50" cy="50" r="1.5" className="fill-card" />
        </svg>
      </div>

      {/* Digital clock display */}
      <div className="flex flex-col items-center gap-1">
        <div
          className={
            isLarge
              ? "font-mono text-3xl md:text-4xl font-light tracking-widest text-foreground tabular-nums flex items-baseline"
              : "font-mono text-xl md:text-2xl font-light tracking-widest text-foreground tabular-nums flex items-baseline"
          }
        >
          <span>{digitalTime}</span>
          {!is24Hour && time && (
            <span
              className={
                isLarge
                  ? "ml-2 text-sm md:text-base font-normal tracking-wider text-muted-foreground"
                  : "ml-1.5 text-xs font-normal tracking-wider text-muted-foreground"
              }
            >
              {period}
            </span>
          )}
        </div>
        {isLarge && (
          <span className="text-xs text-muted-foreground tracking-wide">
            {is24Hour ? "24-HOUR FORMAT" : "12-HOUR FORMAT"}
          </span>
        )}
      </div>
    </div>
  )
}
