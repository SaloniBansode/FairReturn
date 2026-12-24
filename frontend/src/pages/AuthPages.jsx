import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Card } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import { apiErrorMessage } from '../services/apiError'

const fieldClass = 'mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50'

function FieldError({ children }) {
  return children ? <p className="mt-1 text-xs text-red-600">{children}</p> : null
}

function roleDashboard(role) {
  return `/${role}`
}

function validPhone(value) {
  return (/^[+()\d.\s-]+$/.test(value) && value.length >= 7 && value.length <= 32)
    || 'Enter a valid phone number'
}

function passwordWithinUtf8Limit(value) {
  return new TextEncoder().encode(value).length <= 72 || 'Password is too long'
}

export function LoginPage() {
  const { login } = useAuth()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState('')

  const submit = async data => {
    setFormError('')
    try {
      const user = await login(data)
      const requestedPath = location.state?.from?.pathname
      navigate(requestedPath || roleDashboard(user.role), { replace: true })
    } catch (error) {
      setFormError(apiErrorMessage(error, 'Unable to sign in. Please try again.'))
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-137px)] items-center justify-center bg-slate-50 px-5 py-12">
      <form onSubmit={handleSubmit(submit)} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-navy-950">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-500">Sign in to your FairReturn workspace.</p>
        {location.state?.logoutWarning && <p role="status" className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{location.state.logoutWarning}</p>}
        {formError && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <label className="mt-6 block text-sm font-semibold text-slate-700">Email
          <input type="email" autoComplete="email" maxLength={254} {...register('email', { required: 'Email is required', maxLength: { value: 254, message: 'Email address is too long' }, setValueAs: value => value.trim() })} className={fieldClass} placeholder="name@example.com" />
        </label>
        <FieldError>{errors.email?.message}</FieldError>
        <label className="mt-4 block text-sm font-semibold text-slate-700">Password
          <input type="password" autoComplete="current-password" maxLength={72} {...register('password', { required: 'Password is required', maxLength: { value: 72, message: 'Password is too long' }, validate: passwordWithinUtf8Limit })} className={fieldClass} />
        </label>
        <FieldError>{errors.password?.message}</FieldError>
        <div className="mt-3 text-right"><Link to="/forgot-password" className="text-sm font-semibold text-blue-600 hover:text-blue-700">Forgot password?</Link></div>
        <button disabled={isSubmitting} type="submit" className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="mt-5 text-center text-sm text-slate-500">New to FairReturn? <Link to="/register" className="font-semibold text-blue-600">Create an account</Link></p>
      </form>
    </main>
  )
}

export function RegisterPage() {
  const { register: signUp } = useAuth()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { role: 'customer' },
  })
  const [formError, setFormError] = useState('')
  const navigate = useNavigate()

  const submit = async data => {
    setFormError('')
    try {
      const user = await signUp(data)
      navigate(roleDashboard(user.role), { replace: true })
    } catch (error) {
      setFormError(apiErrorMessage(error, 'Unable to create the account. Please try again.'))
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-137px)] items-center justify-center bg-slate-50 px-5 py-12">
      <form onSubmit={handleSubmit(submit)} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-navy-950">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">Create a secure customer, seller, or inspector account.</p>
        {formError && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Full name
            <input autoComplete="name" maxLength={120} {...register('name', {
              required: 'Full name is required',
              maxLength: { value: 120, message: 'Full name is too long' },
              setValueAs: value => value.trim(),
              validate: value => value.length > 0 || 'Full name is required',
            })} className={fieldClass} />
            <FieldError>{errors.name?.message}</FieldError>
          </label>
          <label className="text-sm font-semibold text-slate-700">Account type
            <select {...register('role', { required: true })} className={fieldClass}>
              <option value="customer">Customer</option>
              <option value="seller">Seller</option>
              <option value="inspector">Inspector</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Email
            <input type="email" autoComplete="email" maxLength={254} {...register('email', {
              required: 'Email is required',
              maxLength: { value: 254, message: 'Email address is too long' },
              setValueAs: value => value.trim(),
            })} className={fieldClass} />
            <FieldError>{errors.email?.message}</FieldError>
          </label>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Phone number
            <input type="tel" autoComplete="tel" minLength={7} maxLength={32} {...register('phone', {
              required: 'Phone number is required',
              setValueAs: value => value.trim(),
              validate: validPhone,
            })} className={fieldClass} />
            <FieldError>{errors.phone?.message}</FieldError>
          </label>
          <label className="text-sm font-semibold text-slate-700">Password
            <input type="password" autoComplete="new-password" minLength={8} maxLength={72} {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Use at least 8 characters' },
              maxLength: { value: 72, message: 'Password is too long' },
              validate: passwordWithinUtf8Limit,
            })} className={fieldClass} />
            <FieldError>{errors.password?.message}</FieldError>
          </label>
          <label className="text-sm font-semibold text-slate-700">Confirm password
            <input type="password" autoComplete="new-password" maxLength={72} {...register('confirmPassword', {
              required: 'Please confirm your password',
              validate: value => value === watch('password') || 'Passwords do not match',
            })} className={fieldClass} />
            <FieldError>{errors.confirmPassword?.message}</FieldError>
          </label>
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">Administrator accounts are provisioned through a restricted setup process, not public registration.</p>
        <button disabled={isSubmitting} type="submit" className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="mt-5 text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-blue-600">Sign in</Link></p>
      </form>
    </main>
  )
}

export function ForgotPasswordPage() {
  return (
    <main className="flex min-h-[calc(100vh-137px)] items-center justify-center bg-slate-50 px-5 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-navy-950">Password recovery</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Password recovery is not available yet. No reset email will be sent. Please contact your account administrator for assistance.</p>
        <Link to="/login" className="mt-6 inline-flex min-h-10 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Back to sign in</Link>
      </Card>
    </main>
  )
}

export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { name: user.name, phone: user.phone || '' },
  })
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    reset({ name: user.name, phone: user.phone || '' })
  }, [user, reset])

  const submit = async values => {
    setMessage('')
    setFormError('')
    try {
      const response = await api.patch('/auth/me', values)
      updateUser(response.data.data.user)
      setMessage('Profile updated.')
    } catch (error) {
      setFormError(apiErrorMessage(error, 'Unable to update your profile.'))
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-navy-950">Your profile</h1>
        <p className="mt-2 text-sm capitalize text-slate-500">{user.role} account</p>
        {message && <p role="status" className="mt-5 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
        {formError && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Name
            <input maxLength={120} {...register('name', {
              required: 'Name is required',
              maxLength: { value: 120, message: 'Name is too long' },
              setValueAs: value => value.trim(),
              validate: value => value.length > 0 || 'Name is required',
            })} className={fieldClass} />
            <FieldError>{errors.name?.message}</FieldError>
          </label>
          <label className="block text-sm font-semibold text-slate-700">Email
            <input value={user.email} readOnly className={`${fieldClass} bg-slate-50 text-slate-500`} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Phone
            <input type="tel" maxLength={32} {...register('phone', {
              maxLength: { value: 32, message: 'Phone number is too long' },
              setValueAs: value => value.trim(),
              validate: value => value === '' || validPhone(value),
            })} className={fieldClass} />
            <FieldError>{errors.phone?.message}</FieldError>
          </label>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save changes'}</Button>
        </form>
      </Card>
    </div>
  )
}
