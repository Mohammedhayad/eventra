import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import {
  Alert,
  AlertDescription,
  Badge,
  Card,
  CardContent,
  InputGroup,
  InputGroupAddon,
  InputGroupAddonIcon,
  InputGroupInput,
} from '@/components/flowcn'
import { CLUB_CATEGORIES } from '@/lib/clubCategories'
import api from '@/services/api'

function ClubsPage() {
  const [clubs, setClubs] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadClubs = async () => {
      try {
        const response = await api.get('/clubs')
        setClubs(response.data.clubs)
      } catch {
        setError('Could not load clubs. Please try again in a moment.')
      } finally {
        setLoading(false)
      }
    }

    loadClubs()
  }, [])

  const matchingClubs = useMemo(() => {
    const term = search.trim().toLowerCase()
    return clubs.filter((club) => {
      const categories = [club.category, ...(club.secondaryCategories || [])]
      if (category !== 'All' && !categories.includes(category)) return false
      return !term || `${club.name} ${club.shortCode || ''} ${club.description}`
        .toLowerCase()
        .includes(term)
    })
  }, [clubs, category, search])

  const filterClass = (active) =>
    active
      ? 'shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground'
      : 'shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground'

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-8">
      <section className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Campus community</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Clubs & societies</h1>
        <p className="max-w-2xl text-muted-foreground">
          Find your community across professional societies, technical clubs, arts, service, and more.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <InputGroup className="h-11 md:max-w-md">
          <InputGroupAddon>
            <InputGroupAddonIcon icon={Search} />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder="Search clubs or short codes"
            aria-label="Search clubs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>

        <div className="flex gap-2 overflow-x-auto pb-2 md:flex-wrap" aria-label="Filter by category">
          <button
            type="button"
            className={filterClass(category === 'All')}
            aria-pressed={category === 'All'}
            onClick={() => setCategory('All')}
          >
            All clubs
          </button>
          {CLUB_CATEGORIES.map((name) => (
            <button
              key={name}
              type="button"
              className={filterClass(category === name)}
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </section>

      {loading && <p className="text-muted-foreground">Loading clubs...</p>}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!loading && !error && matchingClubs.length === 0 && (
        <Card className="items-center py-12 text-center">
          <CardContent>
            <p className="font-medium">No clubs found</p>
            <p className="text-sm text-muted-foreground">Try another search or category.</p>
          </CardContent>
        </Card>
      )}

      {!loading && !error && matchingClubs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matchingClubs.map((club) => (
            <Link
              key={club._id}
              to={`/clubs/${club._id}`}
              className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Card className="h-full gap-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="flex h-full flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold leading-snug">{club.name}</h2>
                    {club.shortCode && (
                      <Badge className="shrink-0">{club.shortCode}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{club.category}</Badge>
                    {(club.secondaryCategories || []).map((name) => (
                      <Badge key={name} variant="secondary">{name}</Badge>
                    ))}
                  </div>
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {club.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-sm">
                    <span className="text-muted-foreground">Upcoming events</span>
                    <span className="font-semibold text-primary">{club.upcomingEventCount || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}

export default ClubsPage
