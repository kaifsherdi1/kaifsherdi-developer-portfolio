import { useEffect, useState } from 'react'

const formatTime = (timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date())

/** "HH:MM" in the given IANA time zone, refreshed every 20 seconds. */
export function useLocalTime(timeZone: string) {
  const [time, setTime] = useState(() => formatTime(timeZone))

  useEffect(() => {
    const id = window.setInterval(() => setTime(formatTime(timeZone)), 20_000)
    return () => window.clearInterval(id)
  }, [timeZone])

  return time
}
