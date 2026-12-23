const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api")
  .replace(/\/$/, "");

const HTTP_MESSAGES = {
  400: "Les donnees envoyees sont invalides.",
  401: "La session a expire. Veuillez vous reconnecter.",
  403: "Vous n'etes pas autorise a effectuer cette action.",
  404: "La ressource demandee est introuvable.",
  409: "Cette operation entre en conflit avec une donnee existante.",
  429: "Trop de tentatives. Reessayez plus tard.",
  500: "Le serveur a rencontre une erreur. Reessayez plus tard.",
};

function readRetryAfter(value) {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

export class ApiError extends Error {
  constructor(message, { status, fieldErrors, retryAfterMs, requestId } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors || {};
    this.retryAfterMs = retryAfterMs ?? null;
    this.requestId = requestId || null;
  }
}

export function getApiErrorMessage(error) {
  if (error?.status === 429 && Number.isFinite(error.retryAfterMs) && error.retryAfterMs > 0) {
    const seconds = Math.ceil(error.retryAfterMs / 1000);
    return `${error.message} Réessayez dans environ ${seconds} seconde(s).`;
  }
  return error?.message || "Une erreur inattendue est survenue.";
}

export async function apiRequest(path, options = {}) {
  const { token, onUnauthorized, ...requestOptions } = options;
  const headers = {
    "Content-Type": "application/json",
    ...requestOptions.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...requestOptions,
      headers,
    });
  } catch {
    throw new Error("Impossible de joindre l'API. Verifiez que le serveur backend fonctionne.");
  }

  const contentType = response.headers.get("content-type") || "";
  let responseData = null;

  if (contentType.includes("application/json")) {
    responseData = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
    }

    const message = responseData?.message || HTTP_MESSAGES[response.status];
    throw new ApiError(message || `La requete a echoue (${response.status}).`, {
      status: response.status,
      fieldErrors: responseData?.fieldErrors || responseData?.errors,
      retryAfterMs: readRetryAfter(response.headers.get("Retry-After")),
      requestId: response.headers.get("X-Request-Id")
        || response.headers.get("X-Correlation-Id"),
    });
  }

  return responseData;
}
