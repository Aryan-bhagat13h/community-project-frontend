import { Link } from "react-router-dom";
import { StatusBadge } from "./StatusBadge";

export function ProfileCard({
  name = "User",
  subtitle = "",
  bio = "",
  photo = null,
  to = "",
  linkState = undefined,
  onClick = undefined,
  badges = [],
  chips = [],
  maxChips = 4,
  variant = "member",
  actions = null,
}) {
  const initial = String(name || "U").trim().charAt(0).toUpperCase();
  const visibleChips = Array.isArray(chips) ? chips.filter(Boolean).slice(0, maxChips) : [];
  const extraCount = Array.isArray(chips) ? Math.max(0, chips.filter(Boolean).length - maxChips) : 0;

  const titleNode = to ? (
    <Link to={to} state={linkState} className="profile-card-name">
      {name}
    </Link>
  ) : onClick ? (
    <button type="button" onClick={onClick} className="profile-card-name-btn">
      {name}
    </button>
  ) : (
    <span className="profile-card-name">{name}</span>
  );

  return (
    <article
      className={`profile-card-item ${variant === "mentor" ? "profile-card-mentor" : ""}`}
    >
      <div className="profile-card-main">
        <div
          className={`profile-avatar-lg ${variant === "mentor" ? "is-mentor" : ""}`}
          aria-hidden="true"
        >
          {photo ? (
            <img src={photo} alt="" className="profile-avatar-img" />
          ) : (
            <span>{initial}</span>
          )}
        </div>

        <div className="profile-card-body">
          <div className="profile-card-head">
            {titleNode}
            {Array.isArray(badges) && badges.length > 0 ? (
              <div className="badge-row">
                {badges.map((b, i) =>
                  typeof b === "string" ? (
                    <StatusBadge key={`${b}-${i}`} value={b} />
                  ) : (
                    <span
                      key={`${b.label}-${i}`}
                      className={`badge badge-${b.tone || "accent"}`}
                    >
                      {b.label}
                    </span>
                  )
                )}
              </div>
            ) : null}
          </div>

          {subtitle ? <p className="profile-card-sub">{subtitle}</p> : null}
          {bio ? <p className="profile-card-bio">{bio}</p> : null}

          {visibleChips.length > 0 ? (
            <div className="tech-list" style={{ marginTop: "0.4rem" }}>
              {visibleChips.map((chip) => (
                <span key={chip} className="tech-chip">
                  {chip}
                </span>
              ))}
              {extraCount > 0 ? (
                <span className="tech-chip">+{extraCount} more</span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {actions ? <div className="profile-card-actions">{actions}</div> : null}
    </article>
  );
}
