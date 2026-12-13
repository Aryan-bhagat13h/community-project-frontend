import { useAuth } from "../context/authContext";

export function RoleDashboard({ title, description }) {
  const { user, profile, logout } = useAuth();

  return (
    <section className="page-container">
      <div className="card">
        <h1>{title}</h1>
        <p className="subtitle">{description}</p>

        <div className="info-grid">
          <div>
            <strong>Full Name:</strong> {user?.fullname || "—"}
          </div>
          <div>
            <strong>Username:</strong> {user?.username || "—"}
          </div>
          <div>
            <strong>Email:</strong> {user?.email || "—"}
          </div>
          <div>
            <strong>Role:</strong> <code>{user?.role || "—"}</code>
          </div>
          <div>
            <strong>Base Profile:</strong>{" "}
            {profile ? "Created" : "Not created yet (GET /profile/me returned 404)"}
          </div>
        </div>

        <div className="actions-row">
          <button type="button" onClick={logout} className="btn-secondary">
            Logout
          </button>
        </div>
      </div>
    </section>
  );
}
