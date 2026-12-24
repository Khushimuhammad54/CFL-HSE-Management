const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001/api";

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        }
    });

    const contentType = response.headers.get("content-type");
    const data = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        throw new Error(
            typeof data === "object"
                ? data.message || data.error || "Something went wrong."
                : data || "Something went wrong."
        );
    }

    return data;
}

const api = {
    get: (endpoint) => apiRequest(endpoint, { method: "GET" }),
    post: (endpoint, body) => apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(body)
    }),
    put: (endpoint, body) => apiRequest(endpoint, {
        method: "PUT",
        body: JSON.stringify(body)
    }),
    patch: (endpoint, body) => apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify(body)
    }),
    delete: (endpoint) => apiRequest(endpoint, { method: "DELETE" })
};

export default api;
