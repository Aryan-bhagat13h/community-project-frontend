import { useState } from "react";
import { Upload, UserCheck } from "lucide-react";
import { getApiErrorMessage } from "../api/axios";
import {
  createBaseProfile,
  createStudentProfile,
  updateBaseProfile,
  updateProfilePhoto,
  updateStudentProfile,
} from "../api/profile.api";
import { useAuth } from "../context/authContext";

export function StudentProfilePage() {
  const { user, profile, restoreSession } = useAuth();

  const baseProfile = profile?.profile || profile;
  const roleProfile = profile?.roleProfile || null;
  const profileKey = `${baseProfile?._id || "no-base"}-${roleProfile?._id || "no-role"}`;

  return (
    <StudentProfileForms
      key={profileKey}
      user={user}
      baseProfile={baseProfile}
      roleProfile={roleProfile}
      restoreSession={restoreSession}
    />
  );
}

function StudentProfileForms({ user, baseProfile, roleProfile, restoreSession }) {
  const hasBaseProfile = Boolean(baseProfile && (baseProfile.phone || baseProfile._id));
  const hasStudentProfile = Boolean(
    roleProfile && (roleProfile.college || roleProfile.collegeName || roleProfile._id)
  );

  const [phone, setPhone] = useState(baseProfile?.phone || "");
  const [bio, setBio] = useState(baseProfile?.bio || "");
  const [photoFile, setPhotoFile] = useState(null);
  const [baseSaving, setBaseSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  const [studentId, setStudentId] = useState(roleProfile?.studentId || "");
  const [college, setCollege] = useState(
    roleProfile?.college || roleProfile?.collegeName || ""
  );
  const [department, setDepartment] = useState(roleProfile?.department || "");
  const [degree, setDegree] = useState(roleProfile?.degree || "");
  const [course, setCourse] = useState(roleProfile?.course || "");
  const [yearOfStudy, setYearOfStudy] = useState(roleProfile?.yearOfStudy ?? "");
  const [skillsText, setSkillsText] = useState(
    Array.isArray(roleProfile?.skills)
      ? roleProfile.skills.join(", ")
      : roleProfile?.skills || ""
  );
  const [interestsText, setInterestsText] = useState(
    Array.isArray(roleProfile?.interests)
      ? roleProfile.interests.join(", ")
      : roleProfile?.interests || ""
  );
  const [studentSaving, setStudentSaving] = useState(false);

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
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save profile.") });
    } finally {
      setBaseSaving(false);
    }
  };

  const handlePhotoUpload = async () => {
    if (!photoFile) {
      setFeedback({ type: "error", message: "Please select a photo file first." });
      return;
    }
    setFeedback({ type: "", message: "" });
    setPhotoSaving(true);
    try {
      const formData = new FormData();
      formData.append("profilePhoto", photoFile);
      await updateProfilePhoto(formData);
      setFeedback({ type: "success", message: "Profile photo updated." });
      await restoreSession();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to update profile photo."),
      });
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    if (!hasBaseProfile) {
      setFeedback({
        type: "error",
        message: "Please create your Base Profile first (with phone and profile photo).",
      });
      return;
    }

    if (!college.trim() || !department.trim() || !degree.trim()) {
      setFeedback({
        type: "error",
        message: "College, department, and degree are required.",
      });
      return;
    }

    setStudentSaving(true);
    try {
      const payload = {
        college: college.trim(),
        department: department.trim(),
        degree: degree.trim(),
        ...(studentId.trim() ? { studentId: studentId.trim() } : {}),
        ...(course.trim() ? { course: course.trim() } : {}),
        ...(yearOfStudy !== "" ? { yearOfStudy: String(yearOfStudy).trim() } : {}),
        skills: parseCommaList(skillsText),
        interests: parseCommaList(interestsText),
      };

      if (hasStudentProfile) {
        await updateStudentProfile(payload);
        setFeedback({ type: "success", message: "Student profile updated." });
      } else {
        await createStudentProfile(payload);
        setFeedback({ type: "success", message: "Student profile created." });
      }
      await restoreSession();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to save student profile."),
      });
    } finally {
      setStudentSaving(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Student Profile</h1>
          <p className="portal-subtitle">
            Manage your account contact info, biography, academic details, skills, and interests.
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
        {/* Account & Base Profile */}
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
              <label htmlFor="prof-phone">Phone *</label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-bio">Biography</label>
              <textarea
                id="prof-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell teams and mentors about your background..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-photo">
                Profile Photo {hasBaseProfile ? "(Optional update)" : "* (Max 5 MB)"}
              </label>
              <input
                id="prof-photo"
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

        {/* Academic & Skills Profile */}
        <section className="card">
          <div className="card-header-row">
            <h2>Academic &amp; Skills Profile</h2>
          </div>

          {!hasBaseProfile ? (
            <div className="alert alert-error">
              Create your Base Profile first before creating your Student Profile.
            </div>
          ) : null}

          <form onSubmit={handleStudentSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="stu-college">College / Institution Name *</label>
              <input
                id="stu-college"
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="e.g. National Institute of Technology"
                required
              />
            </div>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="stu-dept">Department *</label>
                <input
                  id="stu-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Computer Science"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="stu-degree">Degree *</label>
                <input
                  id="stu-degree"
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g. B.Tech"
                  required
                />
              </div>
            </div>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="stu-id">Student ID</label>
                <input
                  id="stu-id"
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="form-group">
                <label htmlFor="stu-year">Year of Study</label>
                <input
                  id="stu-year"
                  type="text"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                  placeholder="e.g. 3"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="stu-course">Course / Specialization</label>
              <input
                id="stu-course"
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g. Software Engineering"
              />
            </div>

            <div className="form-group">
              <label htmlFor="stu-skills">Skills (comma-separated)</label>
              <input
                id="stu-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, Node.js, IoT, Data Analysis"
              />
            </div>

            <div className="form-group">
              <label htmlFor="stu-interests">Interests (comma-separated)</label>
              <input
                id="stu-interests"
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Clean Water, Civic Tech, Accessibility"
              />
            </div>

            <button type="submit" disabled={studentSaving} className="btn-primary">
              {studentSaving
                ? "Saving..."
                : hasStudentProfile
                  ? "Update Student Profile"
                  : "Create Student Profile"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
