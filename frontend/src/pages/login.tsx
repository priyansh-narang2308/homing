import { AuthLayout } from '@/components/auth/auth-layout'
import { AuthForm } from '@/components/auth/auth-form'

export function LoginPage({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  return (
    <AuthLayout
      title={initialMode === 'signup' ? 'Create your Homing account' : 'Log in to Homing'}
      subtitle="Sign in or create an account with email and password or Google."
    >
      <AuthForm initialMode={initialMode} />
    </AuthLayout>
  )
}
