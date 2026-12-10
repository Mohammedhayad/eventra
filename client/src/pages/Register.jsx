import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import {
  Alert,
  AlertDescription,
  Button,
  ButtonEndIcon,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
} from '@/components/flowcn'
import AuthShell from '@/components/AuthShell'
import api from '@/services/api'
import { isCollegeEmail, COLLEGE_EMAIL_MESSAGE } from '@/utils/validators'

function Register() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    name: '',
    collegeId: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!formData.name.trim()) {
      setError('Please enter your name')
      return
    }

    if (!isCollegeEmail(formData.email)) {
      setError(COLLEGE_EMAIL_MESSAGE)
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    try {
      setLoading(true)
      await api.post('/auth/register', {
        name: formData.name,
        collegeId: formData.collegeId,
        email: formData.email,
        password: formData.password,
      })
      setSuccess('Account created! Taking you to sign in...')
      setTimeout(() => navigate('/login'), 1500)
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
          Join Eventra
        </p>
        <h2 className="text-3xl font-semibold tracking-tight">Create your account</h2>
        <p className="mt-2 text-muted-foreground">
          Use your college mail id to sign up.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert variant="success">
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        <Field>
          <FieldLabel htmlFor="name">Full name</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Your name"
            value={formData.name}
            onChange={handleChange}
            className="h-11"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="collegeId">College ID / USN (optional)</FieldLabel>
          <Input
            id="collegeId"
            name="collegeId"
            placeholder="Your college ID"
            value={formData.collegeId}
            onChange={handleChange}
            className="h-11"
          />
        </Field>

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
          <FieldDescription>Only @bmsit.in emails are allowed.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            value={formData.password}
            onChange={handleChange}
            className="h-11"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Type the password again"
            value={formData.confirmPassword}
            onChange={handleChange}
            className="h-11"
          />
        </Field>

        <Button type="submit" disabled={loading} className="mt-1 h-12 w-full text-base font-semibold">
          {loading ? 'Creating account...' : 'Create account'}
          {!loading && <ButtonEndIcon icon={ArrowRight} />}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}

export default Register