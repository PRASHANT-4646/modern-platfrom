'use server';

import { signIn, signOut } from 'next-auth/react';
import { redirect } from 'next/navigation';

export async function authenticate(
  prevState: string | undefined,
  formData: FormData,
) {
  const result = await signIn('credentials', {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    redirect: false,
  });

  if (result?.error) {
    if (result.error === 'CredentialsSignin') {
      return 'Invalid credentials.';
    }
    return 'Something went wrong.';
  }

  redirect('/dashboard');
}

export async function oauthSignIn(provider: string) {
  await signIn(provider, { redirect: false });
}

export async function signOutUser() {
  await signOut({ callbackUrl: '/' });
}

export async function updateUserPreferences(_preferences: Record<string, unknown>) {
  // Simulate successful update
  return { success: true };
}

export async function changePassword(currentPassword: string, newPassword: string) {
  // Simulate successful password change
  return { success: true };
}
