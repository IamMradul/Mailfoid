const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface FetchOptions extends RequestInit {
  token?: string;
}

async function apiFetch<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { token, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(customHeaders as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    headers,
    ...rest,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Unknown error" }));
    throw new ApiError(res.status, error.detail || "Request failed");
  }

  return res.json();
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Auth ──────────────────────────────────────
export async function signup(email: string, password: string, tosAccepted: boolean) {
  return apiFetch<{
    access_token: string;
    user: { id: string; email: string; is_admin: boolean; created_at: string };
  }>("/api/v1/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, tos_accepted: tosAccepted }),
  });
}

export async function login(email: string, password: string) {
  return apiFetch<{
    access_token: string;
    user: { id: string; email: string; is_admin: boolean; created_at: string };
  }>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// ── Search ────────────────────────────────────
export async function createSearch(email: string, token: string) {
  return apiFetch<{ search_id: string; status: string; message?: string }>(
    "/api/v1/search",
    {
      method: "POST",
      body: JSON.stringify({ email }),
      token,
    }
  );
}

export async function getSearchStatus(searchId: string, token: string) {
  return apiFetch<{
    search_id: string;
    status: string;
    error_message?: string;
    created_at: string;
    completed_at?: string;
    profiles: ProfileSummary[];
  }>(`/api/v1/search/${searchId}`, { token });
}

export async function getSearchHistory(
  token: string,
  page: number = 1,
  pageSize: number = 20
) {
  return apiFetch<{
    searches: SearchHistoryItem[];
    total: number;
    page: number;
    page_size: number;
  }>(`/api/v1/search/history?page=${page}&page_size=${pageSize}`, { token });
}

// ── Profile ───────────────────────────────────
export async function getProfile(profileId: string, token: string) {
  return apiFetch<ProfileDetail>(`/api/v1/profile/${profileId}`, { token });
}

// ── Reports ───────────────────────────────────
export async function createReport(profileId: string, reason: string, token: string) {
  return apiFetch<{ id: string; status: string }>(
    "/api/v1/reports",
    {
      method: "POST",
      body: JSON.stringify({ profile_id: profileId, reason }),
      token,
    }
  );
}

export async function createSuppressionRequest(email: string, reason: string) {
  return apiFetch<{ message: string }>(
    "/api/v1/suppression-requests",
    {
      method: "POST",
      body: JSON.stringify({ email, reason }),
    }
  );
}

// ── Admin ─────────────────────────────────────
export async function getAdminStats(token: string) {
  return apiFetch<AdminStats>("/api/v1/admin/stats", { token });
}

export async function getAdminReports(token: string, page: number = 1, status?: string) {
  let url = `/api/v1/admin/reports?page=${page}`;
  if (status) url += `&status=${status}`;
  return apiFetch<{
    reports: AdminReport[];
    total: number;
    page: number;
    page_size: number;
  }>(url, { token });
}

export async function updateReportStatus(reportId: string, newStatus: string, token: string) {
  return apiFetch<{ id: string; status: string }>(
    `/api/v1/admin/reports/${reportId}?status=${newStatus}`,
    { method: "PATCH", token }
  );
}

// ── Types ─────────────────────────────────────
export interface ProfileSummary {
  id: string;
  name?: string;
  company?: string;
  job_title?: string;
  location?: string;
  confidence: number;
  identity_count: number;
  evidence_count: number;
}

export interface SearchHistoryItem {
  search_id: string;
  email_hash: string;
  status: string;
  created_at: string;
  completed_at?: string;
  profile_count: number;
}

export interface EvidenceItem {
  id: string;
  type: string;
  field: string;
  value: string;
  source_platform: string;
  source_url?: string;
  confidence: number;
  collected_at: string;
  is_latest: boolean;
}

export interface IdentityItem {
  id: string;
  platform: string;
  username?: string;
  profile_url?: string;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  confidence: number;
  raw_data?: Record<string, unknown>;
}

export interface Signal {
  type: string;
  strength: string;
  weight: number;
  description: string;
  source_a: string;
  source_b?: string;
}

export interface ProfileDetail {
  id: string;
  name?: string;
  company?: string;
  job_title?: string;
  location?: string;
  bio?: string;
  avatar_url?: string;
  confidence: number;
  confidence_signals?: { signals: Signal[] };
  created_at: string;
  updated_at: string;
  identities: IdentityItem[];
  evidence: EvidenceItem[];
}

export interface AdminStats {
  total_searches: number;
  status_counts: Record<string, number>;
  avg_search_time_seconds: number | null;
  total_users: number;
  evidence_by_platform: Record<string, number>;
  collector_health: Record<string, { status: string; total_evidence: number }>;
  pending_reports: number;
  cache: { cached_entries: number | string };
}

export interface AdminReport {
  id: string;
  profile_id: string;
  reporter_user_id: string;
  reason: string;
  status: string;
  created_at: string;
  resolved_at?: string;
}
