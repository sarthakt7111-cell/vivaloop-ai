const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TOKEN_KEY = "vivaloop_access_token";

export interface User {
  id: string;
  name: string;
  email: string;
  auth_provider: string;
  is_demo: boolean;
  preferences: {
    voice_enabled?: boolean;
    voice_rate?: number;
    voice_pitch?: number;
    voice_name?: string;
    theme?: string;
    email_notifications?: boolean;
    weekly_goal_minutes?: number;
  };
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface EvaluationDimensions {
  conceptual_understanding: number;
  technical_accuracy: number;
  depth_of_explanation: number;
  logical_reasoning: number;
  practical_application: number;
  clarity_of_communication: number;
}

export interface AnswerEvaluation {
  score: number;
  dimensions: EvaluationDimensions;
  correct_concepts: string[];
  missing_concepts: string[];
  incorrect_statements: string[];
  misconceptions: string[];
  explanation_quality: string;
  examiner_feedback: string;
  recommended_followup?: string | null;
  followup_type: string;
  confidence_level: number;
  needs_clarification: boolean;
}

export interface VivaQuestion {
  id: string;
  question: string;
  concept: string;
  difficulty: string;
  question_type: string;
  sequence_number: number;
  examiner_context?: string | null;
  answer_transcript?: string | null;
  evaluation?: AnswerEvaluation | null;
  score?: number | null;
}

export interface VivaSession {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  initial_difficulty: string;
  question_style: string;
  mode: "Voice" | "Text";
  adaptive_difficulty: boolean;
  total_questions: number;
  status: "in_progress" | "completed";
  duration: number;
  elapsed_seconds: number;
  overall_score?: number | null;
  report_json?: {
    overall_score: number;
    conceptual_accuracy: number;
    technical_depth: number;
    reasoning_ability: number;
    communication_score: number;
    strongest_concepts: string[];
    weakest_concepts: string[];
    misconceptions_detected: string[];
    suggested_topics_to_revise: string[];
    recommended_next_viva: {
      subject: string;
      topic: string;
      difficulty: string;
    };
    executive_summary: string;
  } | null;
  session_notes: string;
  ai_mode_used: string;
  created_at: string;
  completed_at?: string | null;
  questions: VivaQuestion[];
}

export interface ConceptNode {
  id: string;
  subject: string;
  concept: string;
  description: string;
  prerequisites: string[];
  common_mistakes: string[];
  score_history: { score: number; timestamp: string }[];
  mastery_score: number;
  confidence: number;
  attempts: number;
  status: "mastered" | "developing" | "weak" | "not_tested";
  last_tested_at?: string | null;
}

export interface DashboardSummary {
  total_sessions: number;
  completed_sessions: number;
  average_score: number | null;
  concepts_mastered: number;
  concepts_needing_improvement: number;
  recent_sessions: {
    id: string;
    subject: string;
    topic: string;
    difficulty: string;
    mode: string;
    status: string;
    overall_score: number | null;
    duration: number;
    created_at: string;
  }[];
  weekly_activity: { day: string; sessions: number; minutes: number }[];
  subject_performance: { subject: string; average_score: number; sessions: number }[];
  recommended_next_viva: {
    subject: string;
    topic: string;
    difficulty: string;
    reason?: string;
  };
  ai_provider_mode: string;
  is_demo_user: boolean;
}

export interface StudyMaterial {
  id: string;
  title: string;
  source_type: string;
  extracted_preview: string;
  chunk_count: number;
  concepts: string[];
  created_at: string;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || err.message || message;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  // Auth
  signup: (data: { name: string; email: string; password: string }) =>
    request<AuthResponse>("/api/auth/signup", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
  googleAuth: (data: { email: string; name?: string; id_token?: string }) =>
    request<AuthResponse>("/api/auth/google", { method: "POST", body: JSON.stringify(data) }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  startDemoSession: () => request<AuthResponse>("/api/auth/demo-session", { method: "POST" }),
  getMe: () => request<User>("/api/auth/me"),
  updateMe: (data: { name?: string; preferences?: Record<string, unknown> }) =>
    request<User>("/api/auth/me", { method: "PATCH", body: JSON.stringify(data) }),

  // Materials
  uploadMaterial: (file: File, title?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (title) form.append("title", title);
    return request<StudyMaterial>("/api/materials/upload", { method: "POST", body: form });
  },
  listMaterials: () => request<StudyMaterial[]>("/api/materials"),

  // Viva Sessions
  createSession: (data: {
    subject: string;
    topic: string;
    difficulty: string;
    duration: number;
    question_style: string;
    mode: string;
    total_questions: number;
    adaptive_difficulty: boolean;
    material_id?: string;
    notes_text?: string;
  }) => request<VivaSession>("/api/viva/sessions", { method: "POST", body: JSON.stringify(data) }),
  listSessions: () => request<VivaSession[]>("/api/viva/sessions"),
  getSession: (id: string) => request<VivaSession>(`/api/viva/sessions/${id}`),
  updateNotes: (id: string, session_notes: string, elapsed_seconds?: number) =>
    request<{ status: string }>(`/api/viva/sessions/${id}/notes`, {
      method: "PATCH",
      body: JSON.stringify({ session_notes, elapsed_seconds }),
    }),
  submitAnswer: (id: string, data: { question_id: string; transcript: string; elapsed_seconds?: number }) =>
    request<{
      evaluation: AnswerEvaluation;
      examiner_reply: string;
      next_question: VivaQuestion | null;
      session_completed: boolean;
      updated_difficulty: string;
      current_average_score: number;
    }>(`/api/viva/sessions/${id}/answer`, { method: "POST", body: JSON.stringify(data) }),
  completeSession: (id: string) =>
    request<VivaSession>(`/api/viva/sessions/${id}/complete`, { method: "POST" }),

  // Dashboard & Knowledge Map
  getDashboardSummary: () => request<DashboardSummary>("/api/dashboard/summary"),
  getKnowledgeMap: () => request<ConceptNode[]>("/api/knowledge-map"),
};

