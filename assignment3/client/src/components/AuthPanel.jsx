import { useState } from 'react';
import { api } from '../api.js';
import Field from './Field.jsx';

export default function AuthPanel({ user, onChange }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      onChange((await api(`/auth/${mode}`, { method: 'POST', body })).user);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
      onChange(null);
    } catch (err) {
      setError(err);
    }
  }

  if (user) {
    return (
      <section id="account" aria-label="Account">
        <div className="signed-in">
          <p>Signed in as <strong>{user.name}</strong> ({user.role})</p>
          <button type="button" className="secondary" onClick={logout}>Sign out</button>
        </div>
        {error && <p role="alert" className="error">{error.message}</p>}
      </section>
    );
  }

  return (
    <section id="account" aria-labelledby="account-h">
      <h2 id="account-h">{registering ? 'Create an account' : 'Sign in'}</h2>
      <p><small>Anyone can browse. Sign in to share, vote and save materials.</small></p>
      <form onSubmit={submit} key={mode}>
        <div className="grid">
          {registering && <Field label="Your name" name="name" required minLength="2" maxLength="40" autoComplete="name" error={error?.fields?.name} />}
          <Field label="Email" name="email" type="email" required autoComplete="email" error={error?.fields?.email} />
          <Field label="Password" name="password" type="password" required minLength={registering ? 8 : undefined}
                 autoComplete={registering ? 'new-password' : 'current-password'} error={error?.fields?.password} />
        </div>
        {error && <p role="alert" className="error">{error.message}</p>}
        <div className="row">
          <button type="submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Register' : 'Sign in'}</button>
          <button type="button" className="secondary" onClick={() => { setMode(registering ? 'login' : 'register'); setError(null); }}>
            {registering ? 'I already have an account' : 'Create an account'}
          </button>
        </div>
      </form>
    </section>
  );
}
