export default function Summary({ summary }) {
  const rows = [
    ['Total materials', summary.total],
    ['Courses covered', summary.courses],
    ['Avg. helpful votes', summary.average.toFixed(1)],
    ['Most active course', summary.top],
  ];
  return (
    <section id="summary" aria-labelledby="sum-h">
      <h2 id="sum-h">Board summary</h2>
      <dl className="stats">
        {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  );
}
