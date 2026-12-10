import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import {
  Alert,
  AlertDescription,
  Button,
  ButtonEndIcon,
  Checkbox,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Label,
} from '@/components/flowcn'
import AuthShell from '@/components/AuthShell'
import api from '@/services/api'
import useAuth from '@/hooks/useAuth'
import { isCollegeEmail, COLLEGE_EMAIL_MESSAGE } from '@/utils/validators'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [formData, setFormData] = useState({ email: '', password: '' })
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!isCollegeEmail(formData.email)) {
      setError(COLLEGE_EMAIL_MESSAGE)
      return
    }

    if (!formData.password) {
      setError('Please enter your password')
      return
    }

    try {
      setLoading(true)
      const response = await api.post('/auth/login', formData)
      const { token, user } = response.data

      login(token, user, remember)
      navigate(user.role === 'admin' ? '/admin' : '/')
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not reach the server. Is it running?'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">
          Welcome back
        </p>
        <h2 className="text-3xl font-semibold tracking-tight">Sign in to Eventra</h2>
        <p className="mt-2 text-muted-foreground">
          Pick up where campus life is happening.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Field>
          <FieldLabel htmlFor="email">College email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@bmsit.in"
            value={formData.email}
            onChange={handleChange}
            className="h-11"
          />
          <FieldDescription>Only @bmsit.in emails can sign in.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={formData.password}
            onChange={handleChange}
            className="h-11"
          />
        </Field>

        <div className="flex items-center gap-2">
          <Checkbox
            id="remember"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <Label htmlFor="remember" className="cursor-pointer font-normal">
            Keep me signed in
          </Label>
        </div>

        <Button type="submit" disabled={loading} className="mt-1 h-12 w-full text-base font-semibold">
          {loading ? 'Signing in...' : 'Sign in'}
          {!loading && <ButtonEndIcon icon={ArrowRight} />}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Eventra?{' '}
        <Link to="/register" className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}

export default Login