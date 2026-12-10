// Birthdays, work anniversaries and new joiners. Pure functions over people already loaded,
// so the People dashboard and Home apply the same rules. Dates are calendar days at midnight UTC.

import { DAY_MS } from "@/lib/dates"

export type CelebrationPerson = {
  dateOfBirth: Date | null
  joinDate: Date | null
}

export const BIRTHDAY_DAYS_AHEAD = 7
export const ANNIVERSARY_DAYS_AHEAD = 7
export const NEW_JOINER_DAYS = 30

// The next time a month and day falls on or after today: this year or next year, so an
// early-January date shows in late December. 29 February falls on 1 March in other years.
function nextOccurrence(month: number, day: number, today: Date): Date {
  for (const add of [0, 1]) {
    const d = new Date(Date.UTC(today.getUTCFullYear() + add, month, day))
    if (d >= today) return d
  }
  return new Date(Date.UTC(today.getUTCFullYear() + 1, month, day))
}

/** People whose birthday is today or within the next `days` days, soonest first. */
export function upcomingBirthdays<P extends CelebrationPerson>(people: P[], today: Date, days = BIRTHDAY_DAYS_AHEAD) {
  const last = new Date(today.getTime() + days * DAY_MS)
  return people
    .flatMap((p) => {
      if (!p.dateOfBirth) return []
      const on = nextOccurrence(p.dateOfBirth.getUTCMonth(), p.dateOfBirth.getUTCDate(), today)
      return on <= last ? [{ person: p, on }] : []
    })
    .sort((a, b) => a.on.getTime() - b.on.getTime())
}

/** People with a work anniversary (one year or more) today or within the next `days` days. */
export function upcomingAnniversaries<P extends CelebrationPerson>(people: P[], today: Date, days = ANNIVERSARY_DAYS_AHEAD) {
  const last = new Date(today.getTime() + days * DAY_MS)
  return people
    .flatMap((p) => {
      if (!p.joinDate || p.joinDate >= today) return []
      const on = nextOccurrence(p.joinDate.getUTCMonth(), p.joinDate.getUTCDate(), today)
      const years = on.getUTCFullYear() - p.joinDate.getUTCFullYear()
      return years >= 1 && on <= last ? [{ person: p, on, years }] : []
    })
    .sort((a, b) => a.on.getTime() - b.on.getTime())
}

/** People who joined in the last `days` days (up to and including today), newest first. */
export function recentJoiners<P extends CelebrationPerson>(people: P[], today: Date, days = NEW_JOINER_DAYS) {
  const since = new Date(today.getTime() - days * DAY_MS)
  return people
    .filter((p) => p.joinDate && p.joinDate >= since && p.joinDate <= today)
    .sort((a, b) => b.joinDate!.getTime() - a.joinDate!.getTime())
}
