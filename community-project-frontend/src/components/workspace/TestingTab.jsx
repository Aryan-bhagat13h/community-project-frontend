import { useCallback, useEffect, useState } from "react";
import { Send, Trash2, Upload } from "lucide-react";
import { getApiErrorMessage } from "../../api/axios";
import { listProjectPrototypes } from "../../api/prototypes.api";
import {
  createTestReport,
  deleteTestReport,
  deleteTestReportEvidence,
  getTestReportById,
  listProjectTestReports,
  resubmitTestReport,
  submitTestReport,
  updateTestReport,
  uploadTestReportEvidence,
} from "../../api/testReports.api";
import { StatusBadge } from "../StatusBadge";
import { LoadingState } from "../StateFeedback";

export function TestingTab({ project, onRefreshProject }) {
  const projectId = project._id || project.id;

  const [prototypes, setPrototypes] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedPrototypeId, setSelectedPrototypeId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [testingMethod, setTestingMethod] = useState("");
  const [testingSummary, setTestingSummary] = useState("");
  const [environment, setEnvironment] = useState("");
  const [totalTests, setTotalTests] = useState("");
  const [passedTests, setPassedTests] = useState("");
  const [failedTests, setFailedTests] = useState("");
  const [blockedTests, setBlockedTests] = useState("");
  const [bugsFound, setBugsFound] = useState("");
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [resubmitNote, setResubmitNote] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return Promise.allSettled([
          listProjectPrototypes(projectId),
          listProjectTestReports(projectId),
        ]);
      })
      .then(async ([protoRes, repRes]) => {
        if (!active) return;
        const pList =
          protoRes.status === "fulfilled"
            ? Array.isArray(protoRes.value?.data)
              ? protoRes.value.data
              : protoRes.value?.data?.prototypes || []
            : [];
        setPrototypes(pList);
        if (pList.length > 0) {
          setSelectedPrototypeId((prev) => prev || pList[0]._id || pList[0].id);
        }

        const rList =
          repRes.status === "fulfilled"
            ? Array.isArray(repRes.value?.data)
              ? repRes.value.data
              : repRes.value?.data?.testReports || repRes.value?.data?.reports || []
            : [];
        if (rList.length > 0) {
          let r = rList[0];
          try {
            const detailRes = await getTestReportById(r._id || r.id);
            if (detailRes?.data) r = detailRes.data;
          } catch {
            // fallback to summary
          }
          if (!active) return;
          setReports([r, ...rList.slice(1)]);
          setTitle(r.title || "");
          setDescription(r.description || "");
          setTestingMethod(r.testingMethod || "");
          setTestingSummary(r.testingSummary || "");
          setEnvironment(r.environment || "");
          setTotalTests(r.totalTests ?? "");
          setPassedTests(r.passedTests ?? "");
          setFailedTests(r.failedTests ?? "");
          setBlockedTests(r.blockedTests ?? "");
          setBugsFound(
            Array.isArray(r.bugsFound)
              ? r.bugsFound.map((b) => (typeof b === "string" ? b : b.description)).filter(Boolean).join("\n")
              : r.bugsFound || ""
          );
        } else {
          setReports([]);
          setTitle("");
          setDescription("");
          setTestingMethod("");
          setTestingSummary("");
          setEnvironment("");
          setTotalTests("");
          setPassedTests("");
          setFailedTests("");
          setBlockedTests("");
          setBugsFound("");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, reloadTick]);

  const reload = useCallback(() => {
    setReloadTick((t) => t + 1);
    onRefreshProject();
  }, [onRefreshProject]);

  const latest = reports[0] || null;
  const latestId = latest?._id || latest?.id;

  const buildPayload = () => {
    const pCount = Math.max(0, Number(passedTests) || 0);
    const fCount = Math.max(0, Number(failedTests) || 0);
    const bCount = Math.max(0, Number(blockedTests) || 0);
    const tCount = Math.max(0, Number(totalTests) || pCount + fCount + bCount);

    const generatedCases = [];
    for (let i = 1; i <= pCount; i++) {
      generatedCases.push({
        name: `Passed Test Case #${i}`,
        expectedResult: "Expected behavior verified",
        actualResult: "Passed as expected",
        status: "passed",
      });
    }
    for (let i = 1; i <= fCount; i++) {
      generatedCases.push({
        name: `Failed Test Case #${i}`,
        expectedResult: "Expected behavior verified",
        actualResult: "Failed during validation",
        status: "failed",
      });
    }
    for (let i = 1; i <= bCount; i++) {
      generatedCases.push({
        name: `Blocked Test Case #${i}`,
        expectedResult: "Expected behavior verified",
        actualResult: "Blocked by dependency",
        status: "blocked",
      });
    }
    if (generatedCases.length === 0 && tCount > 0) {
      for (let i = 1; i <= tCount; i++) {
        generatedCases.push({
          name: `Test Case #${i}`,
          expectedResult: "Expected behavior verified",
          actualResult: "Passed as expected",
          status: "passed",
        });
      }
    }

    const bugEntries = bugsFound
      .split(/\n/)
      .map((line) => line.trim())
      .filter((line) => line.length >= 3)
      .map((line) => ({
        description: line,
        severity: "medium",
        status: "open",
      }));

    return {
      title: title.trim(),
      description: description.trim(),
      testingMethod: testingMethod.trim(),
      testingSummary: testingSummary.trim(),
      ...(generatedCases.length > 0 ? { testCases: generatedCases } : {}),
      ...(bugEntries.length > 0 ? { bugsFound: bugEntries } : {}),
    };
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const payload = buildPayload();
      if (latestId) {
        await updateTestReport(latestId, payload);
        setFeedback({ type: "success", message: "Test report updated." });
      } else {
        if (!selectedPrototypeId) {
          setFeedback({ type: "error", message: "Create a prototype first before creating a test report." });
          setBusy(false);
          return;
        }
        await createTestReport(selectedPrototypeId, payload);
        setFeedback({ type: "success", message: "Draft test report created." });
      }
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save test report.") });
    } finally {
      setBusy(false);
    }
  };

  const handleUploadEvidence = async () => {
    if (!latestId || evidenceFiles.length === 0) return;
    setBusy(true);
    try {
      const formData = new FormData();
      for (const f of evidenceFiles) {
        formData.append("files", f);
      }
      await uploadTestReportEvidence(latestId, formData);
      setEvidenceFiles([]);
      setFeedback({ type: "success", message: "Evidence uploaded." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to upload evidence.") });
    } finally {
      setBusy(false);
    }
  };

  const validateBeforeSubmit = () => {
    if (title.trim().length < 3) return "Report Title must be at least 3 characters.";
    if (testingMethod.trim().length < 10) {
      return "Testing Method must be at least 10 characters (e.g. 'Integration testing and field trials').";
    }
    if (!testingSummary.trim()) return "Please enter a Testing Summary before submitting.";
    const totalCount =
      (Number(totalTests) || 0) +
      (Number(passedTests) || 0) +
      (Number(failedTests) || 0) +
      (Number(blockedTests) || 0);
    if (totalCount <= 0) {
      return "Enter at least 1 test case count (Total, Passed, Failed, or Blocked) before submitting.";
    }
    const evidenceItems = latest?.testEvidence || latest?.evidence || [];
    if (!Array.isArray(evidenceItems) || evidenceItems.length === 0) {
      return "Please upload at least one test evidence file in the Test Evidence section below before submitting.";
    }
    return "";
  };

  const handleSubmit = async () => {
    if (!latestId) return;
    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateTestReport(latestId, buildPayload());
      await submitTestReport(latestId);
      setFeedback({ type: "success", message: "Test report submitted!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to submit test report.") });
    } finally {
      setBusy(false);
    }
  };

  const handleResubmit = async () => {
    if (!latestId) return;
    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateTestReport(latestId, buildPayload());
      await resubmitTestReport(latestId, resubmitNote.trim());
      setResubmitNote("");
      setFeedback({ type: "success", message: "Test report resubmitted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to resubmit test report.") });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!latestId) return;
    const reason = window.prompt("Enter reason for deleting this test report (min 5 characters):");
    if (!reason || reason.trim().length < 5) {
      if (reason !== null) {
        setFeedback({ type: "error", message: "Deletion reason must be at least 5 characters." });
      }
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await deleteTestReport(latestId, reason.trim());
      setFeedback({ type: "success", message: "Test report deleted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to delete test report.") });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading test reports..." />;

  const evidenceList = Array.isArray(latest?.testEvidence || latest?.evidence)
    ? latest.testEvidence || latest.evidence
    : [];
  const latestStatus = latest?.reviewStatus || latest?.status || "draft";
  const editable = !latestId || latestStatus === "draft" || latestStatus === "changes_requested";
  const deletable = latestId && ["draft", "changes_requested", "rejected"].includes(latestStatus);

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <div className="card-header-row">
          <h2>Test Report</h2>
          <StatusBadge value={latestStatus} />
        </div>

        <form onSubmit={handleSave} className="auth-form">
          {!latestId && prototypes.length > 0 ? (
            <div className="form-group">
              <label htmlFor="tr-proto">Prototype *</label>
              <select
                id="tr-proto"
                value={selectedPrototypeId}
                onChange={(e) => setSelectedPrototypeId(e.target.value)}
                className="filter-select"
              >
                {prototypes.map((p) => {
                  const pid = p._id || p.id;
                  return (
                    <option key={pid} value={pid}>
                      {p.title}
                    </option>
                  );
                })}
              </select>
            </div>
          ) : null}

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="tr-title">Report Title *</label>
              <input
                id="tr-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sprint 3 Integration & Field Test Report"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="tr-method">Testing Method (min 10 chars) *</label>
              <input
                id="tr-method"
                value={testingMethod}
                onChange={(e) => setTestingMethod(e.target.value)}
                placeholder="e.g. Field Testing + Automated Integration Suite"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tr-desc">Description *</label>
            <textarea
              id="tr-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the scope of testing, modules covered, and test conditions..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="tr-summary">Testing Summary *</label>
            <textarea
              id="tr-summary"
              rows={2}
              value={testingSummary}
              onChange={(e) => setTestingSummary(e.target.value)}
              placeholder="Summarize overall test outcomes, pass rate, and readiness..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="tr-env">Environment</label>
            <input
              id="tr-env"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              placeholder="e.g. Staging / Field Sensor Node v1"
            />
          </div>

          <div className="four-col-grid">
            <div className="form-group">
              <label htmlFor="tr-total">Total</label>
              <input
                id="tr-total"
                type="number"
                min={0}
                value={totalTests}
                onChange={(e) => setTotalTests(e.target.value)}
                placeholder="e.g. 12"
              />
            </div>
            <div className="form-group">
              <label htmlFor="tr-passed">Passed</label>
              <input
                id="tr-passed"
                type="number"
                min={0}
                value={passedTests}
                onChange={(e) => setPassedTests(e.target.value)}
                placeholder="e.g. 10"
              />
            </div>
            <div className="form-group">
              <label htmlFor="tr-failed">Failed</label>
              <input
                id="tr-failed"
                type="number"
                min={0}
                value={failedTests}
                onChange={(e) => setFailedTests(e.target.value)}
                placeholder="e.g. 2"
              />
            </div>
            <div className="form-group">
              <label htmlFor="tr-blocked">Blocked</label>
              <input
                id="tr-blocked"
                type="number"
                min={0}
                value={blockedTests}
                onChange={(e) => setBlockedTests(e.target.value)}
                placeholder="e.g. 0"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tr-bugs">Bugs Found (one per line)</label>
            <textarea
              id="tr-bugs"
              rows={2}
              value={bugsFound}
              onChange={(e) => setBugsFound(e.target.value)}
              placeholder="One bug per line, e.g. Sensor timeout when offline for >5 mins"
            />
          </div>

          <div className="actions-row">
            {editable ? (
              <button type="submit" disabled={busy} className="btn-primary">
                {busy ? "Saving..." : latestId ? "Update Test Report" : "Create Test Report"}
              </button>
            ) : null}
            {latestId && latestStatus === "draft" ? (
              <button type="button" onClick={handleSubmit} disabled={busy} className="btn-secondary">
                <Send size={15} aria-hidden="true" /> Submit Test Report
              </button>
            ) : null}
            {deletable ? (
              <button type="button" onClick={handleDelete} disabled={busy} className="btn-ghost">
                <Trash2 size={15} aria-hidden="true" /> Delete Test Report
              </button>
            ) : null}
          </div>
        </form>

        {latestId && latestStatus === "changes_requested" ? (
          <div className="resubmit-box">
            <div className="form-group">
              <label htmlFor="tr-resubmit">Resubmission Note</label>
              <input
                id="tr-resubmit"
                value={resubmitNote}
                onChange={(e) => setResubmitNote(e.target.value)}
                placeholder="Briefly describe the changes you made..."
              />
            </div>
            <button type="button" onClick={handleResubmit} disabled={busy} className="btn-primary">
              Resubmit Test Report
            </button>
          </div>
        ) : null}
      </div>

      {latestId ? (
        <div className="card">
          <h3>Test Evidence</h3>
          <div className="toolbar-row">
            <input
              type="file"
              multiple
              onChange={(e) => setEvidenceFiles(Array.from(e.target.files || []))}
            />
            <button
              type="button"
              onClick={handleUploadEvidence}
              disabled={busy || evidenceFiles.length === 0}
              className="btn-secondary"
            >
              <Upload size={15} aria-hidden="true" /> Upload Evidence
            </button>
          </div>
          {evidenceList.length > 0 ? (
            <ul className="compact-list">
              {evidenceList.map((ev) => {
                const eid = ev._id || ev.id;
                return (
                  <li key={eid} className="compact-list-item">
                    <a href={ev.url || ev.fileUrl} target="_blank" rel="noreferrer">
                      {ev.name || ev.originalName || ev.filename || "Evidence file"}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        deleteTestReportEvidence(latestId, eid)
                          .then(() => {
                            setFeedback({ type: "success", message: "Evidence deleted." });
                            reload();
                          })
                          .catch((err) =>
                            setFeedback({
                              type: "error",
                              message: getApiErrorMessage(err, "Could not delete evidence."),
                            })
                          )
                      }
                      className="btn-ghost"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted-note">No evidence uploaded yet.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
