import { NavLink } from "react-router";

export function NewAccount() {
  return (
    <div className="account body-medium-regular">
      <span>
        Belum punya akun?{" "}
        <NavLink to="/register" className="body-medium-medium">
          Daftar
        </NavLink>
      </span>
      <NavLink to="/forgot-password">Lupa kata sandi?</NavLink>
    </div>
  );
}
