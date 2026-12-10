import axios, {
  AxiosInstance,
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import {
  clearRefreshInterval,
  startRefreshInterval,
} from "../utils/startRefreshInterval";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3001";

export const BACKEND_BASE = API_URL.replace(/\/api$/, "");

type BackendErrorData = {
  code?: string;
  message?: string | string[];
  error?: string;
};

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const isAuthEndpoint = (url?: string) =>
  !!url &&
  (url.includes("/auth/signin") ||
    url.includes("/auth/signup") ||
    url.includes("/auth/refresh"));

const isMutationMethod = (method?: string) =>
  !!method && ["post", "patch", "put", "delete"].includes(method.toLowerCase());

function dispatchLoginPromptIfMutation(config?: RetryableRequestConfig) {
  if (typeof window !== "undefined" && isMutationMethod(config?.method)) {
    window.dispatchEvent(new CustomEvent("require-login-prompt"));
  }
}

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

export function clearAuthHeader() {
  delete api.defaults.headers.common["Authorization"];
  clearRefreshInterval();
}

export async function doRefresh(): Promise<string> {
  const res = await api.post("/auth/refresh");

  if (res.status !== 200 && res.status !== 201) {
    throw new Error("refresh-failed");
  }

  const access = res.data?.access_token || res.data?.access || res.data?.token;
  if (!access) {
    throw new Error("no-access-token");
  }

  api.defaults.headers.common["Authorization"] = `Bearer ${access}`;
  clearRefreshInterval();
  startRefreshInterval();
  return access;
}

let refreshing: Promise<string> | null = null;

type QueueItem = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};

let requestQueue: QueueItem[] = [];

function resolveQueue(error: unknown, token: string | null) {
  for (const item of requestQueue) {
    if (error) {
      item.reject(error);
    } else if (token) {
      item.resolve(token);
    }
  }
  requestQueue = [];
}

async function retryWithRefreshedToken(
  originalRequest: RetryableRequestConfig,
) {
  if (!refreshing) {
    const refreshPromise = doRefresh()
      .then((newToken) => {
        resolveQueue(null, newToken);
        return newToken;
      })
      .catch((refreshErr) => {
        resolveQueue(refreshErr, null);
        dispatchLoginPromptIfMutation(originalRequest);
        throw refreshErr;
      })
      .finally(() => {
        refreshing = null;
      });

    // Avoid an unhandled rejection warning on refreshPromise itself; queued callers handle their own rejection
    refreshPromise.catch(() => {});
    refreshing = refreshPromise;
  }

  const newToken = await new Promise<string>((resolve, reject) => {
    requestQueue.push({ resolve, reject });
  });

  originalRequest.headers = originalRequest.headers || {};
  originalRequest.headers.Authorization = `Bearer ${newToken}`;

  return api(originalRequest);
}

api.interceptors.response.use(
  (res) => res,
  async (err: AxiosError<BackendErrorData>) => {
    const originalRequest = err.config as RetryableRequestConfig | undefined;
    const status = err.response?.status;
    const url = originalRequest?.url;

    if (!originalRequest) {
      return Promise.reject(err);
    }

    if (status !== 401 || isAuthEndpoint(url)) {
      return Promise.reject(err);
    }

    if (originalRequest._retry) {
      dispatchLoginPromptIfMutation(originalRequest);
      return Promise.reject(err);
    }

    originalRequest._retry = true;
    return retryWithRefreshedToken(originalRequest);
  },
);

export default api;
