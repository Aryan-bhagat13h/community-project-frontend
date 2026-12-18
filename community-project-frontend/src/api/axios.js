import axios from "axios";

const DEFAULT_API_URL = "https://community-project-backend-svr9.onrender.com/api/v1";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || DEFAULT_API_URL,
  withCredentials: true,
});

let refreshing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const skip = ["/users/login", "/users/register", "/users/refresh-token"];

    if (
      !original ||
      error.response?.status !== 401 ||
      original._retry ||
      skip.includes(original.url)
    ) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      refreshing ??= api.post("/users/refresh-token").finally(() => {
        refreshing = null;
      });
      await refreshing;
      return api(original);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

const FIELD_LABELS = {
  fullname: "Full Name",
  username: "Username",
  email: "Email",
  password: "Password",
  title: "Title",
  type: "Type",
  description: "Description",
  projectName: "Project Name",
  projectDescription: "Project Description",
  maxMembers: "Max Members",
  testingMethod: "Testing Method",
  testingSummary: "Testing Summary",
  testingResults: "Testing Results",
  completedFeatures: "Completed Features",
  repositoryUrl: "Repository URL",
  demoUrl: "Demo URL",
  executiveSummary: "Executive Summary",
  objectivesAchieved: "Objectives Achieved",
  methodology: "Methodology",
  impactAnalysis: "Impact Analysis",
  conclusion: "Conclusion",
  solutionDescription: "Solution Description",
  howItWorks: "How It Works",
  peopleAffected: "People Affected",
  testCases: "Test Cases",
  testEvidence: "Test Evidence",
  documents: "Documents",
  feedback: "Feedback",
  deleteReason: "Deletion Reason",
  grade: "Grade",
  completenessScore: "Completeness Score",
  technicalDepthScore: "Technical Depth Score",
  impactScore: "Impact Score",
  documentationScore: "Documentation Score",
  presentationScore: "Presentation Score",
  testingMethodScore: "Testing Method Score",
  testCoverageScore: "Test Coverage Score",
  resultAccuracyScore: "Result Accuracy Score",
  evidenceScore: "Evidence Score",
};

function formatFieldName(field) {
  if (FIELD_LABELS[field]) return FIELD_LABELS[field];
  return String(field)
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

function humanizeErrorDetail(raw) {
  const msg = typeof raw === "string" ? raw : raw?.message || JSON.stringify(raw);

  const minLenMatch = msg.match(/Path `([^`]+)`(?: \(`[^`]*`\))? is shorter than the minimum allowed length \((\d+)\)\.?/i);
  if (minLenMatch) {
    return `${formatFieldName(minLenMatch[1])} must be at least ${minLenMatch[2]} characters.`;
  }

  const maxLenMatch = msg.match(/Path `([^`]+)`(?: \(`[^`]*`\))? is longer than the maximum allowed length \((\d+)\)\.?/i);
  if (maxLenMatch) {
    return `${formatFieldName(maxLenMatch[1])} cannot exceed ${maxLenMatch[2]} characters.`;
  }

  const minValMatch = msg.match(/Path `([^`]+)`(?: \([^)]*\))? is less than minimum allowed value \((\d+)\)\.?/i);
  if (minValMatch) {
    return `${formatFieldName(minValMatch[1])} must be at least ${minValMatch[2]}.`;
  }

  const maxValMatch = msg.match(/Path `([^`]+)`(?: \([^)]*\))? is more than maximum allowed value \((\d+)\)\.?/i);
  if (maxValMatch) {
    return `${formatFieldName(maxValMatch[1])} cannot exceed ${maxValMatch[2]}.`;
  }

  const enumMatch = msg.match(/`([^`]+)` is not a valid enum value for path `([^`]+)`\.?/i);
  if (enumMatch) {
    return `"${enumMatch[1]}" is not a valid option for ${formatFieldName(enumMatch[2])}.`;
  }

  const reqMatch = msg.match(/Path `([^`]+)` is required\.?/i);
  if (reqMatch) {
    return `${formatFieldName(reqMatch[1])} is required.`;
  }

  if (/^username already exists$/i.test(msg)) {
    return "This username is already taken. Please choose another.";
  }
  if (/^email already exists$/i.test(msg)) {
    return "An account with this email already exists.";
  }
  if (/^invalid _id$/i.test(msg) || /cast to objectid failed/i.test(msg)) {
    return "The selected item could not be found or has an invalid ID.";
  }
  if (/jwt expired|invalid token/i.test(msg)) {
    return "Your session has expired. Please sign in again.";
  }

  return msg;
}

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.code === "ECONNABORTED" || /timeout/i.test(error?.message || "")) {
    return "The request timed out. Please try again.";
  }
  if (error?.code === "ERR_NETWORK" || !error?.response) {
    return "Unable to reach the server. Please check your connection and try again.";
  }

  const status = error.response.status;
  const data = error.response.data;

  if (data?.message) {
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      const details = data.errors.map(humanizeErrorDetail).join(" • ");
      if (data.message.toLowerCase().includes("validation failed")) {
        return `Please fix the following: ${details}`;
      }
      return `${humanizeErrorDetail(data.message)}: ${details}`;
    }
    return humanizeErrorDetail(data.message);
  }

  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "The requested item could not be found.";
  if (status === 413) return "The uploaded file is too large (maximum size is 5 MB).";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status >= 500) return "A server error occurred. Please try again in a moment.";

  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export default api;
