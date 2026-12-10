import { Link } from 'react-router-dom'
import { Avatar, AvatarFallback, Badge } from '@/components/flowcn'

const PHOTO = '/college.jpg'
function AuthShell({ children }) {
  return (
    <div
      data-appearance="light"
      className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-2"
    >
      <section className="relative hidden overflow-hidden lg:block">
        <img
          src={PHOTO}
          alt="Students gathered on campus"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-black/10" />

        <div className="relative flex min-h-screen flex-col justify-between p-12 text-white">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-white/95">
              <img src="/logo-mark.png" alt="" className="h-6 w-auto" />
            </span>
            <span className="text-xl font-semibold tracking-tight">Eventra</span>
          </Link>

          <div className="flex max-w-xl flex-col gap-6">
            <Badge variant="outline" className="w-fit border-white/40 text-white">
              Your campus, connected
            </Badge>
            <h1 className="text-5xl font-semibold leading-tight tracking-tight">
              Make more of your time on campus.
            </h1>
            <p className="text-lg text-white/80">
              Discover events, reserve your spot in seconds and walk in with a QR pass.
            </p>
            <div className="flex items-center gap-4">
              <div className="flex">
                {['RS', 'AP', 'MK'].map((initials) => (
                  <Avatar key={initials} size="sm" className="-mr-2 border-2 border-white/40">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                ))}
              </div>
              <p className="pl-2 text-sm text-white/80">
                Join your fellow students on Eventra
              </p>
            </div>
          </div>

          <p className="text-sm text-white/70">
            BMS Institute of Technology and Management · Student life, all in one place
          </p>
        </div>
      </section>

      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 flex items-center gap-2 lg:hidden">
            <img src="/logo-mark.png" alt="" className="h-8 w-auto" />
            <span className="text-xl font-semibold tracking-tight">Eventra</span>
          </Link>
          {children}
        </div>
      </main>
    </div>
  )
}

export default AuthShell