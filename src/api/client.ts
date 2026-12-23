const TOKEN_KEY = 'instazamin_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

export async function api<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
  if (!res.ok) throw new Error(data.error || "Ulanishda xatolik. Internetni tekshirib, qayta urinib ko'ring.");
  if (!isJson) throw new Error("Server javobi noto'g'ri: API topilmadi (HTML qaytdi).");
  return data as T;
}
