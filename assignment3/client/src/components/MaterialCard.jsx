export default function MaterialCard({ material: m, signedIn, onToggle, onEdit, onDelete }) {
  return (
    <li className="card">
      <h3>{m.title}</h3>
      <div className="meta">
        <span className="badge">{m.course}</span>
        <span className="badge type">{m.type}</span>
        {m.week && <span className="badge">Week {m.week}</span>}
      </div>
      {m.desc && <p>{m.desc}</p>}
      <p>Shared by {m.author} on {m.created}</p>
      <div className="actions">
        <a className="open" href={/^https?:\/\//i.test(m.url) ? m.url : '#'} target="_blank" rel="noopener noreferrer">Open material</a>
        <button type="button" className="helpful" aria-pressed={m.marked} disabled={!signedIn}
                title={signedIn ? undefined : 'Sign in to vote'} onClick={() => onToggle(m, 'helpful', m.marked)}>
          Helpful ({m.helpful})
        </button>
        {signedIn && (
          <button type="button" className="secondary save" aria-pressed={m.saved} aria-label={`Save ${m.title}`}
                  onClick={() => onToggle(m, 'bookmark', m.saved)}>
            {m.saved ? '★ Saved' : '☆ Save'}
          </button>
        )}
        {m.canEdit && <>
          <button type="button" className="secondary" aria-label={`Edit ${m.title}`} onClick={() => onEdit(m)}>Edit</button>
          <button type="button" className="danger" aria-label={`Delete ${m.title}`} onClick={() => onDelete(m)}>Delete</button>
        </>}
      </div>
    </li>
  );
}
