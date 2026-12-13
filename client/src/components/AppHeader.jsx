import { Link, useLocation } from 'react-router-dom'
import { buttonVariants } from '@/components/flowcn'
import useAuth from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

function AppHeader() {
  const { user } = useAuth()
  const { pathname } = useLocation()

  const links = [
    {
      to: '/',
      label: 'Discover',
      active: pathname === '/' || pathname.startsWith('/events'),
    },
    {
      to: '/clubs',
      label: 'Clubs',
      active: pathname.startsWith('/clubs'),
    },
  ]

  if (user?.role === 'student') {
    links.push({
      to: '/my-registrations',
      label: 'My tickets',
      active:
        pathname.startsWith('/my-registrations') ||
        pathname.startsWith('/registrations'),
    })
  }

  if (user?.role === 'admin') {
    links.push(
      {
        to: '/admin',
        label: 'Admin',
        active: pathname.startsWith('/admin') && !pathname.startsWith('/admin/checkin'),
      },
      {
        to: '/admin/checkin',
        label: 'Check-in',
        active: pathname.startsWith('/admin/checkin'),
      }
    )
  }

  if (user?.role === 'organizer') {
    links.push({
      to: '/organizer',
      label: 'My events',
      active: pathname.startsWith('/organizer'),
    })
  }

  const initial = user ? user.name.trim().charAt(0).toUpperCase() : ''

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-8">
        <div className="flex flex-1 items-center">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="" className="h-7 w-auto" />
            <span className="text-xl font-semibold tracking-tight">Eventra</span>
          </Link>
        </div>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                'border-b-2 py-5 text-sm font-medium transition-colors',
                link.active
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-2">
          {user ? (
            <Link
              to="/profile"
              title={user.name}
              aria-label="Profile"
              className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
            >
              {initial}
            </Link>
          ) : (
            <>
              <Link to="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Sign in
              </Link>
              <Link to="/register" className={buttonVariants({ size: 'sm' })}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {links.length > 1 && (
        <nav className="flex gap-1 overflow-x-auto border-t border-border px-4 py-2 md:hidden">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                'whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium',
                link.active
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}

export default AppHeader