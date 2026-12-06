const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

export async function getApi<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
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
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
