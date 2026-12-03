import "../assets/styles/passwordReset.css";
import "../assets/styles/emailVerification.css";
import axios from "axios";
import { Eye, EyeOff } from "lucide-react";
import { Logo } from "../login-regis/Logo";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { Mail, MailCheck, CircleCheck, CircleAlert } from "lucide-react";

import {
  verifyEmail,
  resendVerification,
} from "../services/emailVerificationApi";

type VerificationView =
  | "check-email"
  | "confirm"
  | "success"
  | "invalid"
  | "resend";

const TOKEN_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getInitialToken() {
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

function getInitialView(token: string): VerificationView {
  if (!token) return "check-email";

  return TOKEN_PATTERN.test(token) ? "confirm" : "invalid";
}

function getRetryAfter(error: unknown) {
  if (!axios.isAxiosError(error)) return 60;

  const value = Number(error.response?.headers?.["retry-after"]);

  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : 60;
}

export default function VerifyEmailPage() {
  const location = useLocation();

  const [token, setToken] = useState(getInitialToken);

  const [view, setView] = useState<VerificationView>(() =>
    getInitialView(token),
  );

  const [email, setEmail] = useState(
    typeof location.state?.email === "string" ? location.state.email : "",
  );

  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  const requestInProgress = useRef(false);

  useEffect(() => {
    // Token hanya disimpan dalam memori halaman.
    // Hilangkan fragment dari address bar.
    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  useEffect(() => {
    if (!retryAt) return;

    function updateCountdown() {
      setCooldown(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    }

    updateCountdown();

    const timer = window.setInterval(updateCountdown, 1000);

    return () => window.clearInterval(timer);
  }, [retryAt]);

  function startCooldown(seconds: number) {
    setCooldown(seconds);
    setRetryAt(Date.now() + seconds * 1000);
  }

  function openResend() {
    setToken("");
    setPassword("");
    setMessage("");
    setHasError(false);
    setView("resend");
  }

  async function handleVerify() {
    if (requestInProgress.current || cooldown > 0) return;

    if (!TOKEN_PATTERN.test(token)) {
      setToken("");
      setView("invalid");
      return;
    }

    requestInProgress.current = true;
    setBusy(true);
    setMessage("");
    setHasError(false);

    try {
      await verifyEmail(token);

      setToken("");
      setView("success");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        if (status === 400) {
          setToken("");
          setView("invalid");
        } else if (status === 409) {
          setToken("");
          setView("invalid");
          setHasError(true);
          setMessage(
            "Alamat email tidak dapat digunakan. " +
              "Jika ini perubahan email, " +
              "ajukan alamat lain melalui Profil.",
          );
        } else if (status === 429) {
          startCooldown(getRetryAfter(error));
          setHasError(true);
          setMessage(
            "Terlalu banyak percobaan. " +
              "Silakan tunggu sebelum mencoba lagi.",
          );
        } else {
          setHasError(true);
          setMessage(
            "Verifikasi belum dapat diselesaikan. " + "Silakan coba kembali.",
          );
        }
      } else {
        setHasError(true);
        setMessage("Terjadi kesalahan saat verifikasi.");
      }
    } finally {
      requestInProgress.current = false;
      setBusy(false);
    }
  }

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (requestInProgress.current || cooldown > 0) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !password) {
      setHasError(true);
      setMessage("Email dan kata sandi wajib diisi.");
      return;
    }

    requestInProgress.current = true;
    setBusy(true);
    setMessage("");
    setHasError(false);

    try {
      await resendVerification(cleanEmail, password);

      setMessage(
        "Jika data akun sesuai dan verifikasi " +
          "diperlukan, email akan dikirim. " +
          "Periksa inbox dan folder Spam.",
      );

      startCooldown(60);
    } catch (error) {
      setHasError(true);

      if (axios.isAxiosError(error) && error.response?.status === 429) {
        startCooldown(getRetryAfter(error));

        setMessage(
          "Terlalu banyak permintaan. " +
            "Silakan tunggu sebelum mencoba lagi.",
        );
      } else {
        setMessage("Permintaan belum berhasil. " + "Silakan coba kembali.");
      }
    } finally {
      setPassword("");
      requestInProgress.current = false;
      setBusy(false);
    }
  }

  const isLoggedIn = Boolean(localStorage.getItem("token"));

  return (
    <main className="email-verification-page">
      <section className="email-verification-card">
        <Logo />

        {view === "check-email" && (
          <>
            <Mail className="verification-icon" size={52} aria-hidden="true" />

            <h2 className="heading-2">Periksa Email Anda</h2>

            <p className="body-large-medium">
              Buka link verifikasi yang dikirim ke alamat email Anda.
            </p>

            {email && (
              <strong className="verification-address ">{email}</strong>
            )}

            <p className="body-large-medium">
              Belum menerima email? Periksa folder Spam atau minta pengiriman
              ulang.
            </p>

            <button
              className="verification-primary "
              type="button"
              onClick={openResend}
            >
              Kirim Ulang Email
            </button>
          </>
        )}

        {view === "confirm" && (
          <>
            <MailCheck
              className="verification-icon"
              size={52}
              aria-hidden="true"
            />

            <h2 className="heading-2">Verifikasi Email</h2>

            <p className="body-large-medium">
              Konfirmasi alamat email untuk akun Chill Anda.
            </p>

            <button
              className="verification-primary"
              type="button"
              onClick={handleVerify}
              disabled={busy || cooldown > 0}
            >
              {busy
                ? "Memverifikasi..."
                : cooldown > 0
                  ? `Tunggu ${cooldown} detik`
                  : "Verifikasi Email"}
            </button>

            <small>
              Link berlaku selama 24 jam dan hanya dapat digunakan sekali.
            </small>
          </>
        )}

        {view === "success" && (
          <>
            <CircleCheck
              className="verification-success"
              size={52}
              aria-hidden="true"
            />

            <h2 className="heading-2">Verifikasi Berhasil</h2>

            <p className="body-large-medium">
              Email Anda berhasil diverifikasi. Silakan lanjutkan ke akun Chill.
            </p>
          </>
        )}

        {view === "invalid" && (
          <>
            <CircleAlert
              className="verification-error"
              size={52}
              aria-hidden="true"
            />

            <h2 className="heading-2">Link Tidak Valid</h2>

            <p className="body-large-medium">
              Link verifikasi tidak valid, kedaluwarsa, atau sudah digunakan.
            </p>

            <button
              className="verification-primary"
              type="button"
              onClick={openResend}
            >
              Kirim Ulang Email
            </button>

            <small>
              Untuk perubahan email, lakukan pengiriman ulang melalui halaman
              Profil.
            </small>
          </>
        )}

        {view === "resend" && (
          <>
            <Mail className="verification-icon" size={52} aria-hidden="true" />

            <h2 className="heading-2">Kirim Ulang Email</h2>

            <p className="body-large-medium">
              Masukkan email dan kata sandi akun yang belum diverifikasi.
            </p>

            <form
              className="verification-form"
              onSubmit={handleResend}
              aria-busy={busy}
            >
              <label htmlFor="resend-email">Email</label>

              <input
                className="body-large-medium"
                id="resend-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={255}
                disabled={busy}
                required
              />

              <label htmlFor="resend-password">Kata Sandi</label>
              <div className="password-input-wrapper">
                <input
                  className="body-large-medium"
                  id="resend-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  disabled={busy}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? <Eye size={22} /> : <EyeOff size={22} />}
                </button>
              </div>

              <button
                className="verification-primary"
                type="submit"
                disabled={busy || cooldown > 0}
              >
                {busy
                  ? "Mengirim..."
                  : cooldown > 0
                    ? `Kirim ulang (${cooldown}s)`
                    : "Kirim Ulang Email"}
              </button>
            </form>
          </>
        )}

        {message && (
          <div
            className={
              hasError ? "verification-message error" : "verification-message"
            }
            role={hasError ? "alert" : "status"}
          >
            {message}
          </div>
        )}

        <Link
          className="verification-secondary"
          to={isLoggedIn ? "/profile" : "/login"}
        >
          {isLoggedIn ? "Kembali ke Profil" : "Kembali ke Login"}
        </Link>
      </section>
    </main>
  );
}
