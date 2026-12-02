import "../assets/styles/emailVerification.css";
import "../assets/styles/passwordReset.css";

import axios from "axios";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { Mail, MailCheck } from "lucide-react";

import { Logo } from "../login-regis/Logo";
import { forgotPassword } from "../services/passwordResetApi";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  const requestInProgress = useRef(false);

  useEffect(() => {
    if (!retryAt) return;

    const update = () => {
      setCooldown(
        Math.max(
          0,
          Math.ceil((retryAt - Date.now()) / 1000),
        ),
      );
    };

    update();

    const timer = window.setInterval(update, 1000);

    return () => window.clearInterval(timer);
  }, [retryAt]);

  function startCooldown(seconds: number) {
    setCooldown(seconds);
    setRetryAt(Date.now() + seconds * 1000);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (requestInProgress.current || cooldown > 0) {
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (
      cleanEmail.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setHasError(true);
      setMessage("Masukkan alamat email yang valid.");
      return;
    }

    requestInProgress.current = true;
    setBusy(true);
    setMessage("");
    setHasError(false);

    try {
      await forgotPassword(cleanEmail);

      setSent(true);
      setMessage(
        "Jika email terdaftar dan memenuhi syarat, " +
        "link reset kata sandi akan dikirim. " +
        "Periksa inbox dan folder Spam.",
      );

      startCooldown(60);
    } catch (error) {
      setHasError(true);

      if (
        axios.isAxiosError(error) &&
        error.response?.status === 429
      ) {
        const retry = Number(
          error.response.headers["retry-after"],
        );

        startCooldown(
          Number.isFinite(retry) && retry > 0
            ? Math.ceil(retry)
            : 60,
        );

        setMessage(
          "Terlalu banyak permintaan. " +
          "Silakan tunggu sebelum mencoba kembali.",
        );
      } else {
        setMessage(
          "Permintaan belum berhasil. Silakan coba kembali.",
        );
      }
    } finally {
      requestInProgress.current = false;
      setBusy(false);
    }
  }

  const isLoggedIn = Boolean(
    localStorage.getItem("token"),
  );

  return (
    <main className="email-verification-page password-reset-page">
      <section className="email-verification-card">
        <Logo />

        {sent ? (
          <MailCheck
            className="verification-icon"
            size={52}
            aria-hidden="true"
          />
        ) : (
          <Mail
            className="verification-icon"
            size={52}
            aria-hidden="true"
          />
        )}

        <h1>
          {sent ? "Periksa Email Anda" : "Lupa Kata Sandi"}
        </h1>

        <p>
          Masukkan alamat email resmi akun Chill Anda
          untuk mendapatkan link reset kata sandi.
        </p>

        <form
          className="verification-form"
          onSubmit={handleSubmit}
          aria-busy={busy}
        >
          <label htmlFor="forgot-email">Email</label>

          <input
            id="forgot-email"
            type="email"
            name="email"
            placeholder="Masukkan email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={event => {
              setEmail(event.target.value);
              setSent(false);
              setMessage("");
            }}
            disabled={busy}
            required
          />

          <button
            type="submit"
            className="verification-primary"
            disabled={busy || cooldown > 0}
          >
            {busy
              ? "Mengirim..."
              : cooldown > 0
                ? `Kirim ulang (${cooldown}s)`
                : sent
                  ? "Kirim Ulang Link"
                  : "Kirim Link Reset"}
          </button>
        </form>

        {message && (
          <div
            className={
              hasError
                ? "verification-message error"
                : "verification-message"
            }
            role={hasError ? "alert" : "status"}
          >
            {message}
          </div>
        )}

        <small>
          Link reset berlaku selama 15 menit dan hanya
          dapat digunakan sekali.
        </small>

        <Link
          className="verification-secondary"
          to={isLoggedIn ? "/profile" : "/login"}
        >
          {isLoggedIn
            ? "Kembali ke Profil"
            : "Kembali ke Login"}
        </Link>
      </section>
    </main>
  );
}
