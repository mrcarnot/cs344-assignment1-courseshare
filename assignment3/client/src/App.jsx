import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import AuthPanel from './components/AuthPanel.jsx';
import Filters, { EMPTY_FILTERS } from './components/Filters.jsx';
import MaterialCard from './components/MaterialCard.jsx';
import MaterialForm from './components/MaterialForm.jsx';
import Summary from './components/Summary.jsx';

const SORT_KEY = 'courseshare.sort';   // the only thing kept in browser storage

export default function App() {
  const [user, setUser] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState(() => localStorage.getItem(SORT_KEY) || 'newest');
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');   // loading | ready | error
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(null);
  const request = useRef(null);

  const load = useCallback(async () => {
    request.current?.abort();   // ignore answers to older requests
    const controller = request.current = new AbortController();
    setStatus('loading');
    try {
      const query = new URLSearchParams({ ...filters, sort });
      setData(await api(`/materials?${query}`, { signal: controller.signal }));
      setStatus('ready');
    } catch (err) {
      if (err.name === 'AbortError') return;
      setNotice(err.message);
      setStatus('error');
    }
  }, [filters, sort]);

  useEffect(() => {
    api('/auth/me').then(r => setUser(r.user)).catch(err => setNotice(err.message));
  }, []);

  // Reload when the filters or the signed-in user change. Typing is delayed slightly.
  useEffect(() => {
    const timer = setTimeout(load, filters.q ? 250 : 0);
    return () => clearTimeout(timer);
  }, [load, user, filters.q]);

  function changeUser(next) {
    setUser(next);
    setEditing(null);
    setNotice(null);
    setFilters(f => ({ ...f, saved: '' }));
  }

  function changeSort(value) {
    localStorage.setItem(SORT_KEY, value);
    setSort(value);
  }

  async function toggle(material, kind, on) {
    try {
      const result = await api(`/materials/${material.id}/${kind}`, { method: on ? 'DELETE' : 'PUT' });
      setNotice(null);
      if (kind === 'bookmark' && filters.saved) return load();
      // Update one card in place, so keyboard focus is not lost.
      setData(d => ({
        ...d,
        summary: result.summary ?? d.summary,
        materials: d.materials.map(m => (m.id === material.id ? result.material : m)),
      }));
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function remove(material) {
    if (!window.confirm(`Delete "${material.title}"?`)) return;
    try {
      await api(`/materials/${material.id}`, { method: 'DELETE' });
      if (editing?.id === material.id) setEditing(null);
      setNotice(null);
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }

  function edit(material) {
    setEditing(material);
    requestAnimationFrame(() => document.getElementById('title')?.focus());
  }

  const materials = data?.materials ?? [];

  return (
    <>
      <a className="skip" href="#browse">Skip to materials</a>
      <header className="site-header">
        <h1>CourseShare</h1>
        <p className="tagline">A board where students share and find course materials.</p>
        <nav aria-label="Main">
          <a href="#account">Account</a>
          <a href="#browse">Browse</a>
          <a href="#share">Share</a>
          <a href="#summary">Summary</a>
        </nav>
      </header>

      <main>
        <AuthPanel user={user} onChange={changeUser} />

        <section id="browse" aria-labelledby="browse-h">
          <h2 id="browse-h">Browse materials</h2>
          <Filters filters={filters} sort={sort} courses={data?.courses ?? []} signedIn={!!user}
                   onChange={setFilters} onSort={changeSort} onReset={() => setFilters(EMPTY_FILTERS)} />
          {notice && <p role="alert" className="error">{notice}</p>}
          {status === 'loading' && <p role="status">Loading materials…</p>}
          {status === 'error' && (
            <button type="button" className="secondary" onClick={() => { setNotice(null); load(); }}>Try again</button>
          )}
          {status !== 'error' && data && <>
            <p role="status" id="result-count">Showing {materials.length} of {data.summary.total} materials</p>
            <ul className="cards">
              {materials.map(m => (
                <MaterialCard key={m.id} material={m} signedIn={!!user} onToggle={toggle} onEdit={edit} onDelete={remove} />
              ))}
            </ul>
            {status === 'ready' && materials.length === 0 && (
              <p className="empty">
                {filters.saved ? 'You have not saved any matching materials yet.' : 'No materials match your filters. Try clearing them.'}
              </p>
            )}
          </>}
        </section>

        <section id="share" aria-labelledby="share-h">
          <h2 id="share-h">{editing ? 'Edit material' : 'Share a material'}</h2>
          {user
            ? <MaterialForm key={editing?.id ?? 'new'} editing={editing} onCancel={() => setEditing(null)}
                            onDone={() => { setEditing(null); load(); }} />
            : <p>Please <a href="#account">sign in</a> to share a material.</p>}
        </section>

        {data && <Summary summary={data.summary} />}
      </main>

      <footer>
        <p>CS344 Web Engineering – Assignment 3 · Idea #37 · MongoDB, Express, React and Node.</p>
      </footer>
    </>
  );
}
