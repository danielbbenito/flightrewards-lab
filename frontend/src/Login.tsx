// Log in or create an account: one form, two buttons. Network logic lives in authApi.ts.
import { useState, type FormEvent } from 'react';
import { login, register, type AuthOutcome, type User } from './authApi.ts';

// Props (React) = values the parent passes in, like public fields set on a prefab instance.
// onLoggedIn: a function App gives us, called once the API says "you're in".
export function Login({ onLoggedIn }: { onLoggedIn: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<AuthOutcome | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Which button was clicked? The submit event remembers it (DOM: SubmitEvent.submitter).
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const action = button?.value === 'register' ? register : login;
    setBusy(true);
    const result = await action(email, password);
    setBusy(false);
    setOutcome(result);
    if (result.kind === 'ok') onLoggedIn(result.user);
  }

  const fieldErrors = outcome?.kind === 'invalid' ? outcome.errors : {};
  const errorFor = (name: string) =>
    fieldErrors[name] && <span style={{ color: 'crimson' }}> {name} {fieldErrors[name]}</span>;

  return (
    <form onSubmit={submit} noValidate style={{ display: 'grid', gap: '0.5rem', maxWidth: 420 }}>
      <p>Log in to create and manage flight alerts. (Practice app: use a made-up email.)</p>
      <label>Email <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />{errorFor('email')}</label>
      <label>Password <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />{errorFor('password')}</label>
      {errorFor('body')}
      <div>
        <button type="submit" value="login" disabled={busy}>Log in</button>{' '}
        <button type="submit" value="register" disabled={busy}>Create account</button>
      </div>
      {outcome?.kind === 'failed' && <p style={{ color: 'crimson' }}>❌ {outcome.message}</p>}
    </form>
  );
}
