import api from "./axios";

export async function createBaseProfile(formData) {
  const response = await api.post("/profile", formData);
  return response.data;
}

export async function updateBaseProfile(payload) {
  const response = await api.patch("/profile/me", payload);
  return response.data;
}

export async function updateProfilePhoto(formData) {
  const response = await api.patch("/profile/me/photo", formData);
  return response.data;
}

export async function createStudentProfile(payload) {
  const response = await api.post("/students", payload);
  return response.data;
}

export async function updateStudentProfile(payload) {
  const response = await api.patch("/students/me", payload);
  return response.data;
}

export async function createFacultyProfile(payload) {
  const response = await api.post("/faculty", payload);
  return response.data;
}

export async function updateFacultyProfile(payload) {
  const response = await api.patch("/faculty/me", payload);
  return response.data;
}

export async function createReporterProfile(payload) {
  const response = await api.post("/reporters", payload);
  return response.data;
}

export async function updateReporterProfile(payload) {
  const response = await api.patch("/reporters/me", payload);
  return response.data;
}
