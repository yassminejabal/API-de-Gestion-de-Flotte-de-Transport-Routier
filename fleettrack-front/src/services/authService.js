import { apiRequest } from "./api";

export async function login(email, password) {
  const response = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  const user = response?.data?.user;
  const token = response?.token;

  if (!user || !token) {
    throw new Error("La réponse de connexion ne contient pas l’utilisateur et le token attendus.");
  }

  if (user.role !== "ADMIN" && user.role !== "CHAUFFEUR") {
    throw new Error("Le backend a retourné un rôle non pris en charge.");
  }

  return { user, token };
}
