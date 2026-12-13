import { useState } from "react";
import { Upload, UserCheck } from "lucide-react";
import { updateAdminProfile } from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import {
  createBaseProfile,
  updateBaseProfile,
  updateProfilePhoto,
} from "../api/profile.api";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/authContext";

export function AdminProfilePage() {
  const { user, profile, restoreSession } = useAuth();
  const baseProfile = profile?.profile || profile;
  const roleProfile = profile?.roleProfile || null;
  const profileKey = `${baseProfile?._id || "no-base"}-${roleProfile?._id || "no-role"}`;

  return (
    <AdminProfileForms
      key={profileKey}
      user={user}
      baseProfile={baseProfile}
      roleProfile={roleProfile}
      restoreSession={restoreSession}
    />
  );
}

function AdminProfileForms({ user, baseProfile, roleProfile, restoreSession }) {
  const hasBaseProfile = Boolean(baseProfile && (baseProfile.phone || baseProfile._id));

  const [phone, setPhone] = useState(baseProfile?.phone || "");
  const [bio, setBio] = useState(baseProfile?.bio || "");
  const [photoFile, setPhotoFile] = useState(null);
  const [baseSaving, setBaseSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  const [department, setDepartment] = useState(roleProfile?.department || "");
  const [responsibilities, setResponsibilities] = useState(
    Array.isArray(roleProfile?.responsibilities)
      ? roleProfile.responsibilities.join(", ")
      : roleProfile?.responsibilities || ""
  );
  const [adminSaving, setAdminSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const handleBaseSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    setBaseSaving(true);
    try {
      if (hasBaseProfile) {
        await updateBaseProfile({ phone: phone.trim(), bio: bio.trim() });
        setFeedback({ type: "success", message: "Base profile updated." });
      } else {
        if (!phone.trim() || !photoFile) {
          setFeedback({
            type: "error",
            message: "Phone number and profile photo are required.",
          });
          setBaseSaving(false);
          return;
        }
        const formData = new FormData();
        formData.append("phone", phone.trim());
        if (bio.trim()) formData.append("bio", bio.trim());
        if (user?.fullname) formData.append("name", user.fullname);
        formData.append("profilePhoto", photoFile);
        await createBaseProfile(formData);
        setFeedback({ type: "success", message: "Base profile created." });
      }
      await restoreSession();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save profile.") });
    } finally {
      setBaseSaving(false);
    }
  };

  const handlePhotoUpload = async () => {
    if (!photoFile) return;
    setPhotoSaving(true);
    try {
      const formData = new FormData();
      formData.append("profilePhoto", photoFile);
      await updateProfilePhoto(formData);
      setFeedback({ type: "success", message: "Profile photo updated." });
      await restoreSession();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update photo.") });
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    setAdminSaving(true);
    try {
      await updateAdminProfile({
        ...(department.trim() ? { department: department.trim() } : {}),
        ...(responsibilities.trim()
          ? {
              responsibilities: responsibilities
                .split(",")
                .map((r) => r.trim())
                .filter(Boolean),
            }
          : {}),
      });
      setFeedback({ type: "success", message: "Admin profile updated." });
      await restoreSession();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update admin profile.") });
    } finally {
      setAdminSaving(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Admin Profile</h1>
          <p className="portal-subtitle">
            Manage your administrator account details, department, and responsibilities.
          </p>
        </div>
        <StatusBadge value={user?.role} labelPrefix="Role" />
      </div>

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="portal-two-col">
        <section className="card">
          <div className="card-header-row">
            <h2>
              <UserCheck size={18} aria-hidden="true" /> Base Profile
            </h2>
          </div>

          <div className="info-grid">
            <div><strong>User ID:</strong> <code>{user?._id || user?.id || "—"}</code></div>
            <div><strong>Name:</strong> {user?.fullname || "—"}</div>
            <div><strong>Username:</strong> @{user?.username || "—"}</div>
            <div><strong>Email:</strong> {user?.email || "—"}</div>
            <div><strong>Admin Type:</strong> {roleProfile?.adminType || user?.role || "—"}</div>
          </div>

          <form onSubmit={handleBaseSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="ap-phone">Phone *</label>
              <input id="ap-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="ap-bio">Biography</label>
              <textarea id="ap-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="ap-photo">Profile Photo {hasBaseProfile ? "(Optional)" : "*"}</label>
              <input id="ap-photo" type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
            </div>
            <div className="actions-row">
              <button type="submit" disabled={baseSaving} className="btn-primary">
                {baseSaving ? "Saving..." : hasBaseProfile ? "Update Base Profile" : "Create Base Profile"}
              </button>
              {hasBaseProfile ? (
                <button type="button" onClick={handlePhotoUpload} disabled={photoSaving || !photoFile} className="btn-secondary">
                  <Upload size={15} /> {photoSaving ? "Uploading..." : "Update Photo"}
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="card">
          <h2>Admin Role Details</h2>
          <form onSubmit={handleAdminSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="ad-dept">Department</label>
              <input
                id="ad-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Platform Governance"
              />
            </div>
            <div className="form-group">
              <label htmlFor="ad-resp">Responsibilities (comma-separated)</label>
              <textarea
                id="ad-resp"
                rows={3}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
                placeholder="Problem Verification, User Moderation, Audits"
              />
            </div>
            <button type="submit" disabled={adminSaving} className="btn-primary">
              {adminSaving ? "Saving..." : "Update Admin Details"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
