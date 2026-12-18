import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Undo2,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  adoptProblem,
  getProblemRecommendations,
  submitRecommendationFeedback,
} from "../api/problems.api";
import { StatusBadge } from "./StatusBadge";
import { EmptyState, ErrorState } from "./StateFeedback";

const REFRESH_COOLDOWN_MS = 10000;

const MATCH_TYPE_LABELS = {
  technical_fit: "Technical Fit",
  research_alignment: "Research Match",
  interdisciplinary: "Interdisciplinary",
  skill_growth: "Skill Growth",
  keyword_match: "Keyword Match",
};

export function RecommendedProblemsSection({ onProblemAdopted }) {
  const [recommendations, setRecommendations] = useState([]);
  const [meta, setMeta] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [adoptingId, setAdoptingId] = useState("");
  const [feedbackBusyId, setFeedbackBusyId] = useState("");
  const [dismissedUndo, setDismissedUndo] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [cooldownActive, setCooldownActive] = useState(false);
  const cooldownTimerRef = useRef(null);

  const fetchRecommendations = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");
    setFeedback({ type: "", message: "" });
    setDismissedUndo(null);

    try {
      const res = await getProblemRecommendations({
        limit: 6,
        ...(forceRefresh ? { refresh: "true" } : {}),
      });
      const data = res?.data || {};
      setRecommendations(Array.isArray(data.recommendations) ? data.recommendations : []);
      setMeta(data.meta || null);
      setStatusMessage(res?.message || "");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load personalized recommendations right now."));
      setRecommendations([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchRecommendations(false));
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, [fetchRecommendations]);

  const handleRefresh = () => {
    if (loading || refreshing || cooldownActive) return;
    setCooldownActive(true);
    cooldownTimerRef.current = setTimeout(() => {
      setCooldownActive(false);
    }, REFRESH_COOLDOWN_MS);
    fetchRecommendations(true);
  };

  const handleAdopt = async (problemId) => {
    if (!problemId || adoptingId) return;
    setAdoptingId(problemId);
    setFeedback({ type: "", message: "" });

    try {
      await adoptProblem(problemId);
      setRecommendations((prev) => prev.filter((item) => item.problemId !== problemId));
      setFeedback({
        type: "success",
        message: "Problem adopted! You can now create a project for it.",
      });
      if (typeof onProblemAdopted === "function") {
        onProblemAdopted();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Could not adopt this problem."),
      });
    } finally {
      setAdoptingId("");
    }
  };

  const handleFeedback = async (rec, nextFeedback) => {
    if (!rec?.problemId || feedbackBusyId) return;
    setFeedbackBusyId(rec.problemId);
    setFeedback({ type: "", message: "" });

    try {
      await submitRecommendationFeedback(rec.problemId, nextFeedback);
      if (nextFeedback === "interested" || nextFeedback === "clear") {
        setRecommendations((prev) =>
          prev.map((item) =>
            item.problemId === rec.problemId
              ? { ...item, userFeedback: nextFeedback === "clear" ? null : "interested" }
              : item
          )
        );
      } else {
        setRecommendations((prev) => prev.filter((item) => item.problemId !== rec.problemId));
        setDismissedUndo(rec);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Could not save recommendation feedback."),
      });
    } finally {
      setFeedbackBusyId("");
    }
  };

  const handleUndoDismiss = async () => {
    if (!dismissedUndo || feedbackBusyId) return;
    const item = dismissedUndo;
    setFeedbackBusyId(item.problemId);
    try {
      await submitRecommendationFeedback(item.problemId, "clear");
      setRecommendations((prev) => [{ ...item, userFeedback: null }, ...prev]);
      setDismissedUndo(null);
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Could not undo feedback."),
      });
    } finally {
      setFeedbackBusyId("");
    }
  };

  const aiStatus = meta?.aiStatus;
  const isIncompleteProfile = aiStatus === "incomplete_profile";
  const isFallback = Boolean(meta?.isFallback);

  return (
    <section className="card rec-section" aria-labelledby="rec-section-title">
      <div className="rec-header">
        <div>
          <div className="rec-title-row">
            <span className="rec-ai-badge">
              <Sparkles size={14} aria-hidden="true" />
              {isFallback ? "Profile Match" : "AI Matched"}
            </span>
            <h2 id="rec-section-title" className="rec-title">
              Recommended for You
            </h2>
          </div>
          <p className="rec-subtitle">
            Discover real-world problems selected based on your skills, interests, academic
            background and previous projects.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary rec-refresh-btn"
          onClick={handleRefresh}
          disabled={loading || refreshing || cooldownActive}
          title={
            cooldownActive
              ? "Please wait a few seconds before refreshing again"
              : "Refresh AI recommendations"
          }
        >
          <RefreshCw
            size={15}
            className={refreshing ? "rec-spin" : ""}
            aria-hidden="true"
          />
          {refreshing ? "Refreshing..." : cooldownActive ? "Wait..." : "Refresh"}
        </button>
      </div>

      {isFallback && recommendations.length > 0 ? (
        <div className="rec-fallback-banner" role="status">
          <Info size={16} aria-hidden="true" />
          <span>
            AI ranking is temporarily unavailable. Showing deterministic matches based on your
            profile skills and interests instead.
          </span>
        </div>
      ) : null}

      {dismissedUndo ? (
        <div className="rec-undo-bar" role="status">
          <span>
            Feedback recorded for <strong>{dismissedUndo.title}</strong>. Future recommendations
            will adapt.
          </span>
          <button
            type="button"
            className="btn-secondary rec-fb-btn"
            onClick={handleUndoDismiss}
            disabled={Boolean(feedbackBusyId)}
          >
            <Undo2 size={13} aria-hidden="true" />
            Undo
          </button>
        </div>
      ) : null}

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
          style={{ marginBottom: "1rem" }}
        >
          {feedback.message}
        </div>
      ) : null}

      {loading ? (
        <div className="rec-grid" aria-label="Loading recommendations">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="rec-skeleton-card">
              <div className="rec-skeleton-line short" />
              <div className="rec-skeleton-line title" />
              <div className="rec-skeleton-line" />
              <div className="rec-skeleton-line" />
              <div className="rec-skeleton-line medium" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchRecommendations(false)} />
      ) : isIncompleteProfile ? (
        <EmptyState
          title="Complete your profile for AI recommendations"
          description={
            statusMessage ||
            "Add your department, technical skills, and research interests so SolveSphere can match you with relevant real-world problems."
          }
          action={
            <div className="rec-empty-actions">
              <Link to="/student/profile" className="btn-primary-link">
                <UserCheck size={15} aria-hidden="true" />
                Update Student Profile
              </Link>
              <Link to="/student/problems" className="btn-secondary-link">
                <Compass size={15} aria-hidden="true" />
                Explore All Problems
              </Link>
            </div>
          }
        />
      ) : recommendations.length === 0 ? (
        <EmptyState
          title="No recommendations available right now"
          description={
            statusMessage ||
            "Adding more skills or research interests to your profile—or checking back as new problems are verified—may improve matches."
          }
          action={
            <div className="rec-empty-actions">
              <Link to="/student/profile" className="btn-secondary-link">
                Update Profile
              </Link>
              <Link to="/student/problems" className="btn-primary-link">
                Explore All Problems
              </Link>
            </div>
          }
        />
      ) : (
        <div className="rec-grid">
          {recommendations.map((rec) => {
            const matching = Array.isArray(rec.matchingSkills) ? rec.matchingSkills : [];
            const suggested = Array.isArray(rec.suggestedSkills) ? rec.suggestedSkills : [];
            const categoryLabel = String(rec.category || "general").replace(/_/g, " ");
            const matchLabel = MATCH_TYPE_LABELS[rec.matchType];
            const isAdopting = adoptingId === rec.problemId;
            const isInterested = rec.userFeedback === "interested";

            return (
              <article key={rec.problemId} className="entity-card rec-card">
                <div className="rec-card-top">
                  <div className="badge-row">
                    <span className="tech-chip">{categoryLabel}</span>
                    {matchLabel ? <span className="rec-match-tag">{matchLabel}</span> : null}
                    {rec.severity ? <StatusBadge value={rec.severity} /> : null}
                  </div>
                  {typeof rec.relevanceScore === "number" ? (
                    <span className="rec-score-pill" title="AI Relevance Score">
                      {rec.relevanceScore}% Match
                    </span>
                  ) : null}
                </div>

                <h3 className="entity-card-title">
                  <Link to={`/student/problems/${rec.problemId}`} className="entity-card-link">
                    {rec.title}
                  </Link>
                </h3>

                {rec.locationType ? (
                  <p className="rec-location">
                    <MapPin size={13} aria-hidden="true" />
                    <span>{String(rec.locationType).replace(/_/g, " ")}</span>
                    {rec.approxNoPeopleAffected > 0 ? (
                      <span> • ~{rec.approxNoPeopleAffected} affected</span>
                    ) : null}
                  </p>
                ) : null}

                {rec.shortDescription ? (
                  <p className="entity-card-desc">{rec.shortDescription}</p>
                ) : null}

                {rec.explanation ? (
                  <div className="rec-why-box">
                    <span className="rec-why-label">Why recommended</span>
                    <p className="rec-why-text">{rec.explanation}</p>
                  </div>
                ) : null}

                {matching.length > 0 ? (
                  <div className="rec-chip-group">
                    <span className="rec-chip-heading">Matching skills &amp; interests</span>
                    <div className="badge-row">
                      {matching.map((skill) => (
                        <span key={skill} className="tech-chip">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {suggested.length > 0 ? (
                  <div className="rec-chip-group">
                    <span className="rec-chip-heading">Skills you can develop</span>
                    <div className="badge-row">
                      {suggested.map((skill) => (
                        <span key={skill} className="rec-chip-develop">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="rec-feedback-row">
                  <button
                    type="button"
                    className={`rec-fb-btn ${isInterested ? "is-active" : ""}`}
                    onClick={() =>
                      handleFeedback(rec, isInterested ? "clear" : "interested")
                    }
                    disabled={feedbackBusyId === rec.problemId}
                  >
                    <ThumbsUp size={13} aria-hidden="true" />
                    {isInterested ? "Interested" : "Interested"}
                  </button>
                  <button
                    type="button"
                    className="rec-fb-btn"
                    onClick={() => handleFeedback(rec, "not_interested")}
                    disabled={feedbackBusyId === rec.problemId}
                    title="Deprioritize similar recommendations"
                  >
                    <ThumbsDown size={13} aria-hidden="true" />
                    Not interested
                  </button>
                  <button
                    type="button"
                    className="rec-fb-btn"
                    onClick={() => handleFeedback(rec, "not_relevant")}
                    disabled={feedbackBusyId === rec.problemId}
                    title="Not relevant to my skills or interests"
                  >
                    Not relevant
                  </button>
                </div>

                <div className="rec-actions">
                  <Link
                    to={`/student/problems/${rec.problemId}`}
                    className="btn-secondary-link"
                  >
                    View Details
                  </Link>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleAdopt(rec.problemId)}
                    disabled={Boolean(adoptingId)}
                  >
                    <CheckCircle2 size={15} aria-hidden="true" />
                    {isAdopting ? "Adopting..." : "Adopt Problem"}
                  </button>
                  <Link
                    to={`/student/problems?search=${encodeURIComponent(categoryLabel)}`}
                    className="inline-link rec-similar-link"
                  >
                    Explore Similar
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
