/**
 * Cookie Compliance & Business Value Assessment Service
 *
 * Wraps the /api/v1/cookie-assessment/* endpoints (10-stage pipeline,
 * 16-factor scoring, business value, exposure, findings, report).
 */

import api from '@/lib/api';

export const assessmentService = {
  getWorkflow: async () => {
    const res = await api.get('/api/v1/cookie-assessment/workflow');
    return res.data;
  },

  list: async (limit = 100) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments?limit=${limit}`);
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}`);
    return res.data;
  },

  create: async (data: {
    websiteUrl: string;
    annualRevenue?: number;
    revenueSource?: string;
    digitalContribution?: number;
    usdExchangeRate?: number;
    maxPages?: number;
    maxDepth?: number;
    sameOriginOnly?: boolean;
  }) => {
    const res = await api.post('/api/v1/cookie-assessment/assessments', data);
    return res.data;
  },

  remove: async (id: string) => {
    const res = await api.delete(`/api/v1/cookie-assessment/assessments/${id}`);
    return res.data;
  },

  getDiscovery: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/discovery`);
    return res.data;
  },

  getCookies: async (id: string, limit = 200) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/cookies?limit=${limit}`);
    return res.data;
  },

  getThirdParties: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/third-parties`);
    return res.data;
  },

  getCompliance: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/compliance`);
    return res.data;
  },

  getBusinessValue: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/business-value`);
    return res.data;
  },

  getExposure: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/exposure`);
    return res.data;
  },

  getFindings: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/findings`);
    return res.data;
  },

  getReport: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/report?format=json`);
    return res.data;
  },

  getReportHtml: async (id: string) => {
    const res = await api.get(`/api/v1/cookie-assessment/assessments/${id}/report?format=html`, {
      responseType: 'text',
    });
    return res.data as string;
  },
};
