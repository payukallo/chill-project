import axios from "axios";

interface IPasswordResetResponse {
  status: string;
  message: string;
}

// Public API tanpa JWT dan auto-logout interceptor.
const passwordResetApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function forgotPassword(email: string) {
  const response =
    await passwordResetApi.post<IPasswordResetResponse>(
      "/users/forgot-password",
      { email },
    );

  return response.data;
}

export async function resetPassword(
  token: string,
  newPassword: string,
) {
  const response =
    await passwordResetApi.post<IPasswordResetResponse>(
      "/users/reset-password",
      { token, newPassword },
    );

  return response.data;
}

export function isValidResetToken(token: string) {
  return (
    token.length === 36 &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      token,
    )
  );
}

export function isValidResetPassword(password: string) {
  return (
    password.length >= 8 &&
    new TextEncoder().encode(password).length <= 72 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password)
  );
}
