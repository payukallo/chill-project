import { create } from "zustand";
import axios from "axios";
import { api } from "../components/utils/axiosApi";
import ProfileImg from "../assets/logo/profile.png";

interface IProfileStore {
  userId: number | null;
  username: string;
  fullname: string;
  email: string;
  originalUsername: string;
  originalFullname: string;
  originalEmail: string;
  pendingEmail: string | null;
  emailVerifiedAt: string | null;
  emailVerificationRequired: boolean;
  profileImage: string;
  isSaving: boolean;

  setUsername: (username: string) => void;
  setFullname: (fullname: string) => void;
  setEmail: (email: string) => void;
  fetchProfile: () => Promise<void>;
  updateProfile: (
    username: string,
    email: string,
    fullname?: string,
    currentPassword?: string,
    cancelPendingEmail?: boolean,
  ) => Promise<string>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  uploadProfileImage: (file: File) => Promise<void>;
}

interface IProfileResponse {
  status: string;
  message?: string;
  emailSent?: boolean;
  pendingEmailVerification?: boolean;
  requiresLogin?: boolean;
  user: {
    id: number;
    username: string;
    fullname: string | null;
    email: string;
    avatar_url: string | null;
    role: "admin" | "user";
    created_at: string;
    pending_email?: string | null;
    email_verified_at?: string | null;
    email_verification_required?: number;
  };
}

interface IAvatarResponse {
  status: string;
  message: string;
  avatar_url: string;
}

// Avatar R2 menggunakan UUID baru setiap penggantian foto.
// Avatar legacy tetap menggunakan cache busting.
function formatAvatarUrl(avatarUrl: string): string {
  try {
    const url = new URL(avatarUrl);

    if (
      url.protocol === "https:" &&
      /^\/images\/avatars\/[1-9]\d*\/[0-9a-f-]{36}\.webp$/.test(url.pathname) &&
      !url.search
    ) {
      return avatarUrl;
    }

    url.searchParams.set("t", String(Date.now()));
    return url.toString();
  } catch {
    return avatarUrl;
  }
}

export const useProfileStore = create<IProfileStore>((set, get) => ({
  userId: null,
  username: "",
  fullname: "",
  email: "",
  originalUsername: "",
  originalFullname: "",
  originalEmail: "",
  pendingEmail: null,
  emailVerifiedAt: null,
  emailVerificationRequired: false,
  profileImage: ProfileImg,
  isSaving: false,

  setUsername: (username) => set({ username }),
  setFullname: (fullname) => set({ fullname }),
  setEmail: (email) => set({ email }),

  // =========================
  // READ PROFILE
  // =========================

  fetchProfile: async () => {
    try {
      const response = await api.get<IProfileResponse>("/users/profile");

      const user = response.data.user;

      if (!user) {
        throw new Error("Data profil tidak ditemukan.");
      }

      set({
        userId: user.id,
        username: user.username,
        fullname: user.fullname ?? "",
        email: user.email,
        originalUsername: user.username,
        originalFullname: user.fullname ?? "",
        originalEmail: user.email,
        pendingEmail: user.pending_email ?? null,
        emailVerifiedAt: user.email_verified_at ?? null,
        emailVerificationRequired:
          Number(user.email_verification_required) === 1,
        profileImage: user.avatar_url
          ? formatAvatarUrl(user.avatar_url)
          : ProfileImg,
      });
    } catch (error) {
      console.error("Gagal mengambil profil:", error);
      throw error;
    }
  },

  // =========================
  // UPDATE PROFILE
  // =========================

  updateProfile: async (
    username,
    email,
    fullname,
    currentPassword,
    cancelPendingEmail = false,
  ) => {
    const { userId, originalEmail, isSaving } = get();

    if (isSaving) {
      throw new Error("Proses penyimpanan masih berlangsung.");
    }

    if (userId === null) {
      throw new Error("Pengguna belum login.");
    }

    const newUsername = username.trim().toLowerCase();
    const newEmail = email.trim().toLowerCase();

    const newFullname = fullname?.trim();

    if (
      fullname !== undefined &&
      (
        !newFullname ||
        Array.from(newFullname).length > 100 ||
        /[\u0000-\u001f\u007f-\u009f]/u.test(fullname)
      )
    ) {
      throw new Error(
        "Nama lengkap wajib diisi, maksimal 100 karakter."
      );
    }

    if (!newUsername || !newEmail) {
      throw new Error("Username dan email wajib diisi.");
    }

    if (
      newUsername.length < 3 ||
      newUsername.length > 50 ||
      newUsername.includes("@")
    ) {
      throw new Error(
        "Username harus 3-50 karakter dan tidak mengandung @."
      );
    }

    if (
      newEmail.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)
    ) {
      throw new Error("Format email tidak valid.");
    }

    if (
      (
        newEmail !== originalEmail.trim().toLowerCase() ||
        cancelPendingEmail
      ) &&
      !currentPassword
    ) {
      throw new Error(
        "Konfirmasi kata sandi diperlukan."
      );
    }

    try {
      set({ isSaving: true });

      const response = await api.patch<IProfileResponse>("/users/profile", {
        username: newUsername,
        email: newEmail,
        ...(newFullname !== undefined
          ? { fullname: newFullname }
          : {}),
        ...(currentPassword !== undefined
          ? { currentPassword }
          : {}),
        ...(cancelPendingEmail
          ? { cancelPendingEmail: true }
          : {}),
      });

      const updatedUser = response.data.user;

      if (!updatedUser) {
        throw new Error("Respons profil tidak valid.");
      }

      set({
        username: updatedUser.username,
        fullname: updatedUser.fullname ?? "",
        email: updatedUser.email,
        originalUsername: updatedUser.username,
        originalFullname: updatedUser.fullname ?? "",
        originalEmail: updatedUser.email,
        pendingEmail: updatedUser.pending_email ?? null,
        emailVerifiedAt:
          updatedUser.email_verified_at ?? null,
        emailVerificationRequired:
          Number(updatedUser.email_verification_required) === 1,
      });

      return response.data.message ??
        "Profil berhasil diperbarui.";
    } finally {
      set({ isSaving: false });
    }
  },

  // =========================
  // CHANGE PASSWORD
  // =========================

  changePassword: async (oldPassword, newPassword) => {
    if (get().isSaving) {
      throw new Error("Proses penyimpanan masih berlangsung.");
    }

    if (!oldPassword || !newPassword) {
      throw new Error("Password lama dan password baru wajib diisi.");
    }

    if (
      newPassword.length < 8 ||
      new TextEncoder().encode(newPassword).length > 72
    ) {
      throw new Error(
        "Password baru minimal 8 karakter dan maksimal 72 bytes."
      );
    }

    if (!/[A-Z]/.test(newPassword)) {
      throw new Error("Kata sandi harus memiliki minimal 1 huruf besar!");
    }

    if (!/[a-z]/.test(newPassword)) {
      throw new Error("Kata sandi harus memiliki minimal 1 huruf kecil!");
    }

    if (!/[0-9]/.test(newPassword)) {
      throw new Error("Kata sandi harus memiliki minimal 1 angka!");
    }

    if (!/[^A-Za-z0-9\s]/.test(newPassword)) {
      throw new Error(
        "Kata sandi harus memiliki minimal 1 simbol, seperti @, #, !, atau $!",
      );
    }

    try {
      set({ isSaving: true });

      await api.patch("/users/change-password", {
        oldPassword,
        newPassword,
      });

      // Backend membatalkan pending email
      // secara atomik ketika password berubah.
      set({ pendingEmail: null });

    } finally {
      set({ isSaving: false });
    }
  },

  // =========================
  // UPLOAD PROFILE IMAGE
  // =========================

  uploadProfileImage: async (file) => {
    if (get().isSaving) {
      throw new Error("Proses penyimpanan masih berlangsung.");
    }

    try {
      const userId = get().userId;

      if (userId === null) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const formData = new FormData();

      formData.append("avatar", file);

      set({ isSaving: true });

      const response = await api.patch<IAvatarResponse>(
        "/users/profile/avatar",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      const avatarUrl = response.data.avatar_url;

      set({
        profileImage: formatAvatarUrl(avatarUrl),
      });
    } catch (error) {
      console.error("Gagal mengubah foto profil:", error);

      if (axios.isAxiosError(error)) {
        console.error("Detail Axios:", error.response?.data);
      }

      throw error;
    } finally {
      set({ isSaving: false });
    }
  },
}));
