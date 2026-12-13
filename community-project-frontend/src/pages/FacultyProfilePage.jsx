import { useState } from "react";
import { Upload, UserCheck } from "lucide-react";
import { getApiErrorMessage } from "../api/axios";
import {
  createBaseProfile,
  createFacultyProfile,
  updateBaseProfile,
  updateFacultyProfile,
  updateProfilePhoto,
} from "../api/profile.api";
import { useAuth } from "../context/authContext";

export function FacultyProfilePage() {
  const { user, profile, restoreSession } = useAuth();

  const baseProfile = profile?.profile || profile;
  const roleProfile = profile?.roleProfile || null;
  const profileKey = `${baseProfile?._id || "no-base"}-${roleProfile?._id || "no-role"}`;

  return (
    <FacultyProfileForms
      key={profileKey}
      user={user}
      baseProfile={baseProfile}
      roleProfile={roleProfile}
      restoreSession={restoreSession}
    />
  );
}

function FacultyProfileForms({ user, baseProfile, roleProfile, restoreSession }) {
  const hasBaseProfile = Boolean(baseProfile && (baseProfile.phone || baseProfile._id));
  const hasFacultyProfile = Boolean(
    roleProfile && (roleProfile.institution || roleProfile._id)
  );

  const [phone, setPhone] = useState(baseProfile?.phone || "");
  const [bio, setBio] = useState(baseProfile?.bio || "");
  const [photoFile, setPhotoFile] = useState(null);
  const [baseSaving, setBaseSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  const [facultyId, setFacultyId] = useState(roleProfile?.facultyId || "");
  const [institution, setInstitution] = useState(roleProfile?.institution || "");
  const [department, setDepartment] = useState(roleProfile?.department || "");
  const [designation, setDesignation] = useState(roleProfile?.designation || "");
  const [expertiseText, setExpertiseText] = useState(
    Array.isArray(roleProfile?.expertise)
      ? roleProfile.expertise.join(", ")
      : roleProfile?.expertise || ""
  );
  const [mentorshipAreasText, setMentorshipAreasText] = useState(
    Array.isArray(roleProfile?.mentorshipAreas)
      ? roleProfile.mentorshipAreas.join(", ")
      : roleProfile?.mentorshipAreas || ""
  );
  const [facultySaving, setFacultySaving] = useState(false);

  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const parseCommaList = (text) =>
    text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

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

  const handleFacultySubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    if (!hasBaseProfile) {
      setFeedback({
        type: "error",
        message: "Please create your Base Profile first.",
      });
      return;
    }
    if (!institution.trim()) {
      setFeedback({ type: "error", message: "Institution is required." });
      return;
    }
    setFacultySaving(true);
    try {
      const payload = {
        institution: institution.trim(),
        ...(facultyId.trim() ? { facultyId: facultyId.trim() } : {}),
        ...(department.trim() ? { department: department.trim() } : {}),
        ...(designation.trim() ? { designation: designation.trim() } : {}),
        expertise: parseCommaList(expertiseText),
        mentorshipAreas: parseCommaList(mentorshipAreasText),
      };
      if (hasFacultyProfile) {
        await updateFacultyProfile(payload);
        setFeedback({ type: "success", message: "Faculty profile updated." });
      } else {
        await createFacultyProfile(payload);
        setFeedback({ type: "success", message: "Faculty profile created." });
      }
      await restoreSession();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save faculty profile.") });
    } finally {
      setFacultySaving(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Faculty Profile</h1>
          <p className="portal-subtitle">
            Manage your contact information, biography, academic position, expertise, and mentorship areas.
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
              <label htmlFor="fp-phone">Phone *</label>
              <input
                id="fp-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="fp-bio">Biography</label>
              <textarea
                id="fp-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your research and mentorship background..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="fp-photo">
                Profile Photo {hasBaseProfile ? "(Optional update)" : "* (Max 5 MB)"}
              </label>
              <input
                id="fp-photo"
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
            <h2>Academic &amp; Mentorship Profile</h2>
          </div>

          {!hasBaseProfile ? (
            <div className="alert alert-error">
              Create your Base Profile first before creating your Faculty Profile.
            </div>
          ) : null}

          <form onSubmit={handleFacultySubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="fac-inst">Institution *</label>
              <input
                id="fac-inst"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g. National Institute of Technology"
                required
              />
            </div>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="fac-id">Faculty ID</label>
                <input
                  id="fac-id"
                  value={facultyId}
                  onChange={(e) => setFacultyId(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="form-group">
                <label htmlFor="fac-desig">Designation</label>
                <input
                  id="fac-desig"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g. Associate Professor"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="fac-dept">Department</label>
              <input
                id="fac-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Computer Science"
              />
            </div>

            <div className="form-group">
              <label htmlFor="fac-exp">Expertise / Skills (comma-separated)</label>
              <input
                id="fac-exp"
                value={expertiseText}
                onChange={(e) => setExpertiseText(e.target.value)}
                placeholder="Distributed Systems, IoT, Machine Learning"
              />
            </div>

            <div className="form-group">
              <label htmlFor="fac-areas">Mentorship Areas / Interests (comma-separated)</label>
              <input
                id="fac-areas"
                value={mentorshipAreasText}
                onChange={(e) => setMentorshipAreasText(e.target.value)}
                placeholder="Civic Tech, Clean Energy, Healthcare"
              />
            </div>

            <button type="submit" disabled={facultySaving} className="btn-primary">
              {facultySaving
                ? "Saving..."
                : hasFacultyProfile
                  ? "Update Faculty Profile"
                  : "Create Faculty Profile"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
