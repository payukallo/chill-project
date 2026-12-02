import "../assets/styles/register.css";
import { useNavigate } from "react-router";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../components/utils/axiosApi";
import { Logo } from "../login-regis/Logo";
import { Title } from "../login-regis/Title";
import { Password } from "../login-regis/Password";
import { UserName } from "../login-regis/UserName";
import { Email } from "../login-regis/Email";
import { FullName } from "../login-regis/FullName";
import { LoginRegisBtn } from "../login-regis/LoginRegisBtn";
import { HasAccount } from "../login-regis/HasAccount";

interface IRegisterResponse {
  message: string;
  userId: number;
  emailVerificationRequired?: boolean;
  emailSent?: boolean;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const submitting = useRef(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) return;

    const formData = new FormData(event.currentTarget);
    const rawFullname = String(formData.get("fullname") ?? "");
    const fullname = rawFullname.trim();
    const username = String(formData.get("username") ?? "")
      .trim()
      .toLowerCase();

    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();

    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (!fullname || !username || !email || !password || !confirmPassword) {
      alert("Semua kolom wajib diisi!");
      return;
    }

    if (
      Array.from(fullname).length > 100 ||
      /[\u0000-\u001f\u007f-\u009f]/u.test(rawFullname)
    ) {
      alert("Nama lengkap tidak valid, maksimal 100 karakter!");
      return;
    }

    if (password !== confirmPassword) {
      alert("Konfirmasi kata sandi tidak cocok!");
      return;
    }

    if (
      username.length < 3 ||
      username.length > 50 ||
      username.includes("@")
    ) {
      alert(
        "Username harus terdiri dari 3-50 karakter dan tidak boleh mengandung @!"
      );
      return;
    }

    if (
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    ) {
      alert("Kata sandi minimal 8 karakter dan maksimal 72 bytes!");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      alert("Kata sandi harus memiliki minimal 1 huruf besar!");
      return;
    }

    if (!/[a-z]/.test(password)) {
      alert("Kata sandi harus memiliki minimal 1 huruf kecil!");
      return;
    }

    if (!/[0-9]/.test(password)) {
      alert("Kata sandi harus memiliki minimal 1 angka!");
      return;
    }

    if (!/[^A-Za-z0-9\s]/.test(password)) {
      alert(
        "Kata sandi harus memiliki minimal 1 simbol, seperti @, #, !, atau $!",
      );
      return;
    }

    submitting.current = true;
    setIsLoading(true);

    try {
      const response = await api.post<IRegisterResponse>("/users/register", {
        fullname,
        username,
        email,
        password,
      });

      if (response.data.emailVerificationRequired) {
        if (!response.data.emailSent) {
          alert(
            "Registrasi berhasil, tetapi email belum berhasil dikirim. Silakan gunakan Kirim Ulang Email."
          );
        }

        navigate("/verify-email", {
          replace: true,
          state: { email },
        });

        return;
      }

      alert(response.data.message);
      navigate("/login", { replace: true });
    } catch (error: unknown) {
      // Jangan mencetak Axios error yang mungkin
      // berisi password pada request configuration.

      if (typeof error === "object" && error !== null && "response" in error) {
        const axiosError = error as {
          response?: { data?: { message?: string } };
        };

        alert(
          axiosError.response?.data?.message ??
            "Terjadi kesalahan saat registrasi.",
        );
      } else {
        alert("Terjadi kesalahan saat registrasi.");
      }
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  }

  return (
    <main className="register-page">
      <form
        className="register-container"
        onSubmit={handleRegister}
        aria-busy={isLoading}
      >
        <Logo />
        <Title title="Daftar" subTitle="Selamat datang!" />
        <FullName />
        <UserName autoComplete="username" />
        <Email autoComplete="email" />
        <Password paraPassword="Kata Sandi" inputName="password" />
        <div className="password-container">
          <Password
            paraPassword="Konfirmasi Kata Sandi"
            inputName="confirmPassword"
          />
          <HasAccount />
        </div>
        <LoginRegisBtn
          upBtn={isLoading ? "Mendaftarkan..." : "Daftar"}
          downBtn="Daftar dengan Google"
        />
      </form>
    </main>
  );
}
