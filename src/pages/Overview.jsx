import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadJSON, rupee, signedPct, num, VERDICT_CLASS, isNum } from '../format.js'

const VERDICTS = ['ALL', 'BUY', 'HOLD', 'SELL', 'REVIEW']
const SORTS = {
  upside: 'Upside ▼',
  upsideAsc: 'Upside ▲',
  name: 'Name A–Z',
  price: 'Price ▼',
}

export default function Overview() {
  const [stocks, setStocks] = useState(null)
  const [err, setErr] = useState(null)
  const [q, setQ] = useState('')
  const [verdict, setVerdict] = useState('ALL')
  const [sector, setSector] = useState('ALL')
  const [sort, setSort] = useState('upside')

  useEffect(() => {
    loadJSON('stocks.json').then(setStocks).catch((e) => setErr(e.message))
  }, [])

  const sectors = useMemo(() => {
    if (!stocks) return []
    return ['ALL', ...Array.from(new Set(stocks.map((s) => s.sector))).sort()]
  }, [stocks])

  const counts = useMemo(() => {
    const c = { BUY: 0, HOLD: 0, SELL: 0, REVIEW: 0 }
    stocks?.forEach((s) => (c[s.verdict] = (c[s.verdict] || 0) + 1))
    return c
  }, [stocks])

  const rows = useMemo(() => {
    if (!stocks) return []
    let r = stocks.filter((s) => {
      if (verdict !== 'ALL' && s.verdict !== verdict) return false
      if (sector !== 'ALL' && s.sector !== sector) return false
      if (q) {
        const t = (s.symbol + ' ' + s.name).toLowerCase()
        if (!t.includes(q.toLowerCase())) return false
      }
      return true
    })
    const up = (s) => (isNum(s.upside) ? s.upside : -Infinity)
    const cmp = {
      upside: (a, b) => up(b) - up(a),
      upsideAsc: (a, b) => up(a) - up(b),
      name: (a, b) => a.name.localeCompare(b.name),
      price: (a, b) => (b.price || 0) - (a.price || 0),
    }[sort]
    return [...r].sort(cmp)
  }, [stocks, q, verdict, sector, sort])

  if (err) return <div className="notice error">Could not load data: {err}</div>
  if (!stocks) return <div className="notice">Loading valuations…</div>

  return (
    <>
      <section className="summary">
        {['BUY', 'HOLD', 'SELL', 'REVIEW'].map((v) => (
          <button
            key={v}
            className={`stat ${VERDICT_CLASS[v]} ${verdict === v ? 'active' : ''}`}
            onClick={() => setVerdict(verdict === v ? 'ALL' : v)}
          >
            <span className="stat-num">{counts[v] || 0}</span>
            <span className="stat-label">{v}</span>
          </button>
        ))}
      </section>

      <section className="controls">
        <input
          className="search"
          placeholder="Search symbol or company…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={sector} onChange={(e) => setSector(e.target.value)}>
          {sectors.map((s) => (
            <option key={s} value={s}>{s === 'ALL' ? 'All sectors' : s}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
        <span className="result-count">{rows.length} stocks</span>
      </section>

      <section className="grid">
        {rows.map((s) => (
          <Link to={`/stock/${s.id}`} key={s.id} className="card">
            <div className="card-top">
              <div>
                <div className="card-sym">{s.symbol}</div>
                <div className="card-name">{s.name}</div>
              </div>
              <span className={`badge ${VERDICT_CLASS[s.verdict]}`}>{s.verdict}</span>
            </div>

            <div className="card-mid">
              <div>
                <span className="k">Price</span>
                <span className="val">{rupee(s.price)}</span>
              </div>
              <div>
                <span className="k">Fair value</span>
                <span className="val">{rupee(s.fairValue)}</span>
              </div>
            </div>

            <div className="card-bottom">
              <span className={`upside ${isNum(s.upside) && s.upside >= 0 ? 'pos' : 'neg'}`}>
                {signedPct(s.upside)}
              </span>
              <UpsideBar upside={s.upside} />
            </div>

            <div className="card-foot">
              <span className="chip">{s.sector}</span>
              <span className="chip ghost">β {num(s.beta)}</span>
              <span className="chip ghost">{s.method}</span>
            </div>
          </Link>
        ))}
      </section>
    </>
  )
}

function UpsideBar({ upside }) {
  if (!isNum(upside)) return <div className="bar muted" />
  const clamped = Math.max(-0.5, Math.min(0.5, upside))
  const w = Math.abs(clamped) * 100 // 0..50
  const pos = upside >= 0
  return (
    <div className="bar">
      <div className="bar-zero" />
      <div
        className={`bar-fill ${pos ? 'pos' : 'neg'}`}
        style={{ width: `${w}%`, [pos ? 'left' : 'right']: '50%' }}
      />
    </div>
  )
}
