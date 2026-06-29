const KOREAN_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function formatYmd(dateLike) {
  const date = dateLike instanceof Date ? new Date(dateLike) : new Date(`${dateLike}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    throw new Error('유효하지 않은 날짜입니다.')
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}${month}${day}`
}

export function getYmdForInput(date = new Date()) {
  const normalizedDate = new Date(date)
  const year = normalizedDate.getFullYear()
  const month = String(normalizedDate.getMonth() + 1).padStart(2, '0')
  const day = String(normalizedDate.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getWeekdayLabel(dateLike) {
  const date = dateLike instanceof Date ? dateLike : new Date(`${dateLike}T00:00:00`)
  return KOREAN_WEEKDAYS[date.getDay()]
}

export function getMondayToFriday(baseDateLike) {
  const baseDate =
    baseDateLike instanceof Date ? new Date(baseDateLike) : new Date(`${baseDateLike}T00:00:00`)

  if (Number.isNaN(baseDate.getTime())) {
    throw new Error('유효하지 않은 날짜입니다.')
  }

  const day = baseDate.getDay()
  const distanceToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(baseDate)
  monday.setDate(baseDate.getDate() + distanceToMonday)

  return Array.from({ length: 5 }, (_, index) => {
    const currentDate = new Date(monday)
    currentDate.setDate(monday.getDate() + index)

    const year = currentDate.getFullYear()
    const month = String(currentDate.getMonth() + 1).padStart(2, '0')
    const dayOfMonth = String(currentDate.getDate()).padStart(2, '0')

    return {
      date: `${year}-${month}-${dayOfMonth}`,
      ymd: formatYmd(currentDate),
      weekday: getWeekdayLabel(currentDate),
    }
  })
}
