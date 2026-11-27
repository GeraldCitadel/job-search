import { Form, Link, redirect, useActionData, useNavigation } from 'react-router'
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import { verifyLogin } from '~/lib/auth/auth.server'
import { createUserSession, getUserId, logout } from '~/lib/auth/session.server'

export async function loader({ request }: LoaderFunctionArgs) {
  const userId = await getUserId(request)
  if (userId) return redirect('/jobs')
  return null
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData()

  // If logout button is clicked anywhere
  if (formData.get("intent") === "logout") {
    return logout(request);
  }

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const redirectTo = (formData.get('redirectTo') as string) || '/jobs'

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  const user = await verifyLogin(email, password)
  if (!user) {
    return { error: 'Invalid email or password' }
  }

  return createUserSession(user.id, redirectTo)
}

export default function LoginPage() {
  const actionData = useActionData<{ error?: string }>()
  const navigation = useNavigation()
  const isSubmitting = navigation.state === 'submitting'

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-xl shadow-md">
            AP
          </div>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">ApplyPilot</span>
        </div>
        <h2 className="mt-4 text-center text-xl font-semibold text-slate-700">
          Sign in to your job dashboard
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10">

          {actionData?.error && (
            <div className="mb-4 p-3 rounded-lg bg-burgundy-50 border border-burgundy-200 text-burgundy-800 text-sm">
              {actionData.error}
            </div>
          )}

          <Form method="post" className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700">Email address</label>
              <input
                type="email"
                name="email"
                placeholder='e.g johnsmith@gmail.com'
                required
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <input
                type="password"
                name="password"
                placeholder='********'
                required
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-600 transition disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </Form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-400">Or continue with</span>
              </div>
            </div>

            <a
              href="/api/auth/google"
              className="mt-4 w-full inline-flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              Sign in with Google
            </a>
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">Don't have an account yet?
            <Link to="/register" className="font-bold text-teal-700 hover:text-teal-800"> Register</Link>
          </p>
        </div>
      </div>
    </div>
  )
}