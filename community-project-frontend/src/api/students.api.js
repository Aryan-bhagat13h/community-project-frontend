import api from "./axios";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  );
}

export async function discoverStudents(params = {}) {
  const response = await api.get("/students/directory", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getStudentDirectoryProfile(studentUserId) {
  const response = await api.get(`/students/directory/${studentUserId}`);
  return response.data;
}
