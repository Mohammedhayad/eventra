import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import './Welcome.css'

function Welcome() {
  return (
    <div className="welcome">
      <div className="welcome-inner">
        <div className="welcome-photo">
          <img
            src="/welcome-bmsit.jpg"
            alt="BMS Institute of Technology and Management campus"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        </div>

        <div className="welcome-body">
          <Logo size="lg" stacked showTagline />

          <p className="welcome-text">
            Find campus events, register in seconds, pay online and walk in
            with your QR pass.
          </p>

          <div className="welcome-actions">
            <Link to="/register" className="welcome-btn welcome-btn-primary">
              Get Started
            </Link>
            <Link to="/login" className="welcome-btn welcome-btn-outline">
              Login
            </Link>
            <Link to="/events" className="welcome-guest">
              Continue as guest
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Welcome