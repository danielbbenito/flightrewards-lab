// Log in or create an account: one form, two buttons. Network logic lives in authApi.ts.
import { useState, type FormEvent } from 'react';
import { login, register, type AuthOutcome, type User } from './authApi.ts';
import { Field } from './Field.tsx';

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

  return (
    <form className="form-grid login-form" onSubmit={submit} noValidate>
      <p className="hint muted">Log in or create an account to save flight alerts. Practice app: use a made-up email.</p>
      <Field label="Email" error={fieldErrors.email}>
        <input type="email" autoComplete="username" placeholder="name@example.test"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password" error={fieldErrors.password}>
        <input type="password" autoComplete="current-password" placeholder="At least 8 characters"
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <div className="form-actions">
        {fieldErrors.body && <span className="field-error">{fieldErrors.body}</span>}
        <button type="submit" value="login" className="primary" disabled={busy}>Log in</button>
        <button type="submit" value="register" disabled={busy}>Create account</button>
      </div>
      {outcome?.kind === 'failed' && <div className="banner error hint" role="alert">{outcome.message}</div>}
    </form>
  );
}
