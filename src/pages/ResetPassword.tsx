import "../assets/styles/emailVerification.css";
import "../assets/styles/passwordReset.css";

import axios from "axios";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  CircleCheck,
  CircleAlert,
} from "lucide-react";

import { Logo } from "../login-regis/Logo";

import {
  resetPassword,
  isValidResetToken,
  isValidResetPassword,
} from "../services/passwordResetApi";

type ResetView = "form" | "success" | "invalid";

function getInitialToken() {
  return new URLSearchParams(
    window.location.hash.slice(1),
  ).get("token") ?? "";
}

export default function ResetPasswordPage() {
  const [token, setToken] = useState(getInitialToken);

  const [view, setView] = useState<ResetView>(
    () => isValidResetToken(token) ? "form" : "invalid",
  );

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [retryAt, setRetryAt] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  const requestInProgress = useRef(false);

  useEffect(() => {
    // Token hanya berada dalam memori halaman.
    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname +
          window.location.search,
      );
    }
  }, []);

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

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (requestInProgress.current || cooldown > 0) {
      return;
    }

    if (!isValidResetToken(token)) {
      setToken("");
      setView("invalid");
      return;
    }

    if (!isValidResetPassword(password)) {
      setMessage(
        "Kata sandi minimal 8 karakter, maksimal 72 bytes, " +
        "dan wajib mengandung huruf besar, huruf kecil, " +
        "angka, serta simbol.",
      );
      return;
    }

    if (password !== confirmation) {
      setMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    requestInProgress.current = true;
    setBusy(true);
    setMessage("");

    try {
      await resetPassword(token, password);

      setToken("");
      setView("success");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const code = error.response?.data?.code;

        if (
          status === 400 &&
          code === "INVALID_RESET_TOKEN"
        ) {
          setToken("");
          setView("invalid");
        } else if (
          status === 400 &&
          code === "INVALID_NEW_PASSWORD"
        ) {
          setMessage(
            "Kata sandi baru tidak memenuhi persyaratan.",
          );
        } else if (status === 429) {
          const retry = Number(
            error.response?.headers?.["retry-after"],
          );

          const seconds =
            Number.isFinite(retry) && retry > 0
              ? Math.ceil(retry)
              : 60;

          setCooldown(seconds);
          setRetryAt(Date.now() + seconds * 1000);

          setMessage(
            "Terlalu banyak percobaan. " +
            "Silakan tunggu sebelum mencoba lagi.",
          );
        } else {
          setMessage(
            "Reset kata sandi belum dapat diselesaikan. " +
            "Silakan coba kembali.",
          );
        }
      } else {
        setMessage("Terjadi kesalahan saat reset kata sandi.");
      }
    } finally {
      setPassword("");
      setConfirmation("");
      setShowPassword(false);
      setShowConfirmation(false);

      requestInProgress.current = false;
      setBusy(false);
    }
  }

  function goToLogin() {
    // Hanya dilakukan ketika pengguna memilih login kembali.
    // Reload juga membersihkan state aplikasi dalam memori.
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.replace("/login");
  }

  return (
    <main className="email-verification-page password-reset-page">
      <section className="email-verification-card">
        <Logo />

        {view === "form" && (
          <>
            <LockKeyhole
              className="verification-icon"
              size={52}
              aria-hidden="true"
            />

            <h1>Reset Kata Sandi</h1>

            <p>Buat kata sandi baru untuk akun Chill Anda.</p>

            <form
              className="verification-form"
              onSubmit={handleSubmit}
              aria-busy={busy}
            >
              <label htmlFor="reset-password">
                Kata Sandi Baru
              </label>

              <div className="reset-password-wrapper">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={event =>
                    setPassword(event.target.value)
                  }
                  disabled={busy}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi baru"
                      : "Tampilkan kata sandi baru"
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </button>
              </div>

              <small className="reset-password-hint">
                Minimal 8 karakter, maksimal 72 bytes.
                Gunakan huruf besar, huruf kecil,
                angka, dan simbol.
              </small>

              <label htmlFor="reset-confirmation">
                Konfirmasi Kata Sandi
              </label>

              <div className="reset-password-wrapper">
                <input
                  id="reset-confirmation"
                  type={showConfirmation ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={event =>
                    setConfirmation(event.target.value)
                  }
                  disabled={busy}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() =>
                    setShowConfirmation(prev => !prev)
                  }
                  aria-label={
                    showConfirmation
                      ? "Sembunyikan konfirmasi kata sandi"
                      : "Tampilkan konfirmasi kata sandi"
                  }
                  aria-pressed={showConfirmation}
                >
                  {showConfirmation ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </button>
              </div>

              <button
                type="submit"
                className="verification-primary"
                disabled={busy || cooldown > 0}
              >
                {busy
                  ? "Memproses..."
                  : cooldown > 0
                    ? `Tunggu ${cooldown} detik`
                    : "Reset Kata Sandi"}
              </button>
            </form>

            {message && (
              <div
                className="verification-message error"
                role="alert"
              >
                {message}
              </div>
            )}

            <Link
              className="verification-secondary"
              to="/forgot-password"
            >
              Minta Link Reset Baru
            </Link>
          </>
        )}

        {view === "success" && (
          <>
            <CircleCheck
              className="verification-success"
              size={52}
              aria-hidden="true"
            />

            <h1>Reset Berhasil</h1>

            <p>
              Kata sandi berhasil diperbarui.
              Seluruh sesi lama akun yang direset
              tidak lagi berlaku.
            </p>

            <p>
              Silakan masuk menggunakan kata sandi baru.
            </p>

            <button
              type="button"
              className="verification-primary"
              onClick={goToLogin}
            >
              Masuk Kembali
            </button>

            <small>
              Tombol Masuk Kembali juga akan mengakhiri
              sesi lokal yang sedang aktif di browser ini.
            </small>
          </>
        )}

        {view === "invalid" && (
          <>
            <CircleAlert
              className="verification-error"
              size={52}
              aria-hidden="true"
            />

            <h1>Link Tidak Valid</h1>

            <p>
              Link reset tidak valid, kedaluwarsa,
              atau sudah digunakan.
            </p>

            <Link
              className="verification-primary reset-link-button"
              to="/forgot-password"
            >
              Minta Link Reset Baru
            </Link>

            <small>
              Jika halaman dimuat ulang, buka kembali
              link reset dari email Anda.
            </small>
          </>
        )}
      </section>
    </main>
  );
}
