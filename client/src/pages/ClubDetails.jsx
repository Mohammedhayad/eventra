import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarDays, MapPin } from 'lucide-react'
import {
  Alert,
  AlertDescription,
  Badge,
  Card,
  CardContent,
} from '@/components/flowcn'
import api from '@/services/api'

const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

function ClubDetails() {
  const { clubId } = useParams()
  const [club, setClub] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadClub = async () => {
      try {
        const response = await api.get(`/clubs/${clubId}`)
        setClub(response.data.club)
        setEvents(response.data.events)
      } catch (requestError) {
        setError(
          requestError.response?.status === 404
            ? 'Club not found.'
            : 'Could not load this club. Please try again later.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadClub()
  }, [clubId])

  if (loading) {
    return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">Loading club...</main>
  }

  if (error || !club) {
    return (
      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:px-8">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Link className="font-medium text-primary hover:underline" to="/clubs">Back to clubs</Link>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-8">
      <Link className="w-fit font-medium text-primary hover:underline" to="/clubs">← Back to clubs</Link>
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{club.category}</Badge>
          {(club.secondaryCategories || []).map((name) => (
            <Badge key={name} variant="secondary">{name}</Badge>
          ))}
          {club.shortCode && <Badge>{club.shortCode}</Badge>}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{club.name}</h1>
        <p className="max-w-3xl text-muted-foreground">{club.description}</p>
        <p className="max-w-3xl text-xs text-muted-foreground">
          Profile summarized from the BMSIT&amp;M Clubs Analysis (13 December 2026).
          Published activity examples are historical; confirm current activities,
          schedules and recruitment with the club.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Events by this club</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {events.length} {events.length === 1 ? 'event' : 'events'}
          </p>
        </div>
        {events.length === 0 ? (
          <Card className="items-center py-10 text-center">
            <CardContent>
              <p className="font-medium">No events yet</p>
              <p className="text-sm text-muted-foreground">Check back for upcoming club events.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <Card key={event._id} className="gap-4">
                <CardContent className="flex h-full flex-col gap-3">
                  <Badge variant="secondary" className="w-fit">{event.category}</Badge>
                  <h3 className="text-lg font-semibold leading-snug">{event.title}</h3>
                  <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                      {formatDate(event.date)} · {event.time}
                    </span>
                    <span className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0" aria-hidden="true" />
                      {event.venue}
                    </span>
                  </div>
                  <Link
                    className="mt-auto inline-flex w-fit rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                    to={`/events/${event._id}`}
                  >
                    View & register
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default ClubDetails
