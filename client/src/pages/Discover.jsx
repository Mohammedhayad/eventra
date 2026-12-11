import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, MapPin } from 'lucide-react'
import { Search } from 'lucide-react'
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  ButtonIcon,
  Card,
  CardContent,
  InputGroup,
  InputGroupAddon,
  InputGroupAddonIcon,
  InputGroupInput,
} from '@/components/flowcn'
import EventBanner from '@/components/EventBanner'
import api from '@/services/api'
import { cn } from '@/lib/utils'
import { ALL_ICON, getCategoryIcon } from '@/lib/categories'

const formatWhen = (event) =>
  `${new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })} · ${event.time}`

const priceText = (event) =>
  event.registrationFee > 0 ? `₹${event.registrationFee}` : 'Free'

function Discover() {
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  useEffect(() => {
    const loadData = async () => {
      try {
        const [eventsResponse, categoriesResponse] = await Promise.all([
          api.get('/events'),
          api.get('/events/categories'),
        ])
        setEvents(eventsResponse.data.events)
        setCategories(categoriesResponse.data.categories)
      } catch {
        setError('Could not load events. Please try again in a moment.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const term = search.trim().toLowerCase()

  const matching = events.filter((event) => {
    if (new Date(event.date) < today) return false
    if (category !== 'All' && event.category !== category) return false
    if (!term) return true

    const text = `${event.title} ${event.description} ${event.venue} ${event.category}`
    return text.toLowerCase().includes(term)
  })

  const featured = matching[0]
  const upcoming = matching.slice(1)

  const openEvent = (id) => navigate(`/events/${id}`)

  const handleKeyDown = (e, id) => {
    if (e.key === 'Enter') openEvent(id)
  }

  const chipClass = (active) =>
    active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-8">
      <section className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          Discover
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          What's happening on campus
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Find workshops, fests, talks and hackathons, and reserve your spot in a few taps.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <InputGroup className="h-11 md:max-w-md">
          <InputGroupAddon>
            <InputGroupAddonIcon icon={Search} />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder="Search events, venues or topics"
            aria-label="Search events"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>

        <div className="flex gap-2 overflow-x-auto pb-1 md:flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            className={chipClass(category === 'All')}
            onClick={() => setCategory('All')}
          >
            <ButtonIcon icon={ALL_ICON} />
            All events
          </Button>

          {categories.map((name) => (
            <Button
              key={name}
              variant="ghost"
              size="sm"
              className={chipClass(category === name)}
              onClick={() => setCategory(name)}
            >
              <ButtonIcon icon={getCategoryIcon(name)} />
              {name}
            </Button>
          ))}
        </div>
      </section>

      {loading && <p className="text-muted-foreground">Loading events...</p>}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!loading && !error && matching.length === 0 && (
        <Card className="items-center py-12 text-center">
          <CardContent>
            <p className="font-medium">No events found</p>
            <p className="text-sm text-muted-foreground">
              Try a different search or category.
            </p>
          </CardContent>
        </Card>
      )}

      {featured && (
        <Card
          role="link"
          tabIndex={0}
          onClick={() => openEvent(featured._id)}
          onKeyDown={(e) => handleKeyDown(e, featured._id)}
          className="cursor-pointer gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md md:flex-row"
        >
          <EventBanner
            event={featured}
            className={cn('w-full md:w-1/2')}
          />

          <CardContent className="flex flex-1 flex-col justify-center gap-4 p-6 md:p-8">
            <div className="flex items-center gap-2">
              <Badge>Featured</Badge>
              <Badge variant="secondary">{featured.category}</Badge>
              <Badge variant="outline">
                {featured.participationType === 'team'
                  ? `Team · ${featured.minTeamSize}–${featured.maxTeamSize} members`
                  : 'Individual'}
              </Badge>
            </div>

            <h2 className="text-2xl font-semibold tracking-tight">{featured.title}</h2>
            <p className="line-clamp-3 text-muted-foreground">{featured.description}</p>

            <div className="flex flex-col gap-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <CalendarDays className="size-4" aria-hidden="true" />
                {formatWhen(featured)}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="size-4" aria-hidden="true" />
                {featured.venue}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-lg font-semibold">{priceText(featured)}</span>
              <Button tabIndex={-1}>View event</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold tracking-tight">Upcoming events</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event) => (
              <Card
                key={event._id}
                role="link"
                tabIndex={0}
                onClick={() => openEvent(event._id)}
                onKeyDown={(e) => handleKeyDown(e, event._id)}
                className="cursor-pointer gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md"
              >
                <EventBanner event={event} className="w-full" />

                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{event.category}</Badge>
                    <span className="text-sm font-semibold">{priceText(event)}</span>
                  </div>
                  <Badge variant="outline" className="w-fit">
                    {event.participationType === 'team'
                      ? `Team · ${event.minTeamSize}–${event.maxTeamSize} members`
                      : 'Individual'}
                  </Badge>

                  <h3 className="line-clamp-2 text-base font-semibold leading-snug">
                    {event.title}
                  </h3>

                  <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                      {formatWhen(event)}
                    </span>
                    <span className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{event.venue}</span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default Discover