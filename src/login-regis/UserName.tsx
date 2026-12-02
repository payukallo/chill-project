interface IUserName {
  autoComplete: string;
  allowEmail?: boolean;
}

export function UserName({
  autoComplete,
  allowEmail = false,
}: IUserName) {
  return (
    <div className="user-name body-large-medium">
      <label htmlFor="username">
        {allowEmail ? "Username atau Email" : "Username"}
      </label>
      <input
        className="body-medium-regular"
        id="username"
        type="text"
        name="username"
        placeholder={
          allowEmail
            ? "Masukkan username atau email"
            : "Masukkan username"
        }
        required
        autoComplete={autoComplete}
      />
    </div>
  );
}
