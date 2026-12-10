import { Outlet } from 'react-router-dom'
import AppHeader from '@/components/AppHeader'

function AppLayout() {
  return (
    <div data-appearance="light" className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <Outlet />
    </div>
  )
}

export default AppLayout