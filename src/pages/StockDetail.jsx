import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid,
} from 'recharts'
import {
  loadJSON, rupee, crore, pct, signedPct, num, VERDICT_CLASS, isNum,
} from '../format.js'

const RANGES = { '1Y': 365, '5Y': 365 * 5, 'Max': Infinity }

export default function StockDetail() {
  const { id } = useParams()
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)
  const [range, setRange] = useState('5Y')

  useEffect(() => {
    setD(null)
    loadJSON(`${id}.json`).then(setD).catch((e) => setErr(e.message))
  }, [id])

  const series = useMemo(() => {
    if (!d?.prices?.length) return []
    if (range === 'Max') return d.prices
    const cutoff = new Date(d.prices[d.prices.length - 1].t)
    cutoff.setDate(cutoff.getDate() - RANGES[range])
    const c = cutoff.toISOString().slice(0, 10)
    return d.prices.filter((p) => p.t >= c)
  }, [d, range])

  if (err) return <div className="notice error">Could not load: {err}</div>
  if (!d) return <div className="notice">Loading…</div>

  const pos = isNum(d.upside) && d.upside >= 0

  return (
    <div className="detail">
      <Link to="/" className="back">← All stocks</Link>

      <header className="detail-head">
        <div>
          <div className="dh-sym">
            {d.symbol}
            <span className={`badge ${VERDICT_CLASS[d.verdict]}`}>{d.verdict}</span>
          </div>
          <div className="dh-name">{d.name}</div>
          <div className="dh-chips">
            <span className="chip">{d.sector}</span>
            <span className="chip ghost">β {num(d.beta)}</span>
            <span className="chip ghost">{d.isFinancial ? 'Bank/NBFC model' : 'DCF model'}</span>
          </div>
        </div>
        <div className="dh-verdict">
          <div className="dh-price">
            <span className="k">Current price</span>
            <span className="big">{rupee(d.price)}</span>
          </div>
          <div className="dh-price">
            <span className="k">Fair value</span>
            <span className="big">{rupee(d.fairValue)}</span>
          </div>
          <div className={`dh-up ${pos ? 'pos' : 'neg'}`}>
            {signedPct(d.upside)}<small>{pos ? 'upside' : 'downside'}</small>
          </div>
        </div>
      </header>

      {!d.reliable && (
        <div className="notice warn">
          ⚠ Flagged <strong>REVIEW</strong> — the model's outputs for this stock are
          unstable {d.bank?.note ? `(${d.bank.note})` : '(extreme/negative values from noisy inputs)'}.
          Treat the headline number with caution.
        </div>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Price history</h3>
          <div className="range-tabs">
            {Object.keys(RANGES).map((r) => (
              <button key={r} className={range === r ? 'active' : ''} onClick={() => setRange(r)}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="chart">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f8cff" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#4f8cff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="t" tick={{ fill: '#8b97a8', fontSize: 11 }} minTickGap={48} />
              <YAxis
                tick={{ fill: '#8b97a8', fontSize: 11 }}
                width={56}
                domain={['auto', 'auto']}
                tickFormatter={(v) => '₹' + v}
              />
              <Tooltip
                contentStyle={{ background: '#0f1623', border: '1px solid #243043', borderRadius: 8 }}
                labelStyle={{ color: '#cbd5e1' }}
                formatter={(v) => [rupee(v), 'Close']}
              />
              {isNum(d.fairValue) && (
                <ReferenceLine y={d.fairValue} stroke="#22c55e" strokeDasharray="5 4"
                  label={{ value: 'Fair', fill: '#22c55e', fontSize: 11, position: 'insideTopRight' }} />
              )}
              <Area type="monotone" dataKey="c" stroke="#4f8cff" strokeWidth={2} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="cols">
        {d.isFinancial ? <BankPanel d={d} /> : <DcfPanel d={d} />}
        <InputsPanel d={d} />
      </div>

      <HistoryPanel d={d} />
    </div>
  )
}

function Row({ k, v, hint }) {
  return (
    <div className="row">
      <span className="k" title={hint}>{k}</span>
      <span className="v">{v}</span>
    </div>
  )
}

function DcfPanel({ d }) {
  const o = d.dcf || {}
  return (
    <section className="panel">
      <div className="panel-head"><h3>Valuation — DCF + Multiples</h3></div>
      <Row k="Cost of equity (Ke)" v={pct(o.ke)} hint="Average of CAPM and Gordon" />
      <Row k="Cost of debt (Kd)" v={pct(o.kd)} />
      <Row k="WACC" v={pct(o.wacc)} />
      <Row k="Enterprise Value (avg)" v={crore(o.ev)} />
      <Row k="PV of EV" v={crore(o.pvEv)} />
      <Row k="Equity value" v={crore(o.bvTotal)} />
      <div className="row hl">
        <span className="k">Intrinsic value / share</span>
        <span className="v strong">{rupee(o.valuePerShare)}</span>
      </div>
      <Row k="Target (multiples)" v={rupee(o.target)} hint="Avg of PE-based and BV-based value" />
    </section>
  )
}

function BankPanel({ d }) {
  const b = d.bank || {}
  return (
    <section className="panel">
      <div className="panel-head"><h3>Valuation — Excess-Return / P/B</h3></div>
      <Row k="Return on Equity (ROE)" v={pct(b.roe)} hint="RONW, 4-yr average" />
      <Row k="Cost of equity (Ke)" v={pct(b.ke)} />
      <Row k="Sustainable growth (g)" v={pct(b.g)} />
      <Row k="Book value / share" v={rupee(b.bvps)} />
      <Row k="Current P/B" v={num(b.curPb) + '×'} />
      <Row k="Fair P/B" v={num(b.fairPb) + '×'} hint="(ROE − g) / (Ke − g)" />
      <div className="row hl">
        <span className="k">Intrinsic value / share</span>
        <span className="v strong">{rupee(b.intrinsicPb)}</span>
      </div>
      <Row k="DDM cross-check" v={rupee(b.intrinsicDdm)} />
      {b.note && <div className="panel-note">⚠ {b.note}</div>}
    </section>
  )
}

function InputsPanel({ d }) {
  const i = d.inputs || {}
  return (
    <section className="panel">
      <div className="panel-head"><h3>Key inputs (₹ Cr)</h3></div>
      <Row k="Price" v={rupee(i.price)} />
      <Row k="Beta" v={num(i.beta)} />
      <Row k="Market return / Risk-free" v={`${pct(i.marketReturn)} / ${pct(i.riskFree)}`} />
      <Row k="Total debt" v={crore(i.debt)} />
      <Row k="Net worth" v={crore(i.networth)} />
      <Row k="Cash + Investments" v={crore((i.cash || 0) + (i.investments || 0))} />
      <Row k="Face value" v={rupee(i.faceValue, 0)} />
      <Row k="Shares (Cr)" v={num(i.shares, 1)} />
      <Row k="Tax rate" v={pct(i.taxRate)} />
    </section>
  )
}

const METRICS = [
  ['ev', 'Enterprise Value'],
  ['anp', 'Adj. Net Profit'],
  ['pbitda', 'PBITDA'],
  ['eps', 'EPS'],
  ['bvps', 'Book Value/sh'],
  ['dps', 'Dividend/sh'],
]

function HistoryPanel({ d }) {
  const h = d.history || {}
  const years = h.years || []
  if (!years.length) return null
  return (
    <section className="panel">
      <div className="panel-head"><h3>Historical fundamentals</h3></div>
      <div className="table-wrap">
        <table className="hist">
          <thead>
            <tr>
              <th>Year</th>
              {years.map((y, i) => <th key={i}>{isNum(y) ? y : '—'}</th>)}
            </tr>
          </thead>
          <tbody>
            {METRICS.map(([key, label]) => (
              <tr key={key}>
                <td className="rl">{label}</td>
                {(h[key] || []).map((v, i) => (
                  <td key={i}>{isNum(v) ? (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-IN') : num(v)) : '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
