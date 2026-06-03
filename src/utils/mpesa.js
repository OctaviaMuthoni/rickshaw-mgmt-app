// utils/mpesa.js  — M-Pesa SMS parser + business-rule helpers

/**
 * Parse a raw Safaricom M-Pesa confirmation SMS.
 *
 * Handles two message shapes:
 *   RECEIVED : "SHJ1234ABC Confirmed. You have received Ksh700 from NAME 07XX on 20/5/26 at 8:00 AM"
 *   SENT/PAY  : "SHJ9001AAA Confirmed. Ksh1500 sent to MERCHANT 07XX on 18/5/26 at 2:00 PM"
 *
 * Returns { code, amount, date: Date|null, direction: 'in'|'out'|'unknown' }
 */
export function parseMpesa(raw = '') {
  const text = raw.trim()

  // --- Transaction code (uppercase alphanum, 10 chars) ---
  const codeMatch = text.match(/\b([A-Z0-9]{10})\b/)
  const code = codeMatch ? codeMatch[1] : null

  // --- Amount: "Ksh700", "KSh 1,500", "Kes700" ---
  const amountMatch = text.match(/[Kk][Ss][Hh]\.?\s*([\d,]+(?:\.\d{1,2})?)/i)
  const amount = amountMatch
    ? parseFloat(amountMatch[1].replace(/,/g, ''))
    : null

  // --- Date: DD/M/YY or DD/MM/YYYY ---
  const dateMatch = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/)
  let date = null
  if (dateMatch) {
    let [, d, m, y] = dateMatch
    if (y.length === 2) y = '20' + y
    date = new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`)
    if (isNaN(date)) date = null
  }

  // --- Direction ---
  let direction = 'unknown'
  if (/received/i.test(text))           direction = 'in'
  else if (/sent to|paid to/i.test(text)) direction = 'out'

  return { code, amount, date, direction }
}

/**
 * Determine day type for a given Date object.
 * holidays: Set of 'YYYY-MM-DD' strings
 */
export function getDayType(date, holidaySet = new Set()) {
  if (!date || isNaN(date)) return 'normal'
  const dow = date.getDay()           // 0 = Sunday
  if (dow === 0) return 'sunday'
  const key = toDateKey(date)
  if (holidaySet.has(key)) return 'holiday'
  return 'normal'
}

/** Compute expected remittance based on day type and daily_remit */
export function expectedRemit(dailyRemit, dayType) {
  if (dayType === 'sunday')  return 0
  if (dayType === 'holiday') return dailyRemit / 2
  return dailyRemit
}

/** Format a Date as YYYY-MM-DD */
export function toDateKey(date) {
  if (!date) return ''
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

/** Format KES currency */
export function kes(value) {
  return 'KES ' + Number(value || 0).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}
