export async function apiFetch(path, options = {}) {
    const rawBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
    const baseUrl = rawBaseUrl.replace(/\/+$/, "");

    let url = path;
    if (url.startsWith("http://localhost:8080/api")) {
        url = url.replace("http://localhost:8080/api", baseUrl);
    } else if (!url.startsWith("http://") && !url.startsWith("https://")) {
        const cleanPath = url.startsWith("/") ? url : `/${url}`;
        if (cleanPath.startsWith("/api/")) {
            url = `${baseUrl}${cleanPath.slice(4)}`;
        } else {
            url = `${baseUrl}${cleanPath}`;
        }
    }

    const headers = {};
    if (options.headers) {
        if (options.headers instanceof Headers) {
            options.headers.forEach((value, key) => {
                headers[key] = value;
            });
        } else if (Array.isArray(options.headers)) {
            options.headers.forEach(([key, value]) => {
                headers[key] = value;
            });
        } else {
            Object.assign(headers, options.headers);
        }
    }

    const token = localStorage.getItem("token");
    if (token && token !== "null" && token !== "undefined") {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    if (!isFormData) {
        if (!headers["Content-Type"]) {
            headers["Content-Type"] = "application/json";
        }
    } else {
        delete headers["Content-Type"];
    }

    const response = await fetch(url, {
        ...options,
        headers,
    });

    if (response.status === 401) {
        localStorage.clear();
        let errorMessage = "Unauthorized";
        try {
            const errorData = await response.json();
            if (errorData && errorData.message) {
                errorMessage = errorData.message;
            }
        } catch {
            // ignore JSON parse error
        }
        if (window.location.pathname !== "/login") {
            window.location.href = "/login";
        }
        throw new Error(errorMessage);
    }

    if (!response.ok) {
        let errorMessage = `HTTP error ${response.status}`;
        try {
            const errorData = await response.json();
            if (errorData && errorData.message) {
                errorMessage = errorData.message;
            }
        } catch {
            // ignore JSON parse error
        }
        throw new Error(errorMessage);
    }

    // Cache json() resolution so callers can call .json() multiple times without stream issues
    const originalJson = response.json.bind(response);
    let cachedJsonPromise = null;
    response.json = () => {
        if (!cachedJsonPromise) {
            cachedJsonPromise = originalJson();
        }
        return cachedJsonPromise;
    };

    return response;
}

export default apiFetch;
