export function catBadgeClass(category) {
  return {
    maintenance: 'badge-amber',
    legal: 'badge-blue',
    fuel: 'badge-purple',
    insurance: 'badge-green',
    other: 'badge-red'
  }[category] || 'badge-blue'
}

export function perfColor(pct) {
  if (pct >= 95) return 'var(--green)'
  if (pct >= 70) return 'var(--accent)'
  return 'var(--red)'
}

export function dayTypeBadgeClass(dayType) {
  if (dayType === 'sunday') return 'badge-blue'
  if (dayType === 'holiday') return 'badge-purple'
  return 'badge-green'
}

export function formatDate(value, locale = 'en-KE') {
  if (!value) return ''
  const date = typeof value === 'string' || typeof value === 'number'
    ? new Date(value)
    : value
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(locale, {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}
