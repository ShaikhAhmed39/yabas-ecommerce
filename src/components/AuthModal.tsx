import { useEffect, useId, useRef, useState } from 'react';
import { JewelLoader } from '@/components/JewelLoader';
import { X, Mail, Lock, Eye, EyeOff, CheckCircle2, ShieldCheck } from 'lucide-react';
import { TurnstileBox } from '@/components/TurnstileBox';
import { useAuth } from '@/context/AuthContext';
import { POLICY_LINKS } from '@/lib/policies';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
}

type Mode = 'signin' | 'signup' | 'forgot' | 'recovery';

const MIN_PASSWORD = 8;

function friendlyError(raw: string): string {
  const msg = raw.toLowerCase();
  if (msg.includes('invalid login') || msg.includes('credentials')) return 'Incorrect email or password. Please try again.';
  if (msg.includes('already registered') || msg.includes('already exists')) return 'An account with this email already exists. Please sign in instead.';
  if (msg.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox for the confirmation link.';
  if (msg.includes('rate limit') || msg.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
  if (msg.includes('weak') || msg.includes('password should')) return `Choose a stronger password (at least ${MIN_PASSWORD} characters).`;
  if (msg.includes('same password') || msg.includes('different from the old')) return 'Choose a password different from your old one.';
  if (msg.includes('fetch') || msg.includes('network')) return 'Could not reach the server. Check your connection and try again.';
  return raw || 'Something went wrong. Please try again.';
}

export function AuthModal({ open, onClose, title }: AuthModalProps) {
  const { signIn, signUp, sendPasswordReset, updatePassword, recovering, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [captchaDown, setCaptchaDown] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const firstField = useRef<HTMLInputElement>(null);
  const uid = useId();

  // The reset-password e-mail link brings the customer back here with a temporary session.
  const visible = open || recovering;
  const activeMode: Mode = recovering ? 'recovery' : mode;

  useEffect(() => {
    if (open) {
      setMode('signin');
      setError(null);
      setInfo(null);
      setLoading(false);
      setPassword('');
      setShowPassword(false);
      setAgree(false);
      setCaptchaDown(false);
      setResetKey((k) => k + 1);
    }
  }, [open]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => firstField.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !recovering) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible, activeMode, recovering, onClose]);

  if (!visible) return null;

  const switchMode = (next: Mode) => {
    setError(null);
    setInfo(null);
    setMode(next);
    setResetKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (activeMode !== 'forgot' && password.length < (activeMode === 'signin' ? 1 : MIN_PASSWORD)) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }

    if (activeMode === 'signup' && !agree) {
      setError('Please accept the Terms & Conditions and Privacy Policy to create an account.');
      return;
    }

    const needsCheck = activeMode !== 'recovery';
    if (needsCheck && !token && !captchaDown) {
      setError('Please wait for the security check to finish (or tick the box) and try again.');
      return;
    }
    const ct = token ?? undefined;

    setLoading(true);
    try {
      if (activeMode === 'signin') {
        const r = await signIn(email, password, ct);
        if (r.error) setError(friendlyError(r.error));
        else onClose();
      } else if (activeMode === 'signup') {
        const r = await signUp(email, password, ct);
        if (r.error) setError(friendlyError(r.error));
        else if (r.needsConfirmation) {
          setInfo(`We sent a confirmation link to ${email.trim()}. Open it to activate your account, then sign in.`);
          setMode('signin');
          setPassword('');
        } else onClose();
      } else if (activeMode === 'forgot') {
        const r = await sendPasswordReset(email, ct);
        // Same message whether or not the account exists: never reveal who is registered.
        if (r.error && /rate limit|too many/i.test(r.error)) setError(friendlyError(r.error));
        else setInfo('If an account exists for that email, a password-reset link is on its way.');
      } else {
        const r = await updatePassword(password);
        if (r.error) setError(friendlyError(r.error));
        else {
          setPassword('');
          onClose();
        }
      }
    } finally {
      setLoading(false);
      setToken(null);
      setResetKey((k) => k + 1);
    }
  };

  const heading =
    activeMode === 'signin' ? title || 'Sign in'
    : activeMode === 'signup' ? 'Create your account'
    : activeMode === 'forgot' ? 'Reset your password'
    : 'Choose a new password';

  const subheading =
    activeMode === 'signin' ? 'Sign in to track orders, returns and check out faster.'
    : activeMode === 'signup' ? 'Save your orders and track every parcel in one place.'
    : activeMode === 'forgot' ? "Enter your email and we'll send you a reset link."
    : 'Pick a new password for your account.';

  const inputClass =
    'w-full h-11 sm:h-12 rounded-md border border-ink/25 bg-white pl-11 pr-4 text-base text-ink placeholder:text-ink/45 focus:border-onyx-300 focus:outline-none focus:ring-2 focus:ring-gold-300/50 transition-colors';
  const labelClass = 'mb-1.5 block text-[13px] font-medium text-ink';
  const showTabs = !recovering && activeMode !== 'forgot';

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center animate-fade-in sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <div className="absolute inset-0 bg-onyx-500/60 backdrop-blur-sm" onClick={recovering ? undefined : onClose} />

      <div className="relative max-h-[92dvh] w-full max-w-[420px] overflow-y-auto rounded-t-2xl bg-white shadow-medium animate-scale-in [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:rounded-2xl">
        {!recovering && (
          <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-ink/70 [@media(hover:hover)]:hover:bg-black/5 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8 sm:pb-8 sm:pt-6">
          <div className="mb-2 text-center sm:mb-4">
            <img src="/yabas_logo.png" alt="" width={48} height={48} className="mx-auto mb-2 hidden h-12 w-12 rounded-full sm:block object-cover ring-1 ring-cream-400" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            <p className="font-display text-lg tracking-[0.16em] text-ink">YABA&apos;S</p>
          </div>

          {showTabs && (
            <div role="tablist" aria-label="Sign in or create account" className="mb-3 grid grid-cols-2 border-b border-ink/15 sm:mb-6">
              {(['signin', 'signup'] as const).map((m) => (
                <button key={m} role="tab" type="button" aria-selected={activeMode === m} onClick={() => switchMode(m)}
                  className={`-mb-px min-h-11 border-b-2 text-sm font-semibold tracking-wide transition-colors ${activeMode === m ? 'border-onyx-300 text-ink' : 'border-transparent text-ink/55 hover:text-ink'}`}>
                  {m === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>
          )}

          <h2 id={`${uid}-title`} className="mb-3 font-display text-xl text-ink sm:mb-0 sm:text-2xl">{heading}</h2>
          <p className="mb-4 mt-1 hidden text-sm text-ink/70 sm:block">{subheading}</p>

          {error && (
            <div role="alert" className="mb-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
          )}
          {info && (
            <div role="status" className="mb-4 flex gap-2 rounded-md border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{info}</span>
            </div>
          )}

          {(activeMode === 'signin' || activeMode === 'signup') && (
            <>
              <button type="button" disabled={loading}
                onClick={async () => { setError(null); const r = await signInWithGoogle(); if (r.error) setError('Google sign-in is not available right now. Please use your email instead.'); }}
                className="flex min-h-11 w-full items-center justify-center gap-3 rounded-md border sm:min-h-12 border-ink/25 bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-100 disabled:opacity-60">
                <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
                Continue with Google
              </button>
              <div className="my-3 flex items-center gap-3 sm:my-4 text-xs uppercase tracking-[0.2em] text-ink/55" aria-hidden><span className="h-px flex-1 bg-ink/15" />or use email<span className="h-px flex-1 bg-ink/15" /></div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5" noValidate={false}>
            {activeMode !== 'recovery' && (
              <div>
                <label htmlFor={`${uid}-email`} className={labelClass}>Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink/55" aria-hidden />
                  <input id={`${uid}-email`} ref={firstField} type="email" required autoComplete="email" inputMode="email"
                    value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
                </div>
              </div>
            )}

            {activeMode !== 'forgot' && (
              <div>
                <div className="mb-1.5">
                  <label htmlFor={`${uid}-password`} className="block text-[13px] font-medium text-ink">
                    {activeMode === 'recovery' ? 'New password' : 'Password'}
                  </label>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink/55" aria-hidden />
                  <input id={`${uid}-password`} ref={activeMode === 'recovery' ? firstField : undefined}
                    type={showPassword ? 'text' : 'password'} required minLength={activeMode === 'signin' ? undefined : MIN_PASSWORD}
                    autoComplete={activeMode === 'signin' ? 'current-password' : 'new-password'}
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder={activeMode === 'signin' ? 'Your password' : `At least ${MIN_PASSWORD} characters`} className={`${inputClass} pr-12`} />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-ink/65 hover:text-ink">
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
                {activeMode !== 'signin' && <p className="mt-1.5 text-xs text-ink/65">Use at least {MIN_PASSWORD} characters.</p>}
                {activeMode === 'signin' && (
                  <div className="mt-1 flex justify-end">
                    <button type="button" onClick={() => switchMode('forgot')} className="min-h-9 text-[13px] font-medium text-ink underline underline-offset-2 hover:text-gold-600">
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeMode === 'signup' && (
              <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-5 text-ink">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[#16130F]" />
                <span>I agree to the <a href={POLICY_LINKS.terms.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Terms &amp; Conditions</a> and the <a href={POLICY_LINKS.privacy.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Privacy Policy</a>.</span>
              </label>
            )}

            {activeMode !== 'recovery' && !captchaDown && (
              <TurnstileBox resetKey={resetKey} onToken={setToken} onUnavailable={() => setCaptchaDown(true)} />
            )}

            <button type="submit" disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-onyx-300 sm:min-h-12 px-4 text-sm font-semibold tracking-[0.1em] text-gold-100 transition-colors hover:bg-onyx-200 disabled:cursor-not-allowed disabled:opacity-70">
              {loading ? <JewelLoader size={22} label="Please wait" /> : (
                activeMode === 'signin' ? 'SIGN IN'
                : activeMode === 'signup' ? 'CREATE ACCOUNT'
                : activeMode === 'forgot' ? 'SEND RESET LINK'
                : 'SAVE NEW PASSWORD'
              )}
            </button>
          </form>

          {activeMode === 'forgot' && !recovering && (
            <div className="mt-5 text-center">
              <button onClick={() => switchMode('signin')} className="min-h-10 text-sm font-medium text-ink underline underline-offset-2 hover:text-gold-600">Back to sign in</button>
            </div>
          )}

          <p className="mt-4 hidden items-center justify-center gap-2 text-xs text-ink/65 sm:flex">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Secure sign-in. Your details stay private.
          </p>
        </div>
      </div>
    </div>
  );
}
