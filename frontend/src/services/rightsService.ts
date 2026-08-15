import api from '@/lib/api';
import { RejectPayload, EscalatePayload, RequestInfoPayload, PartialFulfilPayload } from '@/components/rights/types'; // PHASE 5 CHANGE


export const rightsService = {
  getAll: async (params?: Record<string, unknown>) => {
    const res = await api.get('/api/v1/rights/requests', { params });
    return res.data;
  },
  getById: async (id: string) => {
    const res = await api.get(`/api/v1/rights/requests/${id}`);
    return res.data;
  },
  create: async (data: any) => {
    const res = await api.post('/api/v1/rights/requests', data);
    return res.data;
  },
  update: async (id: string, data: any) => {
    const res = await api.put(`/api/v1/rights/requests/${id}`, data);
    return res.data;
  },
  updateStatus: async (id: string, data: any) => {
    const res = await api.put(`/api/v1/rights/requests/${id}/status`, data);
    return res.data;
  },
  assign: async (id: string, data: any) => {
    const res = await api.put(`/api/v1/rights/requests/${id}/assign`, data);
    return res.data;
  },
  getWorkflow: async (id: string) => {
    const res = await api.get(`/api/v1/rights/requests/${id}/workflow`);
    return res.data;
  },
  getNotes: async (id: string) => {
    const res = await api.get(`/api/v1/rights/requests/${id}/notes`);
    return res.data;
  },
  addNote: async (id: string, data: any) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/notes`, data);
    return res.data;
  },
  getAttachments: async (id: string) => {
    const res = await api.get(`/api/v1/rights/requests/${id}/attachments`);
    return res.data;
  },
  addAttachment: async (id: string, data: FormData) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/attachments`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  getAttachmentSignedUrl: async (requestId: string, attachmentId: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/attachments/${attachmentId}/url`);
    return res.data;
  },
  getEvidenceSignedUrl: async (requestId: string, evidenceId: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/evidence/${evidenceId}/url`);
    return res.data;
  },
  getSignedUrlByPath: async (requestId: string, path: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/signed-url`, { params: { path } });
    return res.data;
  },
  downloadAttachment: async (requestId: string, id: string, fileName: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/attachments/${id}/download`, {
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
  viewAttachment: async (requestId: string, id: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/attachments/${id}/view`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: res.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank');
  },
  downloadEvidence: async (requestId: string, id: string, fileName: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/evidence/${id}/download`, {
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
  viewEvidence: async (requestId: string, id: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/evidence/${id}/view`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: res.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank');
  },
  downloadFileByPath: async (requestId: string, path: string, fileName: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/files/download`, {
      params: { path },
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
  viewFileByPath: async (requestId: string, path: string) => {
    const res = await api.get(`/api/v1/rights/requests/${requestId}/files/view`, {
      params: { path },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: res.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank');
  },
  getEvidence: async (id?: string) => {
    const res = await api.get(id ? `/api/v1/rights/requests/${id}/evidence` : '/api/v1/rights/evidence');
    return res.data;
  },
  addEvidence: async (id: string, data: FormData) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/evidence`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  verifyEvidence: async (requestId: string, evidenceId: string, verified: boolean) => {
    const res = await api.put(`/api/v1/rights/requests/${requestId}/evidence/${evidenceId}/verify`, { verified });
    return res.data;
  },
  getAuditTrail: async (id?: string) => {
    const res = await api.get(id ? `/api/v1/rights/requests/${id}/audit` : '/api/v1/rights/audit');
    return res.data;
  },
  downloadAuditReportPdf: async (id: string, caseNumber: string) => {
    const res = await api.get(`/api/v1/rights/requests/${id}/audit/report`, {
      params: { format: 'pdf' },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Audit_Report_${caseNumber}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  archive: async (id: string) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/archive`);
    return res.data;
  },
  getMetrics: async () => {
    const res = await api.get('/api/v1/rights/metrics');
    return res.data;
  },
  getAnalytics: async () => {
    const res = await api.get('/api/v1/rights/analytics');
    return res.data;
  },

  // PHASE 5 CHANGE
  approve: async (id: string) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/approve`);
    return res.data;
  },

  // PHASE 5 CHANGE
  reject: async (id: string, body: RejectPayload) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/reject`, body);
    return res.data;
  },

  // PHASE 5 CHANGE
  escalate: async (id: string, body: EscalatePayload) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/escalate`, body);
    return res.data;
  },

  // PHASE 5 CHANGE
  requestMoreInfo: async (id: string, body: RequestInfoPayload) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/request-info`, body);
    return res.data;
  },

  // PHASE 5 CHANGE
  partialFulfil: async (id: string, body: PartialFulfilPayload) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/partial-fulfil`, body);
    return res.data;
  },

  // PHASE 5 CHANGE
  generateExtract: async (id: string) => {
    const res = await api.post(`/api/v1/rights/requests/${id}/generate-extract`);
    return res.data;
  },

  // E2E Lifecycle Change
  updateWorkflowStep: async (requestId: string, stepId: string, status: string) => {
    const res = await api.put(`/api/v1/rights/requests/${requestId}/workflow/steps/${stepId}`, { status });
    return res.data;
  },
};
