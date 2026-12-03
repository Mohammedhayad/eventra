import './Logo.css'

function Logo({ size = 'md', stacked = false, showTagline = false }) {
  const classes = ['logo', `logo-${size}`, stacked ? 'logo-stacked' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes}>
      <img className="logo-mark" src="/logo-mark.png" alt="" />
      <span className="logo-text">EVENTRA</span>
      {showTagline && <span className="logo-tagline">Event Experience Hub</span>}
    </span>
  )
}

export default Logo