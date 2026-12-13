import api from "./axios";

export async function createPrototype(projectId, payload) {
  const response = await api.post(`/projects/${projectId}/prototypes`, payload);
  return response.data;
}

export async function listProjectPrototypes(projectId) {
  const response = await api.get(`/projects/${projectId}/prototypes`);
  return response.data;
}

export async function listMyPrototypes() {
  const response = await api.get("/prototypes/my");
  return response.data;
}

export async function getPrototypeById(prototypeId) {
  const response = await api.get(`/prototypes/${prototypeId}`);
  return response.data;
}

export async function updatePrototype(prototypeId, payload) {
  const response = await api.patch(`/prototypes/${prototypeId}`, payload);
  return response.data;
}

export async function deletePrototype(prototypeId) {
  const response = await api.delete(`/prototypes/${prototypeId}`);
  return response.data;
}

export async function uploadPrototypeAttachments(prototypeId, formData) {
  const response = await api.post(`/prototypes/${prototypeId}/attachments`, formData);
  return response.data;
}

export async function deletePrototypeAttachment(prototypeId, attachmentId) {
  const response = await api.delete(`/prototypes/${prototypeId}/attachments/${attachmentId}`);
  return response.data;
}

export async function submitPrototype(prototypeId) {
  const response = await api.post(`/prototypes/${prototypeId}/submit`);
  return response.data;
}

export async function resubmitPrototype(prototypeId, note) {
  const response = await api.post(`/prototypes/${prototypeId}/resubmit`, note ? { note } : {});
  return response.data;
}

export async function getPrototypeStatus(prototypeId) {
  const response = await api.get(`/prototypes/${prototypeId}/status`);
  return response.data;
}

export async function getPrototypeFeedback(prototypeId) {
  const response = await api.get(`/prototypes/${prototypeId}/feedback`);
  return response.data;
}

export async function getPrototypeHistory(prototypeId) {
  const response = await api.get(`/prototypes/${prototypeId}/history`);
  return response.data;
}
