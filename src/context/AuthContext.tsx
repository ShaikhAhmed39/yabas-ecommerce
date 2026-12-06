import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { captchaFriendly, getTurnstileToken } from '@/lib/turnstile';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthResult {
  error: string | null;
}
interface SignUpResult extends AuthResult {
  /** true when Supabase created the account but wants the e-mail confirmed before the first sign-in */
  needsConfirmation?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** true until we know BOTH who the user is AND whether they are an admin (prevents a "not allowed" flash) */
  loading: boolean;
  isAdmin: boolean;
  /** true for a guest checkout session (anonymous Supabase user, no e-mail/password yet) */
  isGuest: boolean;
  /** Returns a usable user id: the signed-in user, or a fresh guest session. error is set when guest checkout is switched off. */
  ensureSession: () => Promise<{ userId: string | null; error: string | null }>;
  /** true after the user opened a password-reset e-mail link */
  recovering: boolean;
  signIn: (email: string, password: string, captchaToken?: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, captchaToken?: string) => Promise<SignUpResult>;
  sendPasswordReset: (email: string, captchaToken?: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  /** Opens Google's own sign-in page, then returns the visitor to the page they were on. */
  signInWithGoogle: () => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [adminLoading, setAdminLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setSessionLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      setSession(newSession);
      setUser(newSession?.user ?? null);
      setSessionLoading(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // The shop owner flag comes from the admin_users table. The server re-checks it on every admin call.
  const userId = user?.id ?? null;
  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setIsAdmin(false);
      setAdminLoading(false);
      return;
    }
    setAdminLoading(true);
    supabase
      .from('admin_users')
      .select('id')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setIsAdmin(!!data);
      })
      .then(
        () => { if (!cancelled) setAdminLoading(false); },
        () => { if (!cancelled) { setIsAdmin(false); setAdminLoading(false); } },
      );
    return () => { cancelled = true; };
  }, [userId]);

  const signIn = async (email: string, password: string, token?: string): Promise<AuthResult> => {
    const captchaToken = token ?? await getTurnstileToken();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password, options: { captchaToken } });
    return { error: captchaFriendly(error?.message) };
  };

  const ensureSession = async () => {
    const existing = (await supabase.auth.getSession()).data.session;
    if (existing?.user) return { userId: existing.user.id, error: null };
    const { data, error } = await supabase.auth.signInAnonymously({ options: { captchaToken: await getTurnstileToken() } });
    if (error || !data.user) {
      return { userId: null, error: 'Guest checkout is not available right now. Please sign in or create an account to continue.' };
    }
    return { userId: data.user.id, error: null };
  };

  const signUp = async (email: string, password: string, token?: string): Promise<SignUpResult> => {
    // A guest who creates an account keeps their orders: the same user id gets an e-mail and password.
    if (user?.is_anonymous) {
      const { data, error } = await supabase.auth.updateUser({ email: email.trim().toLowerCase(), password });
      if (error) return { error: error.message };
      return { error: null, needsConfirmation: Boolean(data.user?.new_email) };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { emailRedirectTo: window.location.origin, captchaToken: token ?? await getTurnstileToken() },
    });
    if (error) return { error: captchaFriendly(error.message) };
    // Supabase hides "already registered" by returning a user with no identities.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'User already registered' };
    }
    return { error: null, needsConfirmation: !data.session };
  };

  const sendPasswordReset = async (email: string, token?: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin,
      captchaToken: token ?? await getTurnstileToken(),
    });
    return { error: captchaFriendly(error?.message) };
  };

  const updatePassword = async (password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) setRecovering(false);
    return { error: error?.message ?? null };
  };

  const signInWithGoogle = async (): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        session, user, isAdmin, recovering, ensureSession,
        isGuest: Boolean(user?.is_anonymous),
        loading: sessionLoading || adminLoading,
        signIn, signUp, sendPasswordReset, updatePassword, signOut, signInWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
