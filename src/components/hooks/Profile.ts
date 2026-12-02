import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import axios from "axios";
import { useProfileStore } from "../../stores/useProfileStore";

export function useProfile() {
  // Zustand
  const username = useProfileStore((state) => state.username);
  const fullname = useProfileStore((state) => state.fullname);
  const email = useProfileStore((state) => state.email);
  const originalEmail = useProfileStore(
    (state) => state.originalEmail
  );
  const pendingEmail = useProfileStore(
    (state) => state.pendingEmail
  );
  const emailVerifiedAt = useProfileStore(
    (state) => state.emailVerifiedAt
  );
  const emailVerificationRequired = useProfileStore(
    (state) => state.emailVerificationRequired
  );
  const profileImage = useProfileStore((state) => state.profileImage);
  const isSaving = useProfileStore((state) => state.isSaving);
  const setUsername = useProfileStore((state) => state.setUsername);
  const setFullname = useProfileStore((state) => state.setFullname);
  const setEmail = useProfileStore((state) => state.setEmail);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const changePassword = useProfileStore((state) => state.changePassword);
  const uploadProfileImage = useProfileStore(
    (state) => state.uploadProfileImage,
  );

  // Local form
  const [currentPassword, setCurrentPassword] =
    useState("");

  const emailActionInProgress = useRef(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [editUsername, setEditUsername] = useState(false);
  const [editFullname, setEditFullname] = useState(false);
  const [editEmail, setEditEmail] = useState(false);
  const [editOldPassword, setEditOldPassword] = useState(false);
  const [editPassword, setEditPassword] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const fullnameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const oldPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);

  // Ambil profil ketika halaman dibuka
  useEffect(() => {
    void fetchProfile().catch((error) => {
      console.error("Gagal mengambil profil:", error);
    });
  }, [fetchProfile]);

  function handleEditFullname() {
    setEditFullname(true);

    setTimeout(() => {
      fullnameRef.current?.focus();
    }, 0);
  }

  function handleEditUsername() {
    setEditUsername(true);
    setTimeout(() => {
      usernameRef.current?.focus();
    }, 0);
  }

  function handleEditEmail() {
    setEditEmail(true);

    setTimeout(() => {
      emailRef.current?.focus();
    }, 0);
  }

  function handleEditOldPassword() {
    setEditOldPassword(true);
    setEditPassword(true);

    setTimeout(() => {
      oldPasswordRef.current?.focus();
    }, 0);
  }

  function handleEditPassword() {
    setEditPassword(true);

    setTimeout(() => {
      newPasswordRef.current?.focus();
    }, 0);
  }

  // Simpan username dan email
  async function handleSaveProfile() {
    if (isSaving || emailActionInProgress.current) return;

    const emailChanged =
      email.trim().toLowerCase() !==
      originalEmail.trim().toLowerCase();

    if (emailChanged && !currentPassword) {
      alert("Masukkan kata sandi untuk mengubah email.");
      return;
    }

    emailActionInProgress.current = true;

    try {
      const message = await updateProfile(
        username,
        email,
        editFullname ? fullname : undefined,
        emailChanged ? currentPassword : undefined,
      );

      setEditUsername(false);
      setEditFullname(false);
      setEditEmail(false);

      alert(message);
    } catch (error) {

      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message ||
            error.response?.data?.error ||
            error.message,
        );
      } else if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Gagal memperbarui profil.");
      }
    } finally {
      setCurrentPassword("");
      emailActionInProgress.current = false;
    }
  }

  async function handlePendingEmailAction(
    action: "resend" | "cancel",
  ) {
    if (isSaving || emailActionInProgress.current) return;

    const current = useProfileStore.getState();

    if (!current.pendingEmail) return;

    if (!currentPassword) {
      alert("Masukkan kata sandi konfirmasi terlebih dahulu.");
      return;
    }

    if (
      action === "cancel" &&
      !window.confirm("Batalkan pengajuan email baru?")
    ) {
      setCurrentPassword("");
      return;
    }

    emailActionInProgress.current = true;

    try {
      const message = await updateProfile(
        current.originalUsername,
        action === "cancel"
          ? current.originalEmail
          : current.pendingEmail,
        undefined,
        currentPassword,
        action === "cancel",
      );

      setEditUsername(false);
      setEditFullname(false);
      setEditEmail(false);

      alert(message);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message ??
            "Permintaan belum berhasil."
        );
      } else if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Permintaan belum berhasil.");
      }
    } finally {
      setCurrentPassword("");
      emailActionInProgress.current = false;
    }
  }

  function handleResendPendingEmail() {
    return handlePendingEmailAction("resend");
  }

  function handleCancelPendingEmail() {
    return handlePendingEmailAction("cancel");
  }

  // Ubah password
  async function handleChangePassword() {
    if (isSaving) return;

    try {
      await changePassword(oldPassword, newPassword);

      setOldPassword("");
      setNewPassword("");
      setCurrentPassword("");
      setEditOldPassword(false);
      setEditPassword(false);

      alert("Password berhasil diperbarui!");
    } catch (error) {
      // Jangan mencetak request yang berisi password.

      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message ||
            error.response?.data?.error ||
            error.message,
        );
      } else if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Gagal mengubah password.");
      }
    }
  }

  // Upload foto profil
  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
        file.type,
      )
    ) {
      alert("Format foto harus JPG, PNG, WEBP, atau AVIF.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran foto maksimal 2MB!");
      event.target.value = "";
      return;
    }

    try {
      await uploadProfileImage(file);
      alert("Foto profil berhasil diperbarui!");
    } catch (error) {
      console.error("Gagal mengubah foto profil:", error);

      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message ||
            error.response?.data?.error ||
            error.message,
        );
      } else if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Gagal mengubah foto profil.");
      }
    } finally {
      event.target.value = "";
    }
  }

  return {
    username,
    fullname,
    email,
    originalEmail,
    pendingEmail,
    emailVerifiedAt,
    emailVerificationRequired,
    currentPassword,
    setCurrentPassword,
    handleResendPendingEmail,
    handleCancelPendingEmail,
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

    setUsername,
    setFullname,
    setEmail,
    setOldPassword,
    setNewPassword,
    handleEditUsername,
    handleEditFullname,
    handleEditEmail,
    handleEditOldPassword,
    handleEditPassword,
    handleSaveProfile,
    handleChangePassword,
    handlePhotoChange,
  };
}
