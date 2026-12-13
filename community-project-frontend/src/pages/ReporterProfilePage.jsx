import { useState } from "react";
import { Upload, UserCheck } from "lucide-react";
import { getApiErrorMessage } from "../api/axios";
import {
  createBaseProfile,
  createReporterProfile,
  updateBaseProfile,
  updateProfilePhoto,
  updateReporterProfile,
} from "../api/profile.api";
import { useAuth } from "../context/authContext";

export function ReporterProfilePage() {
  const { user, profile, restoreSession } = useAuth();

  const baseProfile = profile?.profile || profile;
  const roleProfile = profile?.roleProfile || null;
  const profileKey = `${baseProfile?._id || "no-base"}-${roleProfile?._id || "no-role"}`;

  return (
    <ReporterProfileForms
      key={profileKey}
      user={user}
      baseProfile={baseProfile}
      roleProfile={roleProfile}
      restoreSession={restoreSession}
    />
  );
}

function ReporterProfileForms({ user, baseProfile, roleProfile, restoreSession }) {
  const hasBaseProfile = Boolean(baseProfile && (baseProfile.phone || baseProfile._id));
  const hasReporterProfile = Boolean(
    roleProfile && (roleProfile.reporterType || roleProfile._id)
  );

  const [phone, setPhone] = useState(baseProfile?.phone || "");
  const [bio, setBio] = useState(baseProfile?.bio || "");
  const [photoFile, setPhotoFile] = useState(null);
  const [baseSaving, setBaseSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  const [reporterType, setReporterType] = useState(roleProfile?.reporterType || "citizen");
  const [organizationName, setOrganizationName] = useState(
    roleProfile?.organizationName || ""
  );
  const [contactPerson, setContactPerson] = useState(roleProfile?.contactPerson || "");
  const [repSaving, setRepSaving] = useState(false);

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
            message: "Phone number and profile photo are required to create your base profile.",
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
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save base profile.") });
    } finally {
      setBaseSaving(false);
    }
  };

  const handlePhotoUpload = async () => {
    if (!photoFile) return;
    setFeedback({ type: "", message: "" });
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

  const handleReporterSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    if (!hasBaseProfile) {
      setFeedback({
        type: "error",
        message: "Please create your Base Profile first.",
      });
      return;
    }
    if (!reporterType.trim()) {
      setFeedback({ type: "error", message: "Reporter type is required." });
      return;
    }
    setRepSaving(true);
    try {
      const payload = {
        reporterType: reporterType.trim(),
        ...(organizationName.trim() ? { organizationName: organizationName.trim() } : {}),
        ...(contactPerson.trim() ? { contactPerson: contactPerson.trim() } : {}),
      };
      if (hasReporterProfile) {
        await updateReporterProfile(payload);
        setFeedback({ type: "success", message: "Reporter profile updated." });
      } else {
        await createReporterProfile(payload);
        setFeedback({ type: "success", message: "Reporter profile created." });
      }
      await restoreSession();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to save reporter profile."),
      });
    } finally {
      setRepSaving(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Reporter Profile</h1>
          <p className="portal-subtitle">
            Manage your contact information, reporter type, and organization details.
          </p>
        </div>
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
            <div>
              <strong>User ID:</strong> <code>{user?._id || user?.id || "—"}</code>
            </div>
            <div>
              <strong>Name:</strong> {user?.fullname || "—"}
            </div>
            <div>
              <strong>Username:</strong> @{user?.username || "—"}
            </div>
            <div>
              <strong>Email:</strong> {user?.email || "—"}
            </div>
          </div>

          <form onSubmit={handleBaseSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="rp-phone">Phone *</label>
              <input
                id="rp-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="rp-bio">Biography</label>
              <textarea
                id="rp-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about your community or organization..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="rp-photo">
                Profile Photo {hasBaseProfile ? "(Optional update)" : "* (Max 5 MB)"}
              </label>
              <input
                id="rp-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              />
            </div>

            <div className="actions-row">
              <button type="submit" disabled={baseSaving} className="btn-primary">
                {baseSaving
                  ? "Saving..."
                  : hasBaseProfile
                    ? "Update Base Profile"
                    : "Create Base Profile"}
              </button>
              {hasBaseProfile ? (
                <button
                  type="button"
                  onClick={handlePhotoUpload}
                  disabled={photoSaving || !photoFile}
                  className="btn-secondary"
                >
                  <Upload size={15} aria-hidden="true" />
                  {photoSaving ? "Uploading..." : "Update Photo"}
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-header-row">
            <h2>Reporter Details</h2>
          </div>

          {!hasBaseProfile ? (
            <div className="alert alert-error">
              Create your Base Profile first before creating your Reporter Profile.
            </div>
          ) : null}

          <form onSubmit={handleReporterSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="rep-type">Reporter Type *</label>
              <select
                id="rep-type"
                value={reporterType}
                onChange={(e) => setReporterType(e.target.value)}
                className="filter-select"
                required
              >
                <option value="citizen">Citizen / Individual</option>
                <option value="ngo">NGO / Non-Profit</option>
                <option value="municipality">Municipality / Government</option>
                <option value="organization">Organization / Business</option>
                <option value="community_leader">Community Leader</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="rep-org">Organization Name (Optional)</label>
              <input
                id="rep-org"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g. Green Ward Residents Association"
              />
            </div>

            <div className="form-group">
              <label htmlFor="rep-contact">Contact Person (Optional)</label>
              <input
                id="rep-contact"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Primary point of contact"
              />
            </div>

            <button type="submit" disabled={repSaving} className="btn-primary">
              {repSaving
                ? "Saving..."
                : hasReporterProfile
                  ? "Update Reporter Profile"
                  : "Create Reporter Profile"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
