import axios, { isAxiosError } from "axios";
import type { AxiosRequestConfig, AxiosResponse, Method } from "axios";

// API Configuration
// FIX: do NOT hardcode "/api/v1" into baseURL. That causes "/api/v1/api/v1" when callers also include it.
// Let baseURL be the backend root (or a proxy like "/api"). Endpoints should include "/api/v1" in the request URL.
export const apiURL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");



// Create axios instance with defaults
const axiosInstance = axios.create({
  baseURL:`${apiURL}/api/v1`,
  timeout: 40000, // 40 second timeout
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Enhanced request config interface
interface AxiosRequestConfigPatch extends Omit<AxiosRequestConfig, "method"> {
  method?: Method; // axios sets it as string, which is unhelpful and can lead to bugs
}

// Custom API Error class
export class ApiError extends Error {
  constructor(message: string, public status: number, public data?: any) {
    super(message);
    this.name = "ApiError";
  }
}

// Custom Authentication Error class
export class AuthenticationError extends Error {
  constructor(message: string = "Authentication required") {
    super(message);
    this.name = "AuthenticationError";
  }
}

// ---- Active Organization helpers ----
const ACTIVE_ORG_STORAGE_KEYS = [
  "active_org_id",
  "activeOrganizationId",
  "active_organization_id",
  "organization_id",
];

function getActiveOrganizationId(): string | null {
  for (const key of ACTIVE_ORG_STORAGE_KEYS) {
    const val = localStorage.getItem(key);
    if (val && val.trim()) return val.trim();
  }
  return null;
}

// Request interceptor for logging and auth
axiosInstance.interceptors.request.use(
  (config) => {
    // Add timestamp to requests for debugging
    if (import.meta.env.DEV) {
      console.log(
        `[API Request] ${config.method?.toUpperCase()} ${config.url}`,
        {
          params: config.params,
          data: config.data,
        }
      );
    }

    // ---- Attach active organization id (Fix: "No active organization selected") ----
    const orgId = getActiveOrganizationId();
        if (orgId) {
          config.headers = {
            ...(config.headers as any),
            "X-Organization-Id": orgId,
            "X-Active-Organization-Id": orgId,
          };

          config.params = {
            ...(config.params as any),
            organization_id: (config.params as any)?.organization_id ?? orgId,
          };
        }


    return config;
  },
  (error) => {
    console.error("[API Request Error]", error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => {
    // Log successful responses in development
    if (import.meta.env.DEV) {
      console.log(
        `[API Response] ${response.config.method?.toUpperCase()} ${
          response.config.url
        }`,
        {
          status: response.status,
          data: response.data,
        }
      );
    }
    return response;
  },
  (error) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      // Throw authentication error and let the router handle it
      console.warn("[Auth Error] Authentication failed");
      throw new AuthenticationError("Authentication required");
    }
    // Enhanced error handling
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      const message =
        data?.detail || data?.message || error.message || "An error occurred";

      console.error(`[API Error] ${status}:`, {
        url: error.config?.url,
        method: error.config?.method,
        message,
        data,
      });

      throw new ApiError(message, status, data);
    } else if (error.request) {
      // Network error
      console.error("[Network Error]", error.request);
      throw new ApiError("Network error - please check your connection", 0);
    } else {
      // Other error
      console.error("[Request Setup Error]", error.message);
      throw new ApiError(error.message, 0);
    }
  }
);

// Main API function with enhanced error handling
export function backendApi<T>(
  config: AxiosRequestConfigPatch
): Promise<AxiosResponse<T>> {
  return axiosInstance.request<T>(config);
}

// Utility functions for common operations
export const apiClient = {
  // GET request
  get: <T>(
    url: string,
    config?: AxiosRequestConfigPatch
  ): Promise<AxiosResponse<T>> =>
    backendApi<T>({ ...config, method: "GET", url }),

  // POST request
  post: <T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfigPatch
  ): Promise<AxiosResponse<T>> =>
    backendApi<T>({ ...config, method: "POST", url, data }),

  // PUT request
  put: <T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfigPatch
  ): Promise<AxiosResponse<T>> =>
    backendApi<T>({ ...config, method: "PUT", url, data }),

  // PATCH request
  patch: <T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfigPatch
  ): Promise<AxiosResponse<T>> =>
    backendApi<T>({ ...config, method: "PATCH", url, data }),

  // DELETE request
  delete: <T>(
    url: string,
    config?: AxiosRequestConfigPatch
  ): Promise<AxiosResponse<T>> =>
    backendApi<T>({ ...config, method: "DELETE", url }),
};

// Configuration utilities
export function configureAxiosInstance(options: {
  withCredentials?: boolean;
  defaultHeaders?: Record<string, string>;
}) {
  if (options.withCredentials !== undefined) {
    axiosInstance.defaults.withCredentials = options.withCredentials;
  }

  if (options.defaultHeaders) {
    Object.assign(axiosInstance.defaults.headers, options.defaultHeaders);
  }
}

export function isAuthEnabled() {
  return axiosInstance.defaults.withCredentials;
}

// Query key factory for TanStack Query
export const queryKeys = {
  // Phrase Projects
  phraseProjects: ["phraseProjects"] as const,
  phraseProject: (id: string) => ["phraseProject", id] as const,

  // Phrase Groups
  phraseGroups: (projectId: string) => ["phraseGroups", projectId] as const,
  phraseGroup: (id: string) => ["phraseGroup", id] as const,

  // Phrase Flags
  phraseFlags: (projectId: string) => ["phraseFlags", projectId] as const,
  phraseFlag: (id: string) => ["phraseFlag", id] as const,

  // Language Phrases
  languagePhrases: (projectId: string) =>
    ["languagePhrases", projectId] as const,
  languagePhrasesByGroup: (groupId: string) =>
    ["languagePhrasesByGroup", groupId] as const,
  languagePhrase: (id: string) => ["languagePhrase", id] as const,

  // Concept Projects
  conceptProjects: ["conceptProjects"] as const,
  conceptProject: (id: string) => ["conceptProject", id] as const,

  // Function Projects
  functionProjects: ["functionProjects"] as const,
  functionProject: (id: string) => ["functionProject", id] as const,
  functionProjectAssociatedConceptIds: (id: string) =>
    ["functionProject", id, "associatedConceptIds"] as const,

  // Concept Groups
  conceptGroups: (projectId: string) => ["conceptGroups", projectId] as const,
  conceptGroup: (id: string) => ["conceptGroup", id] as const,

  // Concept Flags
  conceptFlags: (projectId: string) => ["conceptFlags", projectId] as const,
  conceptFlag: (id: string) => ["conceptFlag", id] as const,

  // Sentence Projects
  sentenceProjects: ["sentenceProjects"] as const,
  sentenceProject: (id: string) => ["sentenceProject", id] as const,

  // Sentence Flags
  sentenceFlags: (projectId: string) => ["sentenceFlags", projectId] as const,
  sentenceFlag: (id: string) => ["sentenceFlag", id] as const,

  // Sentences
  sentences: (projectId: string) => ["sentences", projectId] as const,
  sentencesMinimal: (projectId: string) =>
    ["sentences", "minimal", projectId] as const,
  sentence: (id: string) => ["sentence", id] as const,
  sentencesWithUnmatchedLexemes: (projectId: string) =>
    ["sentences", "unmatched-lexemes", projectId] as const,

  // Learning Concepts
  learningConcepts: (projectId: string) =>
    ["learningConcepts", projectId] as const,
  learningConceptsByGroup: (groupId: string) =>
    ["learningConceptsByGroup", groupId] as const,
  learningConcept: (id: string) => ["learningConcept", id] as const,

  // Levels
  levels: (projectId: string) => ["levels", projectId] as const,
  level: (id: string) => ["level", id] as const,

  // Language Functions
  languageFunctions: {
    all: () => ["languageFunctions"] as const,
    lists: () => ["languageFunctions", "list"] as const,
    list: (levelId: string) => ["languageFunctions", "list", levelId] as const,
    detail: (id: string) => ["languageFunctions", "detail", id] as const,
    concepts: (functionId: string) =>
      ["languageFunctions", "concepts", functionId] as const,
  },

  // Versions
  conceptVersions: (conceptId: string) =>
    ["conceptVersions", conceptId] as const,
  functionVersions: (functionId: string) =>
    ["functionVersions", functionId] as const,

  // Auth
  auth: ["auth"] as const,
  user: ["user"] as const,
};

// TanStack Query default options
export const queryDefaults = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  retry: (failureCount: number, error: unknown) => {
    // Never retry on explicit auth errors
    if (error instanceof AuthenticationError) {
      return false;
    }
    // Don't retry on generic 4xx API errors (client errors)
    if (
      error instanceof ApiError &&
      error.status >= 400 &&
      error.status < 500
    ) {
      return false;
    }
    // Retry up to 3 times for other errors (network, 5xx, etc.)
    return failureCount < 3;
  },
  retryDelay: (attemptIndex: number) =>
    Math.min(1000 * 2 ** attemptIndex, 30000),
};
