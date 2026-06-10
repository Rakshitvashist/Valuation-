// Shared formatting + data-loading helpers.

export const BASE = import.meta.env.BASE_URL

export async function loadJSON(path) {
  const res = await fetch(`${BASE}data/${path}`)
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`)
  return res.json()
}

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const nf2 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export const isNum = (v) => typeof v === 'number' && isFinite(v)

export function rupee(v, dp = 2) {
  if (!isNum(v)) return '—'
  return '₹' + (dp === 0 ? nf.format(v) : nf2.format(v))
}

// Big rupee-crore figures (already in ₹ Cr in the data)
export function crore(v) {
  if (!isNum(v)) return '—'
  if (Math.abs(v) >= 100000) return '₹' + nf2.format(v / 100000) + ' L Cr'
  return '₹' + nf.format(v) + ' Cr'
}

export function pct(v, dp = 1) {
  if (!isNum(v)) return '—'
  return (v * 100).toFixed(dp) + '%'
}

export function signedPct(v, dp = 1) {
  if (!isNum(v)) return '—'
  const s = (v * 100).toFixed(dp) + '%'
  return v > 0 ? '+' + s : s
}

export function num(v, dp = 2) {
  if (!isNum(v)) return '—'
  return v.toFixed(dp)
}

export const VERDICT_CLASS = {
  BUY: 'v-buy',
  HOLD: 'v-hold',
  SELL: 'v-sell',
  REVIEW: 'v-review',
  'N/A': 'v-review',
}
