export function FullName() {
  return (
    <div className="user-name body-large-medium">
      <label htmlFor="fullname" className="body-large-medium">
        Nama Lengkap
      </label>

      <input
        type="text"
        id="fullname"
        name="fullname"
        placeholder="Masukkan nama lengkap"
        autoComplete="name"
        required
        className="body-medium-regular"
      />
    </div>
  );
}
