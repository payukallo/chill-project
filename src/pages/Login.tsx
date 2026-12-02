import "../assets/styles/login.css";
import axios from "axios";
import { useState } from "react";
import { useNavigate } from "react-router";
import type { FormEvent } from "react";
import { api } from "../components/utils/axiosApi";
import { Logo } from "../login-regis/Logo";
import { Title } from "../login-regis/Title";
import { UserName } from "../login-regis/UserName";
import { Password } from "../login-regis/Password";
import { LoginRegisBtn } from "../login-regis/LoginRegisBtn";
import { NewAccount } from "../login-regis/NewAccount";
import { useMyListStore } from "../stores/useMyListStore";

interface ILoginResponse {
  message: string;
  token: string;
  user: {
    id: number;
    username: string;
    fullname: string | null;
    email: string;
    role: "admin" | "user";
  };
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Mencegah login berulang
    if (isLoading) return;

    const formData = new FormData(event.currentTarget);
    const identifier = String(formData.get("username") ?? "")
      .trim()
      .toLowerCase();

    const password = String(formData.get("password") ?? "");

    // Validasi input
    if (!identifier || !password) {
      alert("Username atau email dan kata sandi wajib diisi!");
      return;
    }

    setIsLoading(true);

    try {
      // Login melalui Express API
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);

      const response = await api.post<ILoginResponse>("/users/login", {
        ...(isEmail
          ? { email: identifier }
          : { username: identifier }),
        password,
      });

      const { token, user } = response.data;

      if (!token || !user) {
        throw new Error("Respons login tidak valid.");
      }

      // Simpan autentikasi
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      // Ambil My List
      await useMyListStore.getState().fetchMyList();

      alert("Login berhasil!");

      // Redirect ke Home
      navigate("/");
    } catch (error) {
      // Jangan mencetak credential dari Axios error.

      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        if (
          status === 403 &&
          error.response?.data?.code === "EMAIL_NOT_VERIFIED"
        ) {
          const isEmail =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);

          navigate("/verify-email", {
            replace: true,
            state: isEmail
              ? { email: identifier }
              : {},
          });

          return;
        }

        if (status === 400) {
          alert(
            error.response?.data?.message ||
              "Format login tidak valid."
          );
        } else if (status === 429) {
          alert("Terlalu banyak percobaan login. Silakan coba lagi nanti.");
        } else if (status === 401) {
          alert("Username, email, atau password salah");
        } else if (!error.response) {
          alert("Tidak dapat terhubung ke server. Silakan coba lagi.");
        } else {
          alert("Terjadi kesalahan saat login. Silakan coba lagi.");
        }
      } else if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Terjadi kesalahan saat login. Silakan coba lagi.");
      }
    } finally {
      // Matikan animasi loading
      setIsLoading(false);
    }
  }

  return (
    <main className="login-page">
      <form
        className="login-container"
        onSubmit={handleLogin}
        aria-busy={isLoading}
      >
        <Logo />
        <Title title="Masuk" subTitle="Selamat datang kembali!" />
        <UserName autoComplete="username" allowEmail />
        <div className="password-container">
          <Password paraPassword="Kata Sandi" inputName="password" />
          <NewAccount />
        </div>
        <LoginRegisBtn upBtn="Masuk" downBtn="Masuk Dengan Google" />
      </form>

      {/* Spinner di tengah layar */}
      {isLoading && (
        <div
          className="login-loading-overlay"
          role="status"
          aria-label="Sedang masuk"
        >
          <span className="login-spinner" aria-hidden="true" />
        </div>
      )}
    </main>
  );
}
