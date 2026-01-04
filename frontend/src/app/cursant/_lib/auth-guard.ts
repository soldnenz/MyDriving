import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export type AuthGuardProps = {
  redirectTo?: string;
};

export async function authGuard({ redirectTo = '/login' }: AuthGuardProps = {}) {
  const cookieStore = cookies();
  const authToken = cookieStore.get('auth_token');

  // No token, redirect to login
  if (!authToken?.value) {
    redirect(redirectTo);
  }

  // Here you could also validate the token on the server side
  // For example, make a request to /api/auth/validate
  
  return true;
}

export function withAuth<P>(
  Component: React.ComponentType<P>
): React.FC<P> {
  // This would be implemented differently in Next.js App Router
  // Using middleware or layout.tsx
  return Component;
}
