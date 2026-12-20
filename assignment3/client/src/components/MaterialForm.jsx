import { useState } from 'react';
import { api } from '../api.js';
import Field from './Field.jsx';
import { TYPES } from './Filters.jsx';

/** Creates a material, or edits one when `editing` is given. The parent resets it with a key. */
export default function MaterialForm({ editing, onDone, onCancel }) {
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [desc, setDesc] = useState(editing?.desc ?? '');
  const fields = error?.fields ?? {};

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError(null);
    setMessage('');
    try {
      await api(editing ? `/materials/${editing.id}` : '/materials', { method: editing ? 'PUT' : 'POST', body });
      form.reset();
      setDesc('');
      setMessage(editing ? 'Changes saved.' : 'Material shared! It now appears on the board.');
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="grid">
        <Field label="Title *" name="title" required minLength="5" maxLength="80" defaultValue={editing?.title} error={fields.title} />
        <Field label="Course code *" name="course" required pattern="[A-Za-z]{2,4}[ \-]?[0-9]{3}" placeholder="e.g. CS344"
               title="2 to 4 letters followed by 3 digits" defaultValue={editing?.course} error={fields.course} />
        <Field label="Type *" name="type" as="select" required defaultValue={editing?.type ?? ''} error={fields.type}>
          <option value="">Choose…</option>
          {TYPES.map(t => <option key={t}>{t}</option>)}
        </Field>
        <Field label="Week (1–16)" name="week" type="number" min="1" max="16" defaultValue={editing?.week ?? ''} error={fields.week} />
        <Field label="Link to material *" name="url" type="url" required placeholder="https://…" defaultValue={editing?.url} error={fields.url} />
      </div>
      <Field label="Short description" name="desc" as="textarea" rows="3" maxLength="200" value={desc}
             onChange={e => setDesc(e.target.value)} error={fields.desc} />
      <small>{desc.length} / 200</small>
      <p role="alert" className={error ? 'error' : 'ok'}>{error?.message ?? message}</p>
      <div className="row">
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Share material'}</button>
        {editing && <button type="button" className="secondary" onClick={onCancel}>Cancel editing</button>}
      </div>
    </form>
  );
}
