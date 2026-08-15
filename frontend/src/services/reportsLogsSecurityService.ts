/**
 * Reports, Security & System Logs Services
 */

import api from '@/lib/api';
import { FEATURE_FLAGS } from '@/lib/featureFlags';

// ─── Reports ────────────────────────────────────────────────

export interface GeneratedReport {
  id: string;
  name: string;
  reportType: string;
  format: string;
  status: string;
  fileSize?: number | null;
  filePath?: string | null;
  generatedBy?: string;
  error?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  tenantId?: string | null;
}

export interface CreateReportPayload {
  name: string;
  reportType: string;
  format?: string;
  parameters?: Record<string, unknown>;
  tenantId?: string;
}

export const reportsService = {
  getAll: async (params?: { tenantId?: string; reportType?: string; limit?: number; offset?: number }) => {
    if (!FEATURE_FLAGS.reports) return null;
    const res = await api.get('/api/v1/reports', { params });
    return res.data as { data: GeneratedReport[]; total: number };
  },

  create: async (data: CreateReportPayload) => {
    if (!FEATURE_FLAGS.reports) return null;
    const res = await api.post('/api/v1/reports', data);
    return res.data as GeneratedReport;
  },

  download: async (report: Pick<GeneratedReport, 'id' | 'name' | 'format'>) => {
    if (!FEATURE_FLAGS.reports) return null;
    const res = await api.get(`/api/v1/reports/${report.id}/download`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    const ext = (report.format || 'PDF').toLowerCase();
    link.href = url;
    link.setAttribute('download', `${report.name || report.id}.${ext}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return true;
  },

  delete: async (id: string) => {
    if (!FEATURE_FLAGS.reports) return null;
    const res = await api.delete(`/api/v1/reports/${id}`);
    return res.data;
  },
};

// ─── Security ───────────────────────────────────────────────

export const securityService = {
  getEvents: async (params?: { tenantId?: string; limit?: number; offset?: number }) => {
    if (!FEATURE_FLAGS.security) return null;
    const res = await api.get('/api/v1/security/events', { params });
    return res.data;
  },

  getLoginActivity: async (tenantId?: string, days?: number) => {
    if (!FEATURE_FLAGS.security) return null;
    const res = await api.get('/api/v1/security/login-activity', { params: { tenantId, days } });
    return res.data;
  },

  getActiveSessions: async (tenantId?: string, limit?: number) => {
    if (!FEATURE_FLAGS.security) return null;
    const res = await api.get('/api/v1/security/sessions', { params: { tenantId, limit } });
    return res.data;
  },
};

// ─── System Logs ────────────────────────────────────────────

export const systemLogsService = {
  getAll: async (params?: {
    category?: string; search?: string; tenantId?: string;
    startDate?: string; endDate?: string;
    limit?: number; offset?: number;
  }) => {
    if (!FEATURE_FLAGS.logs) return null;
    const res = await api.get('/api/v1/logs', { params });
    return res.data;
  },

  export: async (params?: { category?: string; tenantId?: string; startDate?: string; endDate?: string }) => {
    if (!FEATURE_FLAGS.logs) return null;
    const res = await api.get('/api/v1/logs/export', { params });
    return res.data;
  },
};
