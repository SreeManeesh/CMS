// ═══════════════════════════════════════════════════════════════
// Grievance Management Module — Frontend Types (Spec v1.0)
// ═══════════════════════════════════════════════════════════════

// ─── Enums ───────────────────────────────────────────────────────

export type GrievanceCategory =
  | 'DSAR_OUTCOME_DISPUTE'
  | 'DATA_BREACH_COMPLAINT'
  | 'CONSENT_DISPUTE'
  | 'AUTOMATED_DECISION_OBJECTION'
  | 'CROSS_BORDER_TRANSFER'
  | 'DATA_QUALITY_COMPLAINT'
  | 'GENERAL_DATA_PRIVACY'
  | 'SECURITY_INCIDENT_COMPLAINT';

export type GrievanceStatus =
  | 'RECEIVED'
  | 'ACKNOWLEDGED'
  | 'UNDER_INVESTIGATION'
  | 'ON_HOLD'
  | 'RESOLUTION_PROPOSED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED';

export type GrievancePriority = 'CRITICAL' | 'URGENT' | 'NORMAL';

export type GrievanceEscalationStatus = 'NOT_ESCALATED' | 'INTERNALLY_ESCALATED' | 'REGULATORY_ESCALATED';

export type Regulation = 'GDPR' | 'DPDP' | 'CCPA' | 'LGPD' | 'PIPEDA' | 'PIPL' | 'PDPL' | 'TAPA' | 'CUSTOM';

export type SubmissionChannel = 'GRV_WEB_PORTAL' | 'GRV_EMAIL' | 'GRV_API' | 'GRV_PHONE' | 'GRV_POST' | 'GRV_REGULATORY_REFERRAL';

export type InvestigationStepStatus = 'INV_NOT_STARTED' | 'INV_IN_PROGRESS' | 'INV_COMPLETED' | 'INV_NOT_APPLICABLE';

export type CommunicationType = 'ACKNOWLEDGEMENT' | 'INFORMATION_REQUEST' | 'RESOLUTION_NOTICE' | 'REJECTION_NOTICE' | 'COMPLAINANT_RESPONSE' | 'REGULATORY_NOTIFICATION' | 'INTERNAL_MEMO';

export type NoteType = 'GRV_NOTE_INTERNAL' | 'GRV_NOTE_EXTERNAL';

// ─── Category Info ───────────────────────────────────────────────

export const CATEGORY_INFO: Record<GrievanceCategory, { label: string; color: string; badgeColor: string; icon: string }> = {
  DSAR_OUTCOME_DISPUTE:        { label: 'DSAR Outcome Dispute',          color: 'hsl(0, 72%, 51%)',   badgeColor: 'bg-red-100 text-red-800',           icon: 'FileText' },
  DATA_BREACH_COMPLAINT:       { label: 'Data Breach Complaint',         color: 'hsl(25, 95%, 53%)',  badgeColor: 'bg-orange-100 text-orange-900',     icon: 'ShieldAlert' },
  CONSENT_DISPUTE:             { label: 'Consent Dispute',               color: 'hsl(45, 93%, 47%)',  badgeColor: 'bg-amber-100 text-amber-800',       icon: 'HandMetal' },
  AUTOMATED_DECISION_OBJECTION:{ label: 'Automated Decision Objection',  color: 'hsl(271, 91%, 65%)', badgeColor: 'bg-purple-100 text-purple-800',     icon: 'Bot' },
  CROSS_BORDER_TRANSFER:       { label: 'Cross-Border Transfer',         color: 'hsl(217, 91%, 60%)', badgeColor: 'bg-blue-100 text-blue-800',         icon: 'Globe' },
  DATA_QUALITY_COMPLAINT:      { label: 'Data Quality Complaint',        color: 'hsl(174, 72%, 56%)', badgeColor: 'bg-teal-100 text-teal-800',         icon: 'Database' },
  GENERAL_DATA_PRIVACY:        { label: 'General Data Privacy',          color: 'hsl(220, 13%, 46%)', badgeColor: 'bg-gray-100 text-gray-800',         icon: 'Lock' },
  SECURITY_INCIDENT_COMPLAINT: { label: 'Security Incident Complaint',   color: 'hsl(348, 83%, 47%)', badgeColor: 'bg-rose-100 text-rose-800',         icon: 'AlertTriangle' },
};

// ─── Status Info ───────────────────────────────────────────────

export const STATUS_INFO: Record<GrievanceStatus, { label: string; color: string; dotColor: string; order: number }> = {
  RECEIVED:             { label: 'Received',              color: 'hsl(220, 13%, 46%)', dotColor: 'bg-gray-500',    order: 1 },
  ACKNOWLEDGED:         { label: 'Acknowledged',          color: 'hsl(217, 91%, 60%)', dotColor: 'bg-blue-500',    order: 2 },
  UNDER_INVESTIGATION:  { label: 'Under Investigation',   color: 'hsl(45, 93%, 47%)',  dotColor: 'bg-amber-500',   order: 3 },
  ON_HOLD:              { label: 'On Hold',               color: 'hsl(25, 95%, 53%)',  dotColor: 'bg-orange-500',  order: 4 },
  RESOLUTION_PROPOSED:  { label: 'Resolution Proposed',   color: 'hsl(271, 68%, 71%)', dotColor: 'bg-purple-400',  order: 5 },
  RESOLVED:             { label: 'Resolved',              color: 'hsl(142, 71%, 45%)', dotColor: 'bg-green-500',   order: 6 },
  CLOSED:               { label: 'Closed',                color: 'hsl(142, 76%, 36%)', dotColor: 'bg-green-700',   order: 7 },
  REJECTED:             { label: 'Rejected',              color: 'hsl(0, 72%, 51%)',   dotColor: 'bg-red-500',     order: 0 },
};

// ─── Priority Info ───────────────────────────────────────────────

export const PRIORITY_INFO: Record<GrievancePriority, { label: string; color: string; badgeColor: string }> = {
  CRITICAL: { label: 'Critical', color: 'hsl(0, 72%, 51%)',   badgeColor: 'bg-red-100 text-red-800' },
  URGENT:   { label: 'Urgent',   color: 'hsl(45, 93%, 47%)',  badgeColor: 'bg-amber-100 text-amber-800' },
  NORMAL:   { label: 'Normal',   color: 'hsl(220, 13%, 70%)', badgeColor: 'bg-gray-100 text-gray-600' },
};

// ─── Regulation Info ───────────────────────────────────────────────

export const REGULATION_INFO: Record<string, { label: string; color: string; icon: string; ackHours: number; resDays: number }> = {
  GDPR:   { label: 'GDPR',       color: 'hsl(217, 91%, 60%)', icon: '🇪🇺', ackHours: 72,  resDays: 30 },
  DPDP:   { label: 'DPDP',       color: 'hsl(25, 95%, 53%)',  icon: '🇮🇳', ackHours: 48,  resDays: 30 },
  CCPA:   { label: 'CCPA/CPRA',  color: 'hsl(174, 72%, 56%)', icon: '🇺🇸', ackHours: 240, resDays: 45 },
  LGPD:   { label: 'LGPD',       color: 'hsl(142, 71%, 45%)', icon: '🇧🇷', ackHours: 0,   resDays: 15 },
  PIPEDA: { label: 'PIPEDA',     color: 'hsl(271, 91%, 65%)', icon: '🇨🇦', ackHours: 0,   resDays: 30 },
};

// ─── Status Transitions ───────────────────────────────────────────

export const STATUS_TRANSITIONS: Record<GrievanceStatus, GrievanceStatus[]> = {
  RECEIVED:            ['ACKNOWLEDGED', 'REJECTED'],
  ACKNOWLEDGED:        ['UNDER_INVESTIGATION', 'REJECTED'],
  UNDER_INVESTIGATION: ['ON_HOLD', 'RESOLUTION_PROPOSED', 'REJECTED'],
  ON_HOLD:             ['UNDER_INVESTIGATION', 'RESOLUTION_PROPOSED', 'REJECTED'],
  RESOLUTION_PROPOSED: ['RESOLVED', 'UNDER_INVESTIGATION'],
  RESOLVED:            ['CLOSED'],
  CLOSED:              [],
  REJECTED:            [],
};

// ─── Step Action Labels ───────────────────────────────────────────

export const STEP_ACTION_LABELS: Record<GrievanceStatus, string> = {
  RECEIVED:            'Acknowledge',
  ACKNOWLEDGED:        'Start Investigation',
  UNDER_INVESTIGATION: 'Propose Resolution',
  ON_HOLD:             'Resume Investigation',
  RESOLUTION_PROPOSED: 'Close Case',
  RESOLVED:            'Close Case',
  CLOSED:              '',
  REJECTED:            '',
};

// ─── Submission Channel Labels ───────────────────────────────────

export const CHANNEL_LABELS: Record<SubmissionChannel, string> = {
  GRV_WEB_PORTAL:        'Web Portal',
  GRV_EMAIL:             'Email',
  GRV_API:               'API',
  GRV_PHONE:             'Phone',
  GRV_POST:              'Post',
  GRV_REGULATORY_REFERRAL: 'Regulatory Referral',
};

// ─── Interfaces ───────────────────────────────────────────────

export interface GrievanceSla {
  ackDaysRemaining: number | null;
  resDaysRemaining: number;
  ackBreached: boolean;
  resBreached: boolean;
  slaColor: 'green' | 'amber' | 'deep-amber' | 'red';
  slaLabel: string;
}

export interface Grievance {
  id: string;
  caseNumber: string;
  subject: string;
  description?: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  country?: string;
  locale?: string;
  category: GrievanceCategory;
  regulation?: Regulation;
  secondaryRegulation?: Regulation;
  priority: GrievancePriority;
  status: GrievanceStatus;
  submissionChannel: SubmissionChannel;
  desiredOutcome?: string;
  relatedDsar?: string;
  relatedIncident?: string;
  validityCheck: string;
  vexatiousFlag: string;
  identityVerified: string;
  priorityOverrideBy?: string;
  priorityOverrideReason?: string;
  initialAssessment?: string;
  repeatComplainant: boolean;
  statutoryRightInvoked?: string;
  regulatoryAuthority?: string;
  priorRegulatoryContact: boolean;
  regulatoryReferenceNumber?: string;
  assignedTo?: string;
  assignedTeam?: string;
  escalationStatus: GrievanceEscalationStatus;
  ackSlaDeadline?: string;
  resSlaDeadline?: string;
  ackSlaBreached: boolean;
  resSlaBreached: boolean;
  acknowledgedAt?: string;
  investigationStartedAt?: string;
  resolutionProposedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  rejectedAt?: string;
  escalatedAt?: string;
  tenantId?: string;
  createdAt: string;
  updatedAt: string;
  breachDismissed?: boolean;
  slaPausedAt?: string;
  slaPausedDuration?: number;
  sla?: GrievanceSla;
  _count?: Record<string, number>;
}

export interface GrievanceCommunication {
  id: string;
  grievanceId: string;
  type: CommunicationType;
  direction: 'OUTBOUND' | 'INBOUND' | 'COMM_INTERNAL';
  subject?: string;
  body: string;
  sentBy?: string;
  receivedFrom?: string;
  deliveryStatus: string;
  attachmentIds: string[];
  createdAt: string;
}

export interface GrievanceEscalation {
  id: string;
  grievanceId: string;
  type: 'INTERNAL' | 'REGULATORY';
  escalatedTo: string;
  escalatedBy: string;
  rationale: string;
  urgencyLevel?: string;
  regulatoryAuthority?: string;
  referralPackageUrl?: string;
  regulatoryRefNumber?: string;
  status: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
  grievance?: Partial<Grievance>;
}

export interface GrievanceInvestigation {
  id: string;
  grievanceId: string;
  summary?: string;
  rootCause?: string;
  policyBreachFound: boolean;
  correctiveActionRequired: boolean;
  correctiveActionOwner?: string;
  correctiveActionDueDate?: string;
  correctiveActionDesc?: string;
  proposedResolution?: string;
  resolutionDetail?: string;
  remedyCompensation?: string;
  findingsApprovedBy?: string;
  findingsApprovedAt?: string;
}

export interface GrievanceInvestigationStep {
  id: string;
  grievanceId: string;
  stepNumber: number;
  taskName: string;
  responsibleRole?: string;
  status: InvestigationStepStatus;
  completedAt?: string;
  completedBy?: string;
  notes?: string;
  naReason?: string;
}

export interface GrievanceFile {
  id: string;
  grievanceId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  category: string;
  url: string;
  uploadedBy: string;
  isDeleted: boolean;
  createdAt: string;
  versions?: GrievanceFileVersion[];
}

export interface GrievanceFileVersion {
  id: string;
  versionNumber: number;
  url: string;
  fileSize: number;
  uploadedBy: string;
  createdAt: string;
}

export interface GrievanceNote {
  id: string;
  grievanceId: string;
  type: NoteType;
  content: string;
  createdBy: string;
  createdAt: string;
  attachments?: { id: string; fileName: string; url: string }[];
}

export interface GrievanceAuditEntry {
  id: string;
  grievanceId: string;
  caseNumber: string;
  event: string;
  performedBy: string;
  role?: string;
  details?: string;
  ipAddress?: string;
  previousHash?: string;
  entryHash: string;
  performedAt: string;
}

export interface DashboardMetrics {
  totalGrievances: number;
  newThisWeek: number;
  pendingCount: number;
  resolvedCount: number;
  slaBreaches: number;
  slaCompliance: number;
  avgResolutionDays: number;
  escalatedCount: number;
  newToday: number;
  lastMonthTotal: number;
  lastMonthResolved: number;
  lastMonthBreaches: number;
  byCategory: Record<string, number>;
  byRegulation: Record<string, number>;
  byPriority: Record<string, number>;
  pipeline: PipelineStage[];
  weeklyTrend: { name: string; count: number }[];
  slaPriorityData: SlaPriorityData[];
}

export interface PipelineStage {
  stage: string;
  count: number;
  color: string;
}

export interface SlaPriorityData {
  priority: string;
  total: number;
  breached: number;
  onTrackPct: number;
}

export interface AnalyticsMetrics {
  overallResolutionRate: number;
  avgInvestigationDays: number;
  regulatoryEscalationRate: number;
  repeatComplainantCount: number;
  repeatComplainantPct: number;
  regulationTrend: any[];
  resolutionByCategory: { category: string; total: number; resolved: number; rate: number }[];
  topSources: { source: string; count: number; pctOfTotal: number }[];
  escalationHeatmap: Record<string, Record<string, number>>;
  investigationDistribution: { range: string; count: number }[];
  repeatComplainants: any[];
  responseRate: { totalInfoRequests: number; responsesReceived: number; responsesPending: number; responseRate: number };
}
