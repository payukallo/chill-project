import "../assets/styles/profileEmailVerification.css";
import { useState } from "react";
import type { ChangeEvent, RefObject } from "react";
import { Eye, EyeOff } from "lucide-react";

export interface IUserUpdateContainer {
  username: string;
  fullname: string;
  email: string;
  originalEmail: string;
  pendingEmail: string | null;
  emailVerifiedAt: string | null;
  emailVerificationRequired: boolean;
  currentPassword: string;
  onCurrentPasswordChange: (value: string) => void;
  onResendPendingEmail: () => void;
  onCancelPendingEmail: () => void;
  oldPassword: string;
  newPassword: string;
  profileImage: string;

  editUsername: boolean;
  editFullname: boolean;
  editEmail: boolean;
  editOldPassword: boolean;
  editPassword: boolean;
  isSaving: boolean;

  usernameRef: RefObject<HTMLInputElement | null>;
  fullnameRef: RefObject<HTMLInputElement | null>;
  emailRef: RefObject<HTMLInputElement | null>;
  oldPasswordRef: RefObject<HTMLInputElement | null>;
  newPasswordRef: RefObject<HTMLInputElement | null>;

  onPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUsernameChange: (value: string) => void;
  onFullnameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onOldPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;

  onEditUsername: () => void;
  onEditFullname: () => void;
  onEditEmail: () => void;
  onEditOldPassword: () => void;
  onEditPassword: () => void;
  onSaveProfile: () => void;
  onChangePassword: () => void;
}

export function UserUpdateContainer({
  username,
  fullname,
  email,
  originalEmail,
  pendingEmail,
  emailVerifiedAt,
  emailVerificationRequired,
  currentPassword,
  onCurrentPasswordChange,
  onResendPendingEmail,
  onCancelPendingEmail,
  oldPassword,
  newPassword,
  profileImage,
  editUsername,
  editFullname,
  editEmail,
  editOldPassword,
  editPassword,
  isSaving,
  usernameRef,
  fullnameRef,
  emailRef,
  oldPasswordRef,
  newPasswordRef,
  onPhotoChange,
  onUsernameChange,
  onFullnameChange,
  onEmailChange,
  onOldPasswordChange,
  onNewPasswordChange,
  onEditUsername,
  onEditFullname,
  onEditEmail,
  onEditOldPassword,
  onEditPassword,
  onSaveProfile,
  onChangePassword,
}: IUserUpdateContainer) {
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);

  const emailChanged =
    email.trim().toLowerCase() !== originalEmail.trim().toLowerCase();

  return (
    <div className="user-update">
      <span className="heading-3">Profil Saya</span>

      <div className="user-data body-medium-semiBold">
        {/* FOTO PROFIL */}
        <div className="user-img">
          <img src={profileImage} alt="Foto profil" />

          <div className="img-input">
            <label htmlFor="upload-photo" className="upload-photo">
              Ubah Foto
            </label>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={isSaving}
              id="upload-photo"
              onChange={onPhotoChange}
              hidden
            />

            <span className="body-small-regular">&#128196; Maksimal 2MB</span>
          </div>
        </div>

        {/* FULLNAME */}
        <div className="input-profile">
          <div>
            <label htmlFor="profile-fullname">Nama Lengkap</label>

            <input
              ref={fullnameRef}
              type="text"
              name="fullname"
              id="profile-fullname"
              value={fullname}
              placeholder="Masukkan nama lengkap"
              autoComplete="name"
              readOnly={!editFullname}
              onChange={(e) => onFullnameChange(e.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={onEditFullname}
            title="Edit nama lengkap"
            disabled={isSaving}
          >
            &#128393;
          </button>
        </div>

        {/* USERNAME */}
        <div className="input-profile">
          <div>
            <label htmlFor="username">Nama Pengguna</label>

            <input
              ref={usernameRef}
              type="text"
              name="username"
              id="username"
              value={username}
              readOnly={!editUsername}
              onChange={(e) => onUsernameChange(e.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={onEditUsername}
            title="Edit nama pengguna"
          >
            &#128393;
          </button>
        </div>

        {/* EMAIL */}
        <div className="input-profile profile-email">
          <div className="profile-email-wrapper">
            <div>
              <label htmlFor="email">Email</label>

              <input
                ref={emailRef}
                type="email"
                name="email"
                id="email"
                value={email}
                readOnly={!editEmail}
                onChange={(e) => onEmailChange(e.target.value)}
              />
            </div>

            <button type="button" onClick={onEditEmail} title="Edit email">
              &#128393;
            </button>
          </div>
          {originalEmail && (
            <div className="profile-email-verification">
              <span className="profile-email-status">
                {emailVerifiedAt
                  ? "Email terverifikasi"
                  : emailVerificationRequired
                    ? "Email belum terverifikasi"
                    : "Email aktif"}
              </span>

              {pendingEmail && (
                <div className="profile-pending-email" role="status">
                  <strong>Menunggu verifikasi email baru</strong>

                  <span className="profile-pending-address">
                    {pendingEmail}
                  </span>

                  <small>
                    Email lama tetap aktif sampai email baru berhasil
                    diverifikasi.
                  </small>
                </div>
              )}

              {(emailChanged || pendingEmail) && (
                <div className="profile-confirm-email">
                  <label htmlFor="email-current-password">
                    Konfirmasi Kata Sandi
                  </label>

                  <div className="profile-password-wrapper">
                    <input
                      id="email-current-password"
                      type={showCurrentPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Masukkan kata sandi saat ini"
                      value={currentPassword}
                      disabled={isSaving}
                      onChange={(event) =>
                        onCurrentPasswordChange(event.target.value)
                      }
                    />

                    <button
                      className="profile-password-toggle"
                      type="button"
                      onClick={() =>
                        setShowCurrentPassword((previous) => !previous)
                      }
                      aria-label={
                        showCurrentPassword
                          ? "Sembunyikan kata sandi konfirmasi"
                          : "Tampilkan kata sandi konfirmasi"
                      }
                      aria-pressed={showCurrentPassword}
                    >
                      {showCurrentPassword ? (
                        <Eye size={20} />
                      ) : (
                        <EyeOff size={20} />
                      )}
                    </button>
                  </div>

                  {emailChanged && (
                    <small>Email baru akan aktif setelah diverifikasi.</small>
                  )}
                </div>
              )}

              {pendingEmail && !emailChanged && (
                <div className="profile-pending-actions">
                  <button
                    type="button"
                    onClick={onResendPendingEmail}
                    disabled={isSaving || !currentPassword}
                  >
                    Kirim Ulang
                  </button>

                  <button
                    type="button"
                    className="profile-cancel-email"
                    onClick={onCancelPendingEmail}
                    disabled={isSaving || !currentPassword}
                  >
                    Batalkan
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PASSWORD LAMA */}
        <div className="input-profile">
          <div>
            <label htmlFor="old-password">Kata Sandi Lama</label>

            <div className="profile-password-wrapper">
              <input
                ref={oldPasswordRef}
                type={showOldPassword ? "text" : "password"}
                name="oldPassword"
                id="old-password"
                value={oldPassword}
                placeholder="Masukkan kata sandi lama"
                readOnly={!editOldPassword}
                onChange={(e) => onOldPasswordChange(e.target.value)}
              />

              <button
                type="button"
                className="profile-password-toggle"
                onClick={() => setShowOldPassword((prev) => !prev)}
                aria-label={
                  showOldPassword
                    ? "Sembunyikan kata sandi lama"
                    : "Tampilkan kata sandi lama"
                }
                aria-pressed={showOldPassword}
              >
                {showOldPassword ? <Eye size={20} /> : <EyeOff size={20} />}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditOldPassword}
            title="Edit kata sandi lama"
          >
            &#128393;
          </button>
        </div>

        {/* PASSWORD BARU */}
        <div className="input-profile">
          <div>
            <label htmlFor="new-password">Kata Sandi Baru</label>

            <div className="profile-password-wrapper">
              <input
                ref={newPasswordRef}
                type={showNewPassword ? "text" : "password"}
                name="newPassword"
                id="new-password"
                value={newPassword}
                placeholder="Masukkan kata sandi baru"
                readOnly={!editPassword}
                onChange={(e) => onNewPasswordChange(e.target.value)}
              />

              <button
                type="button"
                className="profile-password-toggle"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={
                  showNewPassword
                    ? "Sembunyikan kata sandi baru"
                    : "Tampilkan kata sandi baru"
                }
                aria-pressed={showNewPassword}
              >
                {showNewPassword ? <Eye size={20} /> : <EyeOff size={20} />}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditPassword}
            title="Ubah kata sandi"
          >
            &#128393;
          </button>
        </div>
      </div>

      {/* TOMBOL SIMPAN */}
      <div className="save-button">
        <button
          className="user-update-btn body-medium-bold"
          type="button"
          onClick={onSaveProfile}
          disabled={isSaving}
        >
          {isSaving ? "Menyimpan..." : "Simpan Profil"}
        </button>

        <button
          className="user-update-btn body-medium-bold"
          type="button"
          onClick={onChangePassword}
          disabled={isSaving}
        >
          {isSaving ? "Menyimpan..." : "Ubah Kata Sandi"}
        </button>
      </div>
    </div>
  );
}
