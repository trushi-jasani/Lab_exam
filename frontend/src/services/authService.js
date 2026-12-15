import { apiFetch } from "../api/client";

export async function login(identifier, password) {
    const response = await apiFetch("http://localhost:8080/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
            identifier,
            password
        })
    });
    return await response.json();
}
