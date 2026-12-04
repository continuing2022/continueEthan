export function Orbit() {
  return (
    <div className="orbit" aria-hidden="true">
      <svg className="orbit__ellipse" viewBox="0 0 330 100" fill="none">
        <ellipse
          cx="165"
          cy="50"
          rx="160"
          ry="46"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeDasharray="9 8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}
