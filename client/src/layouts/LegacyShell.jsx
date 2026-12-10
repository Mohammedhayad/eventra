import { Outlet } from 'react-router-dom'

function LegacyShell() {
  return (
    <div className="container main-content">
      <Outlet />
    </div>
  )
}

export default LegacyShell