import { Routes, Route, Link } from 'react-router-dom'
import Overview from './pages/Overview.jsx'
import StockDetail from './pages/StockDetail.jsx'

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">N50</span>
          <span>
            <strong>Nifty&nbsp;50 Valuation</strong>
            <small>Fundamental fair-value model · FY25-26</small>
          </span>
        </Link>
        <a
          className="topbar-link"
          href="https://github.com"
          target="_blank"
          rel="noreferrer"
        >
          Methodology
        </a>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/stock/:id" element={<StockDetail />} />
        </Routes>
      </main>

      <footer className="footer">
        Educational model — not investment advice. Prices from Yahoo Finance;
        fundamentals from Capitaline exports.
      </footer>
    </div>
  )
}
