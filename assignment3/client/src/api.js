export async function api(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch('/api' + path, {
    method,
    signal,
    headers: { 'X-Requested-With': 'CourseShare', ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const err = new Error(data?.error || 'The server did not respond correctly.');
    Object.assign(err, { status: res.status, fields: data?.fields });
    throw err;
  }
  return data;
}
