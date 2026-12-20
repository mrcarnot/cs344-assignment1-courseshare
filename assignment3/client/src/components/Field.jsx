/** A labelled form control with its error message. */
export default function Field({ label, name, id = name, error, as: Tag = 'input', children, ...props }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} name={name} aria-invalid={error ? true : undefined}
           aria-describedby={error ? `${id}-error` : undefined} {...props}>
        {children}
      </Tag>
      {error && <small className="error" id={`${id}-error`}>{error}</small>}
    </div>
  );
}
