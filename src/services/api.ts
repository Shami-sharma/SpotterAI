const DJANGO_BASE_URL = (import.meta.env.VITE_DJANGO_API_URL as string | undefined)?.replace(/\/$/, '');
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')
  || 'https://enejdjcogrgrnrkcxfxq.supabase.co';

function endpointUrl(path: string): string {
  if (DJANGO_BASE_URL) return `${DJANGO_BASE_URL}${path}`;
  const slug = path.replace(/^\/+|\/+$/g, '').replace(/\//g, '-');
  return `${SUPABASE_URL}/functions/v1/${slug}`;
}

function errorFrom(data: unknown, status: number): Error {
  const errorData = data as { detail?: string; error?: string | { message?: string } } | null;
  const message = typeof errorData?.error === 'string'
    ? errorData.error
    : errorData?.error?.message || errorData?.detail || `API request failed: ${status}`;
  return new Error(message);
}

export async function getApi<T>(path: string): Promise<T> {
  const response = await fetch(endpointUrl(path));
  const data = await response.json().catch(() => null);
  if (!response.ok) throw errorFrom(data, response.status);
  return data as T;
}

export async function postApi<TResponse, TBody>(path: string, body: TBody): Promise<TResponse> {
  const response = await fetch(endpointUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw errorFrom(data, response.status);
  return data as TResponse;
}
