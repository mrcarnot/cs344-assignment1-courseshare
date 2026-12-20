import Field from './Field.jsx';

export const TYPES = ['Notes', 'Slides', 'Past paper', 'Link'];
export const EMPTY_FILTERS = { q: '', course: '', type: '', saved: '' };

export default function Filters({ filters, sort, courses, signedIn, onChange, onSort, onReset }) {
  const set = event => onChange({ ...filters, [event.target.name]: event.target.value });
  return (
    <form className="filters" role="search" aria-label="Filter materials" onSubmit={e => e.preventDefault()}>
      <Field label="Search title or description" name="q" id="f-q" type="search" placeholder="e.g. recursion" value={filters.q} onChange={set} />
      <Field label="Course" name="course" id="f-course" as="select" value={filters.course} onChange={set}>
        <option value="">All courses</option>
        {courses.map(c => <option key={c}>{c}</option>)}
      </Field>
      <Field label="Type" name="type" id="f-type" as="select" value={filters.type} onChange={set}>
        <option value="">All types</option>
        {TYPES.map(t => <option key={t}>{t}</option>)}
      </Field>
      <Field label="Sort by" name="sort" id="f-sort" as="select" value={sort} onChange={e => onSort(e.target.value)}>
        <option value="newest">Newest first</option>
        <option value="helpful">Most helpful</option>
        <option value="title">Title A–Z</option>
      </Field>
      {signedIn && (
        <Field label="Show" name="saved" id="f-saved" as="select" value={filters.saved} onChange={set}>
          <option value="">All materials</option>
          <option value="1">My saved materials</option>
        </Field>
      )}
      <button type="button" className="secondary" onClick={onReset}>Clear filters</button>
    </form>
  );
}
