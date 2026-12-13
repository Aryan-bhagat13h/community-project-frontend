import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { createProblem } from "../api/problems.api";

const STEPS = [
  "Basic Information",
  "Problem Context",
  "Supporting Media",
  "Review & Submit",
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const AFFECTED_GROUP_OPTIONS = [
        "students",
        "farmers",
        "children",
        "elderly",
        "patients",
        "women",
        "workers",
        "local_residents",
        "businesses",
        "government_employees",
        "animals",
        "environment",
        "persons_with_disabilities",
        "other",
];

export function SubmitProblemPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // A. Basic Information
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("infrastructure");
  const [problemType, setProblemType] = useState("social");
  const [locationType, setLocationType] = useState("urban");
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [preferredCommunication, setPreferredCommunication] = useState("email");

  // B. Problem Context
  const [isPopulationAffected, setIsPopulationAffected] = useState("true");
  const [approxNoPeopleAffected, setApproxNoPeopleAffected] = useState("");
  const [hasAffectedGroups, setHasAffectedGroups] = useState("false");
  const [affectedGroups, setAffectedGroups] = useState([]);
  const [customGroup, setCustomGroup] = useState("");
  const [contextNotes, setContextNotes] = useState("");

  // C. Supporting Media
  const [problemPhoto, setProblemPhoto] = useState(null);
  const [problemVideo, setProblemVideo] = useState(null);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser. Please enter coordinates manually.");
      return;
    }
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLongitude(pos.coords.longitude.toFixed(6));
        setLatitude(pos.coords.latitude.toFixed(6));
      },
      () => {
        setError("Could not read your location. Please enter longitude and latitude manually.");
      }
    );
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setError("");
    if (!file) {
      setProblemPhoto(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Photo must be a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Photo must be 5 MB or smaller.");
      return;
    }
    setProblemPhoto(file);
  };

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setError("");
    if (!file) {
      setProblemVideo(null);
      return;
    }
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setError("Video must be MP4, WebM, or QuickTime (MOV).");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Video must be 5 MB or smaller.");
      return;
    }
    setProblemVideo(file);
  };

  const validateStep = (targetStep) => {
    setError("");
    if (targetStep === 0) {
      if (!title.trim() || !description.trim() || !category.trim() || !problemType.trim()) {
        setError("Please fill in the problem title, description, category, and type.");
        return false;
      }
      if (longitude === "" || latitude === "" || Number.isNaN(Number(longitude)) || Number.isNaN(Number(latitude))) {
        setError("Please provide valid longitude and latitude coordinates (or click Use Current Location).");
        return false;
      }
    }
    if (targetStep === 1) {
      if (approxNoPeopleAffected === "" || Number(approxNoPeopleAffected) < 0) {
        setError("Please enter the approximate number of people affected.");
        return false;
      }
      if (hasAffectedGroups === "true" && affectedGroups.length === 0) {
        setError("Select at least one affected group.");
        return false;
      }
    }
    if (targetStep === 2) {
      if (!problemPhoto) {
        setError("Please upload at least one supporting photo (max 5 MB).");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(0) || !validateStep(1) || !validateStep(2)) return;

    setSubmitting(true);
    setError("");
    try {
      const fullDescription = contextNotes.trim()
        ? `${description.trim()}\n\nAdditional Context:\n${contextNotes.trim()}`
        : description.trim();

      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", fullDescription);
      formData.append("category", category);
      formData.append("problemType", problemType);
      formData.append("preferredCommunication", preferredCommunication);
      formData.append("coordinates", JSON.stringify([Number(longitude), Number(latitude)]));
      formData.append("locationType", locationType);
      formData.append("isPopulationAffected", isPopulationAffected);
      formData.append("approxNoPeopleAffected", String(approxNoPeopleAffected));
      formData.append("hasAffectedGroups", hasAffectedGroups);
      if (hasAffectedGroups === "true") {
        formData.append("affectedGroups", JSON.stringify(affectedGroups));
      }
      formData.append("problemPhoto", problemPhoto);
      if (problemVideo) {
        formData.append("problemVideo", problemVideo);
      }

      const res = await createProblem(formData);
      const created = res?.data?.problem || res?.data;
      const newId = created?._id || created?.id;
      navigate(newId ? `/reporter/problems/${newId}` : "/reporter/problems");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to submit problem."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Submit a Problem</h1>
          <p className="portal-subtitle">
            Share a real-world challenge in simple steps so student teams and mentors can help solve it.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <ol className="wizard-steps" aria-label="Submission steps">
        {STEPS.map((label, idx) => (
          <li
            key={label}
            className={`wizard-step ${idx === step ? "is-active" : idx < step ? "is-done" : ""}`}
          >
            <button
              type="button"
              onClick={() => {
                if (idx < step || validateStep(step)) setStep(idx);
              }}
              className="wizard-step-btn"
            >
              <span className="wizard-step-num">{idx + 1}</span>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ol>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <form onSubmit={handleSubmit} className="card auth-form">
        {/* Step 0: Basic Information */}
        {step === 0 ? (
          <div className="stack-md">
            <h2>A. Basic Information</h2>
            <p className="muted-note">
              Describe the issue in plain language and tell us where it is happening.
            </p>

            <div className="form-group">
              <label htmlFor="sub-title">Problem Title *</label>
              <input
                id="sub-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Frequent waterlogging near Central Bus Stand"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="sub-desc">Detailed Description *</label>
              <textarea
                id="sub-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what happens, how often it occurs, and how it affects people..."
                required
              />
            </div>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="sub-cat">Category *</label>
                <select
                  id="sub-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="filter-select"
                >
                  <option value="infrastructure">Infrastructure</option>
                  <option value="agriculture">Agriculture</option>
                  <option value="heakthcare">Heakthcare</option>
                  <option value="enviroment">Enviroment</option>
                  <option value="education">Education</option>
                  <option value="transportation">Transportation</option>
                  <option value="energy">Energy</option>
                  <option value="public_safety">Public Safety</option>
                  <option value="governance">Governance</option>
                  <option value="technology">Technology</option>
                  <option value="employment">Employment</option>
                  <option value="finance">Finance</option>
                  <option value="housing">Housing</option>
                  <option value="tourism">Tourism</option>
                  <option value="disaster_management">Disaster Management</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sub-type">Problem Type *</label>
                <select
                  id="sub-type"
                  value={problemType}
                  onChange={(e) => setProblemType(e.target.value)}
                  className="filter-select"
                >
                  <option value="infrastructure">Infrastructure</option>
                  <option value="environmental">Environmental</option>
                  <option value="technical">Technical / Digital</option>
                  <option value="social">Social</option>
                  <option value="health">Health</option>
                  <option value="educational">Educational</option>
                  <option value="economic">Economic</option>
                  <option value="safety">Safety</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="sub-loc">Location Type *</label>
                <select
                  id="sub-loc"
                  value={locationType}
                  onChange={(e) => setLocationType(e.target.value)}
                  className="filter-select"
                >
                  <option value="urban">Urban</option>
                  <option value="rural">Rural</option>
                  <option value="semi_urban">Semi-Urban</option>
                  <option value="campus">Campus</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sub-comm">Preferred Communication *</label>
                <select
                  id="sub-comm"
                  value={preferredCommunication}
                  onChange={(e) => setPreferredCommunication(e.target.value)}
                  className="filter-select"
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="platform">In-App Notifications</option>
                </select>
              </div>
            </div>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="sub-lng">Longitude *</label>
                <input
                  id="sub-lng"
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="e.g. 77.5946"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="sub-lat">Latitude *</label>
                <input
                  id="sub-lat"
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="e.g. 12.9716"
                  required
                />
              </div>
            </div>

            <div>
              <button type="button" onClick={handleUseLocation} className="btn-secondary">
                <MapPin size={15} aria-hidden="true" /> Use Current Location
              </button>
            </div>
          </div>
        ) : null}

        {/* Step 1: Problem Context */}
        {step === 1 ? (
          <div className="stack-md">
            <h2>B. Problem Context</h2>
            <p className="muted-note">
              Help reviewers and student teams understand who is impacted and why it matters.
            </p>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="sub-pop">Is the local population affected? *</label>
                <select
                  id="sub-pop"
                  value={isPopulationAffected}
                  onChange={(e) => setIsPopulationAffected(e.target.value)}
                  className="filter-select"
                >
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sub-num">Approximate People Affected *</label>
                <input
                  id="sub-num"
                  type="number"
                  min={0}
                  value={approxNoPeopleAffected}
                  onChange={(e) => setApproxNoPeopleAffected(e.target.value)}
                  placeholder="e.g. 500"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="sub-groups">Are specific vulnerable groups affected? *</label>
              <select
                id="sub-groups"
                value={hasAffectedGroups}
                onChange={(e) => {
                  const val = e.target.value;
                  setHasAffectedGroups(val);
                  if (val === "false") setAffectedGroups([]);
                }}
                className="filter-select"
              >
                <option value="false">No / Not specifically</option>
                <option value="true">Yes (select affected groups below)</option>
              </select>
            </div>

            {hasAffectedGroups === "true" ? (
              <div className="form-group">
                <label>Select Affected Groups *</label>
                <div className="two-col-grid">
                  {AFFECTED_GROUP_OPTIONS.map((group) => {
                    const checked = affectedGroups.includes(group);
                    return (
                      <label key={group} className="meta-item">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setAffectedGroups((prev) =>
                              checked
                                ? prev.filter((g) => g !== group)
                                : [...prev, group]
                            )
                          }
                        />
                        <span>{group}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="toolbar-row" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
                  <input
                    type="text"
                    value={customGroup}
                    onChange={(e) => setCustomGroup(e.target.value)}
                    placeholder="Add another group..."
                    className="search-bar-input"
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      const trimmed = customGroup.trim();
                      if (trimmed && !affectedGroups.includes(trimmed)) {
                        setAffectedGroups((prev) => [...prev, trimmed]);
                        setCustomGroup("");
                      }
                    }}
                  >
                    Add Group
                  </button>
                </div>
              </div>
            ) : null}

            <div className="form-group">
              <label htmlFor="sub-ctx">
                Why it matters, current situation &amp; desired outcome (Optional)
              </label>
              <textarea
                id="sub-ctx"
                rows={4}
                value={contextNotes}
                onChange={(e) => setContextNotes(e.target.value)}
                placeholder="Share any prior attempts to fix this and what a successful outcome would look like..."
              />
            </div>
          </div>
        ) : null}

        {/* Step 2: Supporting Media */}
        {step === 2 ? (
          <div className="stack-md">
            <h2>C. Supporting Information</h2>
            <p className="muted-note">
              Upload a clear photo of the problem (required, max 5 MB) and an optional short video (max 5 MB).
            </p>

            <div className="form-group">
              <label htmlFor="sub-photo">
                <Upload size={14} aria-hidden="true" /> Problem Photo * (JPEG, PNG, WebP, GIF — max 5 MB)
              </label>
              <input
                id="sub-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhotoChange}
              />
              {problemPhoto ? (
                <p className="item-sub">
                  Selected: {problemPhoto.name} ({(problemPhoto.size / 1024).toFixed(0)} KB)
                </p>
              ) : null}
            </div>

            <div className="form-group">
              <label htmlFor="sub-video">
                Supporting Video (Optional: MP4, WebM, MOV — max 5 MB)
              </label>
              <input
                id="sub-video"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoChange}
              />
              {problemVideo ? (
                <p className="item-sub">
                  Selected: {problemVideo.name} ({(problemVideo.size / 1024).toFixed(0)} KB)
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Step 3: Review & Submit */}
        {step === 3 ? (
          <div className="stack-md">
            <h2>D. Review &amp; Submit</h2>
            <p className="muted-note">
              Please review your submission details before sending it for verification.
            </p>

            <div className="details-facts">
              <div className="fact-box">
                <span className="fact-label">Title</span>
                <span className="fact-value">{title}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Category / Type</span>
                <span className="fact-value">{category} / {problemType}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Location</span>
                <span className="fact-value">{locationType} ([{longitude}, {latitude}])</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">People Affected</span>
                <span className="fact-value">{approxNoPeopleAffected}</span>
              </div>
              {hasAffectedGroups === "true" && affectedGroups.length > 0 ? (
                <div className="fact-box">
                  <span className="fact-label">Affected Groups</span>
                  <span className="fact-value">{affectedGroups.join(", ")}</span>
                </div>
              ) : null}
            </div>

            <div>
              <strong>Description:</strong>
              <p className="details-body">{description}</p>
            </div>

            <div>
              <strong>Attached Media:</strong>{" "}
              {problemPhoto ? problemPhoto.name : "None"}
              {problemVideo ? `, ${problemVideo.name}` : ""}
            </div>
          </div>
        ) : null}

        {/* Wizard Navigation */}
        <div className="card-header-row" style={{ marginTop: "1rem", marginBottom: 0 }}>
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="btn-secondary"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Back
            </button>
          ) : (
            <span />
          )}

          {step < STEPS.length - 1 ? (
            <button type="button" onClick={handleNext} className="btn-primary">
              Continue <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" disabled={submitting} className="btn-primary">
              <CheckCircle2 size={15} aria-hidden="true" />
              {submitting ? "Submitting..." : "Submit Problem"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
