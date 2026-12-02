import axios from "axios";

interface IVerificationResponse {
  status: string;
  message: string;
}

// Endpoint publik tidak membutuhkan JWT.
// Tidak menggunakan interceptor auto-logout.
const verificationApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function verifyEmail(token: string) {
  const response =
    await verificationApi.post<IVerificationResponse>(
      "/users/verify-email",
      { token },
    );

  return response.data;
}

export async function resendVerification(
  email: string,
  password: string,
) {
  const response =
    await verificationApi.post<IVerificationResponse>(
      "/users/resend-verification",
      { email, password },
    );

  return response.data;
}
