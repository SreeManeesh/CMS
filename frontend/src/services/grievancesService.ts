/**
 * Grievances Service
 */

import api from '@/lib/api';

const unwrapList = <T>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

export const grievancesService = {
  // ─── CRUD ──────────────────────────────────────────────────────────
  getAll: async (params?: Record<string, unknown>) => {
    const res = await api.get('/api/v1/grievances', { params });
    // Handle paginated responses if structured like { data: [...], total: ... }
    if (res.data && Array.isArray(res.data.data)) {
      return {
        data: res.data.data,
        total: res.data.total || 0,
      };
    }
    return {
      data: unwrapList(res.data),
      total: unwrapList(res.data).length,
    };
  },

  getById: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}`);
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post('/api/v1/grievances', data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put(`/api/v1/grievances/${id}`, data);
    return res.data;
  },

  // ─── STATUS TRANSITIONS ────────────────────────────────────────────
  acknowledge: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/acknowledge`);
    return res.data;
  },

  startInvestigation: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/start-investigation`);
    return res.data;
  },

  putOnHold: async (id: string, reason?: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/on-hold`, { reason });
    return res.data;
  },

  proposeResolution: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/propose-resolution`);
    return res.data;
  },

  resolve: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/resolve`);
    return res.data;
  },

  close: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/close`);
    return res.data;
  },

  reject: async (id: string, reason: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/reject`, { reason });
    return res.data;
  },

  dismissBreach: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/dismiss-breach`);
    return res.data;
  },

  // ─── ASSIGNMENT & PRIORITY ─────────────────────────────────────────
  assign: async (id: string, assignedTo: string, assignedTeam?: string) => {
    const res = await api.put(`/api/v1/grievances/${id}/assign`, { assignedTo, assignedTeam });
    return res.data;
  },

  changePriority: async (id: string, priority: string, reason: string) => {
    const res = await api.put(`/api/v1/grievances/${id}/priority`, { priority, reason });
    return res.data;
  },

  // ─── COMMUNICATIONS ────────────────────────────────────────────────
  getCommunications: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/communications`);
    return unwrapList(res.data);
  },

  addCommunication: async (id: string, data: any) => {
    const res = await api.post(`/api/v1/grievances/${id}/communications`, data);
    return res.data;
  },

  // ─── ESCALATION ────────────────────────────────────────────────────
  escalate: async (id: string) => {
    const res = await api.post(`/api/v1/grievances/${id}/escalate`);
    return res.data;
  },

  escalateInternal: async (id: string, data: { escalatedTo: string; rationale: string; urgencyLevel?: string }) => {
    const res = await api.post(`/api/v1/grievances/${id}/escalate/internal`, data);
    return res.data;
  },

  escalateRegulatory: async (id: string, data: { regulatoryAuthority: string; rationale: string; regulatoryRefNumber?: string; referralPackageUrl?: string }) => {
    const res = await api.post(`/api/v1/grievances/${id}/escalate/regulatory`, data);
    return res.data;
  },

  getEscalations: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/escalations`);
    return unwrapList(res.data);
  },

  getAllEscalations: async (params?: Record<string, unknown>) => {
    const res = await api.get('/api/v1/grievances/escalations/all', { params });
    return res.data;
  },

  // ─── INVESTIGATION ─────────────────────────────────────────────────
  getInvestigation: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/investigation`);
    return res.data;
  },

  updateInvestigation: async (id: string, data: any) => {
    const res = await api.put(`/api/v1/grievances/${id}/investigation`, data);
    return res.data;
  },

  updateInvestigationStep: async (id: string, stepId: string, data: { status: string; notes?: string; naReason?: string }) => {
    const res = await api.put(`/api/v1/grievances/${id}/investigation/steps/${stepId}`, data);
    return res.data;
  },

  // ─── NOTES ─────────────────────────────────────────────────────────
  getNotes: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/notes`);
    return unwrapList(res.data);
  },

  addNote: async (id: string, data: { type: string; content: string }) => {
    const res = await api.post(`/api/v1/grievances/${id}/notes`, data);
    return res.data;
  },

  // ─── FILES ─────────────────────────────────────────────────────────
  getFiles: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/files`);
    return unwrapList(res.data);
  },

  deleteFile: async (id: string, fileId: string) => {
    const res = await api.delete(`/api/v1/grievances/${id}/files/${fileId}`);
    return res.data;
  },

  uploadFile: async (id: string, data: FormData) => {
    const res = await api.post(`/api/v1/grievances/${id}/files`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  downloadFile: async (grievanceId: string, id: string, fileName: string) => {
    const res = await api.get(`/api/v1/grievances/${grievanceId}/files/${id}/download`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  viewFile: async (grievanceId: string, id: string) => {
    const res = await api.get(`/api/v1/grievances/${grievanceId}/files/${id}/view`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: res.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank');
  },

  // ─── AUDIT LOG ─────────────────────────────────────────────────────
  getAuditLog: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/audit-log`);
    return unwrapList(res.data);
  },

  verifyAuditLog: async (id: string) => {
    const res = await api.get(`/api/v1/grievances/${id}/audit-log/verify`);
    return res.data;
  },

  getGlobalAuditTrail: async (params?: Record<string, unknown>) => {
    const res = await api.get('/api/v1/grievances/audit-trail/global', { params });
    return res.data;
  },

  // ─── METRICS & ANALYTICS ───────────────────────────────────────────
  getMetrics: async () => {
    const res = await api.get('/api/v1/grievances/metrics');
    const data = res.data ?? {};
    return {
      total: data.total || 0,
      open: (data.byStatus?.OPEN || 0) + (data.byStatus?.open || 0) + (data.open || 0),
      inProgress: (data.byStatus?.IN_PROGRESS || 0) + (data.byStatus?.in_progress || 0) + (data.inProgress || 0),
      resolved: (data.byStatus?.RESOLVED || 0) + (data.byStatus?.resolved || 0) + (data.resolved || 0),
      escalated: (data.byStatus?.ESCALATED || 0) + (data.byStatus?.escalated || 0) + (data.escalated || 0),
      avgResolutionDays: data.avgResolutionDays || 0,
      trendData: Array.isArray(data.trendData) ? data.trendData : [],
      resolutionTimeDistribution: Array.isArray(data.resolutionTimeDistribution) ? data.resolutionTimeDistribution : [],
      byCategory: data.byCategory || {},
      byPriority: data.byPriority || {},
    };
  },

  getDashboardMetrics: async () => {
    const res = await api.get('/api/v1/grievances/metrics/dashboard');
    return res.data;
  },

  getAnalyticsMetrics: async () => {
    const res = await api.get('/api/v1/grievances/metrics/analytics');
    return res.data;
  },

  // ─── BULK ACTIONS ──────────────────────────────────────────────────
  bulkAssign: async (ids: string[], assignedTo: string, assignedTeam?: string) => {
    const res = await api.post('/api/v1/grievances/bulk/assign', { ids, assignedTo, assignedTeam });
    return res.data;
  },

  bulkAcknowledge: async (ids: string[]) => {
    const res = await api.post('/api/v1/grievances/bulk/acknowledge', { ids });
    return res.data;
  },

  bulkChangePriority: async (ids: string[], priority: string) => {
    const res = await api.post('/api/v1/grievances/bulk/priority', { ids, priority });
    return res.data;
  },

  bulkEscalate: async (ids: string[], escalatedTo: string, rationale: string) => {
    const res = await api.post('/api/v1/grievances/bulk/escalate', { ids, escalatedTo, rationale });
    return res.data;
  },
};
