/** Small fetch wrapper for the backend API. All paths start after "/api". */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const file = body instanceof Blob; // a file goes as it is
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": file ? "application/octet-stream" : "application/json", "X-KDC": "1" },
      body: body === undefined ? undefined : file ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Cannot connect. Check your network.");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const message = typeof data?.detail === "string" ? data.detail : `Request failed (${res.status}). Check the fields.`;
    // The server ended or locked the session: tell the app.
    if (!path.startsWith("/auth/") && (res.status === 401 || res.status === 423)) {
      window.dispatchEvent(new Event("kdc-session"));
    }
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}
