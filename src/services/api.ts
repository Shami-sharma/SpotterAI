const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function endpointUrl(path: string): string {
  const base = SUPABASE_URL?.replace(/\/$/, '');
  if (!base || !SUPABASE_ANON_KEY) {
    throw new Error('Backend is not configured. Supabase URL and anon key are required.');
  }
  const slug = path.replace(/^\/+|\/+$/g, '').replace(/\//g, '-');
  return `${base}/functions/v1/${slug}`;
}

export async function getApi<T>(path: string): Promise<T> {
  const response = await fetch(endpointUrl(path), {
    headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  const data = await response.json().catch(() => null) as T | { detail?: string; error?: string | { message?: string } } | null;
  if (!response.ok) {
    const errorData = data as { detail?: string; error?: string | { message?: string } } | null;
    const message = typeof errorData?.error === 'string'
      ? errorData.error
      : errorData?.error?.message || errorData?.detail || `API request failed: ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function postApi<TResponse, TBody>(path: string, body: TBody): Promise<TResponse> {
  const response = await fetch(endpointUrl(path), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null) as TResponse | { detail?: string; error?: string | { message?: string } } | null;
  if (!response.ok) {
    const errorData = data as { detail?: string; error?: string | { message?: string } } | null;
    const message = typeof errorData?.error === 'string'
      ? errorData.error
      : errorData?.error?.message || errorData?.detail || `API request failed: ${response.status}`;
    throw new Error(message);
  }
  return data as TResponse;
}
