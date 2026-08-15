import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Shield,
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Paperclip,
  Send,
  UserCheck,
  ArrowUpRight,
  XCircle,
  FileText,
  Download,
  Eye,
  History,
  Globe,
  Building,
  Edit,
  Save,
  RotateCcw,
  Fingerprint,
  Plus,
  ShieldAlert,
  Search,
} from "lucide-react";
import {
  Grievance,
  GrievanceCommunication,
  GrievanceEscalation,
  GrievanceInvestigation,
  GrievanceInvestigationStep,
  GrievanceFile,
  GrievanceNote,
  GrievanceAuditEntry,
  STATUS_INFO,
  CATEGORY_INFO,
  PRIORITY_INFO,
  REGULATION_INFO,
  CHANNEL_LABELS,
  STATUS_TRANSITIONS,
  STEP_ACTION_LABELS,
} from "./types";
import { grievancesService } from "@/services/grievancesService";
import { handleApiError } from "@/lib/errorHandler";
import { formatPiiDisplay } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface GrievanceCaseViewProps {
  caseId: string;
  onBack: () => void;
}

export function GrievanceCaseView({ caseId, onBack }: GrievanceCaseViewProps) {
  const { toast } = useToast();
  const { currentRole } = useAuth();
  const [grievance, setGrievance] = useState<Grievance | null>(null);
  const [communications, setCommunications] = useState<GrievanceCommunication[]>([]);
  const [escalations, setEscalations] = useState<GrievanceEscalation[]>([]);
  const [investigation, setInvestigation] = useState<GrievanceInvestigation | null>(null);
  const [steps, setSteps] = useState<GrievanceInvestigationStep[]>([]);
  const [notes, setNotes] = useState<GrievanceNote[]>([]);
  const [files, setFiles] = useState<GrievanceFile[]>([]);
  const [auditLog, setAuditLog] = useState<GrievanceAuditEntry[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState("details");

  // Input states
  const [newNote, setNewNote] = useState("");
  const [noteType, setNoteType] = useState<"GRV_NOTE_INTERNAL" | "GRV_NOTE_EXTERNAL">("GRV_NOTE_INTERNAL");
  const [commType, setCommType] = useState<string>("ACKNOWLEDGEMENT");
  const [commSubject, setCommSubject] = useState("");
  const [commBody, setCommBody] = useState("");

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPriorityModal, setShowPriorityModal] = useState(false);
  const [showEscalateInternalModal, setShowEscalateInternalModal] = useState(false);
  const [showEscalateRegulatoryModal, setShowEscalateRegulatoryModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showHoldModal, setShowHoldModal] = useState(false);

  // Form states
  const [assignee, setAssignee] = useState("");
  const [priorityInput, setPriorityInput] = useState<string>("NORMAL");
  const [priorityReason, setPriorityReason] = useState("");
  const [escalateTo, setEscalateTo] = useState("");
  const [escalateRationale, setEscalateRationale] = useState("");
  const [urgencyLevel, setUrgencyLevel] = useState("MEDIUM");
  const [regAuthority, setRegAuthority] = useState("");
  const [regRefNum, setRegRefNum] = useState("");
  const [referralUrl, setReferralUrl] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [holdReason, setHoldReason] = useState("");

  // Investigation Edit
  const [isEditingFindings, setIsEditingFindings] = useState(false);
  const [findingsSummary, setFindingsSummary] = useState("");
  const [findingsRootCause, setFindingsRootCause] = useState("PROCESS_FAILURE");
  const [findingsProposedResolution, setFindingsProposedResolution] = useState("UPHOLD_GRIEVANCE");
  const [findingsDetails, setFindingsDetails] = useState("");
  const [findingsCompensation, setFindingsCompensation] = useState("");

  const [verifyingAudit, setVerifyingAudit] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const loadAllCaseData = async () => {
    try {
      setIsLoading(true);
      const data = await grievancesService.getById(caseId);
      setGrievance(data);

      if (data) {
        // Load details tabs asynchronously
        const [commRes, escRes, invRes, noteRes, fileRes, auditRes] = await Promise.all([
          grievancesService.getCommunications(caseId),
          grievancesService.getEscalations(caseId),
          grievancesService.getInvestigation(caseId),
          grievancesService.getNotes(caseId),
          grievancesService.getFiles(caseId),
          grievancesService.getAuditLog(caseId),
        ]);

        setCommunications((commRes as GrievanceCommunication[]) || []);
        setEscalations((escRes as GrievanceEscalation[]) || []);
        setInvestigation(invRes?.investigation || null);
        setSteps(invRes?.steps || []);
        setNotes((noteRes as GrievanceNote[]) || []);
        setFiles((fileRes as GrievanceFile[]) || []);
        setAuditLog((auditRes as GrievanceAuditEntry[]) || []);

        // Prepopulate editing values
        if (invRes?.investigation) {
          setFindingsSummary(invRes.investigation.summary || "");
          setFindingsRootCause(invRes.investigation.rootCause || "PROCESS_FAILURE");
          setFindingsProposedResolution(invRes.investigation.proposedResolution || "UPHOLD_GRIEVANCE");
          setFindingsDetails(invRes.investigation.resolutionDetail || "");
          setFindingsCompensation(invRes.investigation.reremedyCompensation || "");
        }
      }
    } catch (err) {
      handleApiError(err, "Load Case Details");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (caseId) {
      loadAllCaseData();
    }
  }, [caseId]);

  if (isLoading || !grievance) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <p className="text-muted-foreground animate-pulse mb-2">Fetching comprehensive grievance records...</p>
        <RotateCcw className="h-6 w-6 text-primary animate-spin" />
      </div>
    );
  }

  const getAckProgressValue = () => {
    if (grievance.acknowledgedAt) return 100;
    if (grievance.ackSlaBreached) return 100;
    if (!grievance.ackSlaDeadline) return 0;
    const start = new Date(grievance.createdAt).getTime();
    const deadline = new Date(grievance.ackSlaDeadline).getTime();
    const total = deadline - start;
    if (total <= 0) return 100;
    const elapsed = Date.now() - start;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  };

  const getResProgressValue = () => {
    if (["RESOLVED", "CLOSED"].includes(grievance.status)) return 100;
    if (grievance.resSlaBreached) return 100;
    if (!grievance.resSlaDeadline) return 0;
    const start = new Date(grievance.createdAt).getTime();
    let deadline = new Date(grievance.resSlaDeadline).getTime();
    if (grievance.slaPausedDuration) {
      deadline += grievance.slaPausedDuration;
    }
    if (grievance.slaPausedAt) {
      deadline += (Date.now() - new Date(grievance.slaPausedAt).getTime());
    }
    const total = deadline - start;
    if (total <= 0) return 100;
    const elapsed = Date.now() - start;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  };

  const getAckSlaColorClass = () => {
    if (grievance.ackSlaBreached) return "[&>div]:bg-red-500";
    if (grievance.ackSlaDeadline && !grievance.acknowledgedAt) {
      const remaining = new Date(grievance.ackSlaDeadline).getTime() - Date.now();
      if (remaining <= 12 * 60 * 60 * 1000) {
        return "[&>div]:bg-amber-500";
      }
    }
    return "[&>div]:bg-green-600";
  };

  const getResSlaColorClass = () => {
    if (grievance.resSlaBreached) return "[&>div]:bg-red-500";
    const color = grievance.sla?.slaColor;
    if (color === 'red') return "[&>div]:bg-red-500";
    if (color === 'amber' || color === 'deep-amber') return "[&>div]:bg-amber-500";
    return "[&>div]:bg-green-600";
  };

  // ─── HANDLERS FOR FILE UPLOAD & VIEW ────────────────────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "FILE_OTHER");

      await grievancesService.uploadFile(caseId, formData);
      toast({
        title: "Success",
        description: "File uploaded successfully.",
      });
      // Refresh list
      const updatedFiles = await grievancesService.getFiles(caseId);
      setFiles(updatedFiles as GrievanceFile[]);
    } catch (error) {
      handleApiError(error, "Uploading File");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleViewFile = async (file: GrievanceFile) => {
    try {
      toast({
        title: "Opening File",
        description: "Loading file preview...",
      });
      await grievancesService.viewFile(caseId, file.id);
    } catch (error) {
      handleApiError(error, "Viewing File");
    }
  };

  const handleDownloadFile = async (file: GrievanceFile) => {
    try {
      toast({
        title: "Downloading File",
        description: "Starting download...",
      });
      await grievancesService.downloadFile(caseId, file.id, file.fileName);
    } catch (error) {
      handleApiError(error, "Downloading File");
    }
  };

  // ─── HANDLERS FOR QUICK ACTIONS ───────────────────────────────────
  const handleAcknowledge = async () => {
    try {
      await grievancesService.acknowledge(caseId);
      toast({ title: "Case Acknowledged", description: "Formal acknowledgment timestamped and complainant notified." });
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Acknowledge Case");
    }
  };

  const handleStartInvestigation = async () => {
    try {
      await grievancesService.startInvestigation(caseId);
      toast({ title: "Investigation Started", description: "Auto-generated 10-step regulatory checklist created." });
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Start Investigation");
    }
  };

  const handleHoldSubmit = async () => {
    try {
      await grievancesService.putOnHold(caseId, holdReason);
      toast({ title: "Case Paused", description: "SLA timer paused. Status changed to On Hold." });
      setShowHoldModal(false);
      setHoldReason("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Pause Case");
    }
  };

  const handleProposeResolution = async () => {
    try {
      await grievancesService.proposeResolution(caseId);
      toast({ title: "Resolution Proposed", description: "Draft resolution proposed to complainant. SLA countdown paused." });
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Propose Resolution");
    }
  };

  const handleResolve = async () => {
    try {
      await grievancesService.resolve(caseId);
      toast({ title: "Case Resolved", description: "Grievance marked as resolved." });
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Resolve Case");
    }
  };

  const handleClose = async () => {
    try {
      await grievancesService.close(caseId);
      toast({ title: "Case Closed", description: "Case closed permanently and archived." });
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Close Case");
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectReason) return;
    try {
      await grievancesService.reject(caseId, rejectReason);
      toast({ title: "Grievance Rejected", description: "Rejection validated and complainant notified." });
      setShowRejectModal(false);
      setRejectReason("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Reject Case");
    }
  };

  const handleAssignSubmit = async () => {
    if (!assignee) return;
    try {
      await grievancesService.assign(caseId, assignee);
      toast({ title: "Handler Assigned", description: `Case successfully assigned to ${assignee}` });
      setShowAssignModal(false);
      setAssignee("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Assign Handler");
    }
  };

  const handlePrioritySubmit = async () => {
    if (!priorityReason) return;
    try {
      await grievancesService.changePriority(caseId, priorityInput, priorityReason);
      toast({ title: "Priority Updated", description: `Priority changed to ${priorityInput}` });
      setShowPriorityModal(false);
      setPriorityReason("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Change Priority");
    }
  };

  const handleEscalateInternalSubmit = async () => {
    if (!escalateTo || !escalateRationale) return;
    try {
      await grievancesService.escalateInternal(caseId, {
        escalatedTo: escalateTo,
        rationale: escalateRationale,
        urgencyLevel,
      });
      toast({ title: "Internal Escalation Complete", description: "Case escalated to leadership." });
      setShowEscalateInternalModal(false);
      setEscalateTo("");
      setEscalateRationale("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Internal Escalation");
    }
  };

  const handleEscalateRegulatorySubmit = async () => {
    if (!regAuthority || !escalateRationale) return;
    try {
      await grievancesService.escalateRegulatory(caseId, {
        regulatoryAuthority: regAuthority,
        rationale: escalateRationale,
        regulatoryRefNumber: regRefNum || undefined,
        referralPackageUrl: referralUrl || undefined,
      });
      toast({ title: "Regulatory Escalation Complete", description: "Referral package logged with supervisory authority." });
      setShowEscalateRegulatoryModal(false);
      setRegAuthority("");
      setRegRefNum("");
      setReferralUrl("");
      setEscalateRationale("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Regulatory Escalation");
    }
  };

  // ─── INVESTIGATION STEP CONTROLS ───────────────────────────────────
  const handleUpdateStepStatus = async (stepId: string, newStatus: string, notesText?: string) => {
    try {
      await grievancesService.updateInvestigationStep(caseId, stepId, {
        status: newStatus,
        notes: notesText,
      });
      toast({ title: "Checklist Updated", description: "Step status synchronized successfully." });
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Update Investigation Step");
    }
  };

  const handleSaveFindings = async () => {
    try {
      await grievancesService.updateInvestigation(caseId, {
        summary: findingsSummary,
        rootCause: findingsRootCause,
        proposedResolution: findingsProposedResolution,
        resolutionDetail: findingsDetails,
        remedyCompensation: findingsCompensation,
      });
      toast({ title: "Findings Recorded", description: "Investigation review updated and findings logged." });
      setIsEditingFindings(false);
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Update Findings");
    }
  };

  // ─── NOTES & COMMUNICATIONS ───────────────────────────────────────
  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    try {
      await grievancesService.addNote(caseId, {
        type: noteType,
        content: newNote,
      });
      toast({ title: "Note Logged", description: "Case log entry recorded." });
      setNewNote("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Add Note");
    }
  };

  const handleSendCommunication = async () => {
    if (!commSubject || !commBody) return;
    try {
      await grievancesService.addCommunication(caseId, {
        type: commType,
        subject: commSubject,
        body: commBody,
        direction: "OUTBOUND",
      });
      toast({ title: "Message Sent", description: "Formal notification sent to complainant via email." });
      setCommSubject("");
      setCommBody("");
      loadAllCaseData();
    } catch (err) {
      handleApiError(err, "Add Communication");
    }
  };

  // ─── AUDIT INTEGRITY CHECK ─────────────────────────────────────────
  const handleVerifyAuditChain = async () => {
    try {
      setVerifyingAudit(true);
      const res = await grievancesService.verifyAuditLog(caseId);
      if (res && res.valid) {
        toast({
          title: "Hash Integrity Verified",
          description: "All audit events are validated. SHA-256 hash chaining remains untampered.",
          variant: "default",
        });
      } else {
        toast({
          title: "Integrity Verification Failed",
          description: "Warning: Discrepancy detected in hash calculations. Trail may have been altered.",
          variant: "destructive",
        });
      }
    } catch (err) {
      handleApiError(err, "Verify Chain Integrity");
    } finally {
      setVerifyingAudit(false);
    }
  };

  const handleDismissBreach = async () => {
    try {
      await grievancesService.dismissBreach(caseId);
      toast({
        title: "Breach Warning Dismissed",
        description: "Breach assessment dismissal has been logged in the immutable audit trail.",
      });
      setGrievance(prev => prev ? { ...prev, breachDismissed: true } : null);
    } catch (err) {
      handleApiError(err, "Dismiss Breach Assessment");
    }
  };

  // Formatting utils
  const infoStatus = STATUS_INFO[grievance.status] || { label: grievance.status, color: "#6b7280" };
  const infoPriority = PRIORITY_INFO[grievance.priority] || { label: grievance.priority, color: "#6b7280" };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ─── HEADER BAR ────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-card border border-border p-4 rounded-xl shadow-sm">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black text-foreground">
                {grievance.caseNumber || grievance.id}
              </h2>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold`} style={{ backgroundColor: infoStatus.color?.replace("hsl(", "hsla(").replace(")", ", 0.15)"), color: infoStatus.color }}>
                {infoStatus.label}
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold`} style={{ backgroundColor: infoPriority.color?.replace("hsl(", "hsla(").replace(")", ", 0.15)"), color: infoPriority.color }}>
                {infoPriority.label}
              </span>
              {grievance.escalationStatus !== "NOT_ESCALATED" && (
                <Badge variant="destructive" className="font-bold flex items-center gap-1">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {grievance.escalationStatus.replace("_", " ")}
                </Badge>
              )}
            </div>
            <p className="text-sm font-semibold text-foreground">{grievance.subject}</p>
          </div>
        </div>

        {/* Dynamic transition action triggers */}
        <div className="flex flex-wrap items-center gap-2">
          {grievance.status === "RECEIVED" && (
            <Button size="sm" onClick={handleAcknowledge}>Acknowledge Case</Button>
          )}
          {grievance.status === "ACKNOWLEDGED" && (
            <Button size="sm" onClick={handleStartInvestigation}>Start Investigation</Button>
          )}
          {grievance.status === "UNDER_INVESTIGATION" && (
            <>
              <Button size="sm" variant="outline" onClick={() => setShowHoldModal(true)}>Pause / On Hold</Button>
              <Button size="sm" onClick={handleProposeResolution}>Propose Resolution</Button>
            </>
          )}
          {grievance.status === "ON_HOLD" && (
            <Button size="sm" onClick={handleStartInvestigation}>Resume Investigation</Button>
          )}
          {grievance.status === "RESOLUTION_PROPOSED" && (
            <Button size="sm" onClick={handleResolve}>Approve Resolution</Button>
          )}
          {grievance.status === "RESOLVED" && (
            <Button size="sm" onClick={handleClose}>Archive & Close</Button>
          )}
          {!["CLOSED", "REJECTED"].includes(grievance.status) && (
            <Button size="sm" variant="destructive" onClick={() => setShowRejectModal(true)}>Reject Grievance</Button>
          )}
        </div>
      </div>

      {/* ─── DUAL SLA TIMELINE PROGRESS ────────────────────────────────── */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Acknowledgement SLA</p>
              <div className="flex items-baseline justify-between mt-1 mb-2">
                <span className={`text-base font-black ${grievance.ackSlaBreached ? "text-red-500" : "text-green-600"}`}>
                  {grievance.ackSlaBreached ? "BREACHED" : grievance.acknowledgedAt ? "ACKNOWLEDGED ON-TRACK" : "AWAITING"}
                </span>
                <span className="text-xs text-muted-foreground">Deadline: {grievance.ackSlaDeadline ? new Date(grievance.ackSlaDeadline).toLocaleString() : "None"}</span>
              </div>
              <Progress value={getAckProgressValue()} className={getAckSlaColorClass()} />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Resolution SLA</p>
              <div className="flex items-baseline justify-between mt-1 mb-2">
                <span className={`text-base font-black ${grievance.resSlaBreached ? "text-red-500" : "text-green-600"}`}>
                  {grievance.resSlaBreached ? "BREACHED" : ["RESOLVED", "CLOSED"].includes(grievance.status) ? "COMPLETED" : "ON TRACK"}
                </span>
                <span className="text-xs text-muted-foreground">Deadline: {grievance.resSlaDeadline ? new Date(grievance.resSlaDeadline).toLocaleString() : "None"}</span>
              </div>
              <Progress value={getResProgressValue()} className={getResSlaColorClass()} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── TABBED WORKSPACE ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Work Area */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
            <TabsList className="grid w-full grid-cols-6 h-auto p-1 bg-muted/50">
              <TabsTrigger value="details" className="text-xs font-bold py-2">Details</TabsTrigger>
              <TabsTrigger value="investigation" className="text-xs font-bold py-2">Checklist</TabsTrigger>
              <TabsTrigger value="comms" className="text-xs font-bold py-2">Communications</TabsTrigger>
              <TabsTrigger value="notes" className="text-xs font-bold py-2">Internal Notes</TabsTrigger>
              <TabsTrigger value="files" className="text-xs font-bold py-2">Evidence Files</TabsTrigger>
              <TabsTrigger value="audit" className="text-xs font-bold py-2">Audit Logs</TabsTrigger>
            </TabsList>

            {/* DETAILS TAB */}
            <TabsContent value="details" className="mt-4 space-y-4">
              {/* Breach Assessment Warning Banner */}
              {(grievance.category === "DATA_BREACH_COMPLAINT" || grievance.category === "SECURITY_INCIDENT_COMPLAINT") &&
                !grievance.relatedIncident &&
                !grievance.breachDismissed && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm backdrop-blur-md">
                    <div className="flex items-start gap-3">
                      <ShieldAlert className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <h4 className="text-sm font-black text-amber-500 tracking-wide uppercase">
                          Data Breach Assessment Warning
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          This case is classified as a data breach or security incident complaint, but has no linked system security incident.
                          Please associate it with an active incident in the registry, or perform a compliance risk assessment.
                        </p>
                      </div>
                    </div>
                    {(currentRole?.name?.toLowerCase() === "admin" || currentRole?.name?.toLowerCase() === "dpo") && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDismissBreach}
                        className="border-amber-500/30 text-amber-500 hover:bg-amber-500/10 hover:text-amber-500 transition-all duration-300 font-bold shrink-0 self-end md:self-center"
                      >
                        Dismiss Alert
                      </Button>
                    )}
                  </div>
                )}

              {/* Complainant Cards */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-1.5"><User className="h-4 w-4" /> Complainant Details</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-muted-foreground">Complainant Name</p>
                    <p className="font-bold text-foreground text-sm mt-0.5">{grievance.userName || "Anonymous"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Intake Channel</p>
                    <Badge variant="outline" className="mt-0.5">{CHANNEL_LABELS[grievance.submissionChannel] || grievance.submissionChannel}</Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Email</p>
                    <p className="font-medium text-foreground mt-0.5">
                      {formatPiiDisplay(grievance.userEmail, "-")}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium text-foreground mt-0.5">
                      {formatPiiDisplay(grievance.userPhone, "-")}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Region / Country</p>
                    <p className="font-medium text-foreground capitalize mt-0.5">{grievance.country || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Frequency Status</p>
                    <Badge variant={grievance.repeatComplainant ? "destructive" : "outline"} className="mt-0.5">
                      {grievance.repeatComplainant ? "Repeat Complainant (Flagged)" : "First Time Complainant"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Assessment Panel */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-1.5"><Shield className="h-4 w-4" /> Case Intake Assessment</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-muted-foreground">Validity Check</p>
                    <Badge variant={grievance.validityCheck === "VALID" ? "default" : grievance.validityCheck === "INVALID" ? "destructive" : "outline"} className="mt-1">
                      {grievance.validityCheck}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Vexatious Status</p>
                    <Badge variant={grievance.vexatiousFlag === "FLAGGED" ? "destructive" : "outline"} className="mt-1">
                      {grievance.vexatiousFlag}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Complainant Verification</p>
                    <Badge variant={grievance.identityVerified === "ID_YES" ? "default" : "outline"} className="mt-1">
                      {grievance.identityVerified === "ID_YES" ? "VERIFIED" : grievance.identityVerified === "ID_PENDING" ? "PENDING" : "UNVERIFIED"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Regulatory Invocation */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-1.5"><Globe className="h-4 w-4" /> Regulatory Overview</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-muted-foreground">Primary Regulation</p>
                    <p className="font-bold text-sm mt-0.5">{grievance.regulation || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Statutory Right Invoked</p>
                    <p className="font-medium mt-0.5">{grievance.statutoryRightInvoked || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Supervisory Authority Name</p>
                    <p className="font-medium mt-0.5">{grievance.regulatoryAuthority || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Reference / Referral Code</p>
                    <p className="font-medium mt-0.5">{grievance.regulatoryReferenceNumber || "-"}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Subject description */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold">Grievance Statements & Desired Outcome</CardTitle></CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div>
                    <p className="font-bold text-muted-foreground uppercase tracking-widest text-[9px] mb-1">Subject Matter</p>
                    <p className="text-sm p-3 bg-muted/30 rounded-lg text-foreground border border-border">{grievance.description || "No description provided."}</p>
                  </div>
                  <div>
                    <p className="font-bold text-muted-foreground uppercase tracking-widest text-[9px] mb-1">Desired Remediations</p>
                    <p className="text-sm p-3 bg-muted/30 rounded-lg text-foreground border border-border">{grievance.desiredOutcome || "None documented."}</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* INVESTIGATION TAB */}
            <TabsContent value="investigation" className="mt-4 space-y-4">
              {/* Checklist checklist */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold">Regulatory Investigation Step Tracker</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {steps.length > 0 ? (
                      steps.map((step) => (
                        <div key={step.id} className="flex flex-col md:flex-row md:items-center justify-between p-3 border border-border rounded-lg bg-muted/10 gap-3 text-xs">
                          <div className="flex items-start gap-2.5">
                            <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary shrink-0">
                              {step.stepNumber}
                            </span>
                            <div>
                              <p className="font-bold text-foreground">{step.taskName}</p>
                              {step.notes && <p className="text-[10px] text-muted-foreground mt-0.5">Notes: {step.notes}</p>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Select
                              value={step.status}
                              onValueChange={(val) => handleUpdateStepStatus(step.id, val)}
                            >
                              <SelectTrigger className="w-[140px] h-8 text-xs font-semibold">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="INV_NOT_STARTED">Not Started</SelectItem>
                                <SelectItem value="INV_IN_PROGRESS">In Progress</SelectItem>
                                <SelectItem value="INV_COMPLETED">Completed</SelectItem>
                                <SelectItem value="INV_NOT_APPLICABLE">Not Applicable</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-xs text-muted-foreground">
                        No active investigation plan initialized. Trigger 'Start Investigation' to populate.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Findings form */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-semibold">DPO Audit & Corrective Findings Record</CardTitle>
                  {!isEditingFindings && (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => setIsEditingFindings(true)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  {isEditingFindings ? (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">Executive Summary of Investigation</label>
                        <Textarea
                          placeholder="Document your evidence review findings..."
                          value={findingsSummary}
                          onChange={(e) => setFindingsSummary(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-muted-foreground block mb-1">Root Cause Classification</label>
                          <Select value={findingsRootCause} onValueChange={setFindingsRootCause}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PROCESS_FAILURE">Process Failure</SelectItem>
                              <SelectItem value="SYSTEM_ERROR">System Error</SelectItem>
                              <SelectItem value="HUMAN_ERROR">Human Error</SelectItem>
                              <SelectItem value="POLICY_GAP">Policy Gap</SelectItem>
                              <SelectItem value="THIRD_PARTY_FAILURE">Third Party Failure</SelectItem>
                              <SelectItem value="NO_FAULT_FOUND">No Fault Found</SelectItem>
                              <SelectItem value="ROOT_OTHER">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-muted-foreground block mb-1">Proposed Remedy Type</label>
                          <Select value={findingsProposedResolution} onValueChange={setFindingsProposedResolution}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UPHOLD_GRIEVANCE">Uphold Grievance</SelectItem>
                              <SelectItem value="PARTIAL_UPHOLD">Partial Uphold</SelectItem>
                              <SelectItem value="REJECT_GRIEVANCE">Reject Grievance</SelectItem>
                              <SelectItem value="REFER_TO_REGULATOR">Refer to Regulator</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">Remedy Compensation details</label>
                        <Input
                          placeholder="e.g. details of fee waivers, fines paid..."
                          value={findingsCompensation}
                          onChange={(e) => setFindingsCompensation(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">Resolution Detail</label>
                        <Textarea
                          placeholder="Details of corrective action, changes implemented..."
                          value={findingsDetails}
                          onChange={(e) => setFindingsDetails(e.target.value)}
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setIsEditingFindings(false)}>Cancel</Button>
                        <Button size="sm" onClick={handleSaveFindings}>Save Checklist</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Findings Summary</p>
                        <p className="font-medium text-foreground mt-0.5 p-2 bg-muted/20 border border-border rounded">{investigation?.summary || "No findings recorded yet."}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Root Cause</p>
                        <p className="font-bold text-foreground mt-0.5">{investigation?.rootCause || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Remedy Classification</p>
                        <p className="font-bold text-foreground mt-0.5">{investigation?.proposedResolution || "N/A"}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Remedy Details</p>
                        <p className="font-medium text-foreground mt-0.5">{investigation?.resolutionDetail || "-"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Compensation / Action Taken</p>
                        <p className="font-medium text-foreground mt-0.5">{investigation?.remedyCompensation || "-"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">DPO Approval Status</p>
                        <p className="font-medium text-foreground mt-0.5">
                          {investigation?.findingsApprovedAt ? `Approved by ${investigation.findingsApprovedBy} on ${new Date(investigation.findingsApprovedAt).toLocaleDateString()}` : "Awaiting Sign-off"}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* COMMUNICATIONS TAB */}
            <TabsContent value="comms" className="mt-4 space-y-4">
              {/* Add outgoing */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-1.5"><Send className="h-4 w-4" /> Send Regulatory Correspondence</CardTitle></CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1">Message Template Category</label>
                      <Select value={commType} onValueChange={setCommType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACKNOWLEDGEMENT">Formal Acknowledgement</SelectItem>
                          <SelectItem value="INFORMATION_REQUEST">Complainant Info Request (SLA Paused)</SelectItem>
                          <SelectItem value="RESOLUTION_NOTICE">Proposed Resolution Notice</SelectItem>
                          <SelectItem value="REJECTION_NOTICE">Rejection & Sign-off Notice</SelectItem>
                          <SelectItem value="REGULATORY_NOTIFICATION">Supervisory Notification Log</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1">Subject</label>
                      <Input
                        placeholder="Formal email subject..."
                        value={commSubject}
                        onChange={(e) => setCommSubject(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Email Body Text</label>
                    <Textarea
                      placeholder="Draft correspondence text to send to complainant..."
                      className="min-h-[120px]"
                      value={commBody}
                      onChange={(e) => setCommBody(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button size="sm" onClick={handleSendCommunication} disabled={!commSubject || !commBody}>
                      Dispatch Message
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Log list */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold">Correspondence History Trail</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {communications.length > 0 ? (
                    communications.map((comm) => (
                      <div key={comm.id} className="p-3 border border-border rounded-lg bg-muted/10 text-xs relative flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black ${comm.direction === "OUTBOUND" ? "bg-blue-50 text-blue-800" :
                              comm.direction === "INBOUND" ? "bg-green-50 text-green-800" : "bg-gray-100 text-gray-800"
                            }`}>
                            {comm.direction} • {comm.type.replace("_", " ")}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{new Date(comm.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="font-bold text-foreground">{comm.subject || "No Subject"}</p>
                        <p className="text-foreground/80 p-2 bg-background border border-border/40 rounded leading-relaxed whitespace-pre-wrap">{comm.body}</p>
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                          <span>Sender: {comm.sentBy || comm.receivedFrom || "System"}</span>
                          <span className="font-bold uppercase tracking-wider text-green-600">{comm.deliveryStatus}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-xs text-muted-foreground">No correspondence logged.</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* NOTES TAB */}
            <TabsContent value="notes" className="mt-4 space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-1.5"><MessageSquare className="h-4 w-4" /> Add Team Memo</CardTitle></CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="flex items-center gap-3">
                    <Button
                      size="sm"
                      variant={noteType === "GRV_NOTE_INTERNAL" ? "default" : "outline"}
                      onClick={() => setNoteType("GRV_NOTE_INTERNAL")}
                    >
                      Internal Team Memo
                    </Button>
                    <Button
                      size="sm"
                      variant={noteType === "GRV_NOTE_EXTERNAL" ? "default" : "outline"}
                      onClick={() => setNoteType("GRV_NOTE_EXTERNAL")}
                    >
                      External Note
                    </Button>
                  </div>
                  <Textarea
                    placeholder="Enter case notes, evidence commentary, or internal observations..."
                    className="min-h-[80px]"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button size="sm" onClick={handleAddNote} disabled={!newNote.trim()}>
                      Save Memo
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Notes List */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold">Memo Logs</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {notes.length > 0 ? (
                    notes.map((n) => (
                      <div key={n.id} className="p-3 border border-border rounded-lg bg-card text-xs flex flex-col gap-2 relative">
                        <div className="flex items-center justify-between">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${n.type === "GRV_NOTE_INTERNAL" ? "bg-violet-100 text-violet-800" : "bg-amber-100 text-amber-800"}`}>
                            {n.type === "GRV_NOTE_INTERNAL" ? "INTERNAL ONLY" : "EXTERNAL REMARK"}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-foreground whitespace-pre-wrap leading-relaxed">{n.content}</p>
                        <div className="text-[10px] text-muted-foreground text-right">
                          <span>Logged by: {n.createdBy}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-xs text-muted-foreground">No case notes logged.</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* EVIDENCE FILES TAB */}
            <TabsContent value="files" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-semibold">Evidence Documents</CardTitle>
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      {isUploading ? "Uploading..." : "Add File"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {files.length > 0 ? (
                      files.map((file) => (
                        <div key={file.id} className="p-3 border border-border rounded-lg flex items-center justify-between text-xs hover:bg-muted/10 transition-colors">
                          <div className="flex items-center gap-2.5">
                            <FileText className="h-5 w-5 text-primary" />
                            <div>
                              <p className="font-bold text-foreground">{file.fileName}</p>
                              <p className="text-[10px] text-muted-foreground">Category: {file.category.replace("FILE_", "")} • {(file.fileSize / 1024).toFixed(0)} KB</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={() => handleViewFile(file)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={() => handleDownloadFile(file)}>
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div
                        className="text-center py-8 text-xs text-muted-foreground border-2 border-dashed border-border rounded-lg bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Drag & Drop case attachments here, or click to browse.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* AUDIT LOG TAB */}
            <TabsContent value="audit" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-semibold">Hash-Chained Action Audit Trail</CardTitle>
                  <Button size="sm" variant="outline" className="text-xs" onClick={handleVerifyAuditChain} disabled={verifyingAudit}>
                    <Shield className="h-4 w-4 mr-1.5 text-violet-500" />
                    {verifyingAudit ? "Verifying hashes..." : "Verify Audit Chain Integrity"}
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {auditLog.length > 0 ? (
                      auditLog.map((log) => (
                        <div key={log.id} className="p-3 border border-border rounded-lg bg-muted/10 text-xs flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-foreground uppercase tracking-widest text-[9px]">{log.event}</span>
                            <span className="text-[10px] text-muted-foreground">{new Date(log.performedAt).toLocaleString()}</span>
                          </div>
                          <p className="text-foreground/80">{log.details}</p>
                          <div className="flex items-center justify-between text-[8px] text-muted-foreground border-t border-border/20 pt-1.5 font-mono">
                            <span className="truncate max-w-[200px]">Prev Hash: {log.previousHash || "Genesis Node"}</span>
                            <span className="truncate max-w-[200px]">Node Hash: {log.entryHash}</span>
                          </div>
                          <div className="text-[10px] text-muted-foreground text-right">
                            <span>Actor: {log.performedBy} ({log.role || "DPO"})</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-xs text-muted-foreground">No events recorded.</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Sidebar - Sidebar Metadata and quick triggers */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Quick Actions Panel</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              <Button variant="outline" className="w-full text-xs justify-start" onClick={() => setShowAssignModal(true)}>
                <UserCheck className="h-4 w-4 mr-2" /> Assign Handler
              </Button>
              <Button variant="outline" className="w-full text-xs justify-start" onClick={() => setShowPriorityModal(true)}>
                <AlertTriangle className="h-4 w-4 mr-2" /> Adjust Priority Level
              </Button>
              <Button variant="outline" className="w-full text-xs justify-start text-destructive hover:text-destructive" onClick={() => setShowEscalateInternalModal(true)}>
                <ArrowUpRight className="h-4 w-4 mr-2" /> Escalate Internally
              </Button>
              <Button variant="outline" className="w-full text-xs justify-start text-destructive hover:text-destructive" onClick={() => setShowEscalateRegulatoryModal(true)}>
                <Building className="h-4 w-4 mr-2" /> Escalate to Authority
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Case Information Details</CardTitle></CardHeader>
            <CardContent className="space-y-3.5 text-xs text-foreground">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Case Number:</span>
                <span className="font-bold">{grievance.caseNumber || grievance.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date Opened:</span>
                <span className="font-semibold">{new Date(grievance.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Category:</span>
                <span className="font-semibold text-right">{CATEGORY_INFO[grievance.category as keyof typeof CATEGORY_INFO]?.label || grievance.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Assigned Handler:</span>
                <span className="font-bold text-primary">{grievance.assignedTo || "Unassigned"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Escalation State:</span>
                <span className="font-semibold">{grievance.escalationStatus.replace("_", " ")}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ─── MODALS ────────────────────────────────────────────────────── */}

      {/* Assign Modal */}
      <Dialog open={showAssignModal} onOpenChange={setShowAssignModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle>Assign Handler</DialogTitle></DialogHeader>
          <div className="py-4 text-xs space-y-3">
            <label className="font-bold text-muted-foreground block">Select User / Handler ID</label>
            <Input placeholder="Enter username or email ID..." value={assignee} onChange={(e) => setAssignee(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowAssignModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAssignSubmit} disabled={!assignee}>Save Assignee</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Priority Modal */}
      <Dialog open={showPriorityModal} onOpenChange={setShowPriorityModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle>Change Case Priority Override</DialogTitle></DialogHeader>
          <div className="py-4 text-xs space-y-4">
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Override Priority</label>
              <Select value={priorityInput} onValueChange={setPriorityInput}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NORMAL">Normal</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Override Reason (Required)</label>
              <Input placeholder="Justify changing priority override..." value={priorityReason} onChange={(e) => setPriorityReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowPriorityModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handlePrioritySubmit} disabled={!priorityReason}>Apply Override</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalate Internal Modal */}
      <Dialog open={showEscalateInternalModal} onOpenChange={setShowEscalateInternalModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle className="text-destructive">Escalate Internally</DialogTitle></DialogHeader>
          <div className="py-4 text-xs space-y-4">
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Target Leadership Role / Handler</label>
              <Input placeholder="e.g. Legal Lead, DPO..." value={escalateTo} onChange={(e) => setEscalateTo(e.target.value)} />
            </div>
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Urgency Priority</label>
              <Select value={urgencyLevel} onValueChange={setUrgencyLevel}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low Urgency</SelectItem>
                  <SelectItem value="MEDIUM">Medium Urgency</SelectItem>
                  <SelectItem value="HIGH">High Urgency</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Rationale Description</label>
              <Textarea placeholder="Detailed reason for this leadership escalation..." value={escalateRationale} onChange={(e) => setEscalateRationale(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowEscalateInternalModal(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleEscalateInternalSubmit} disabled={!escalateTo || !escalateRationale}>Escalate Case</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalate Regulatory Modal */}
      <Dialog open={showEscalateRegulatoryModal} onOpenChange={setShowEscalateRegulatoryModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle className="text-destructive">Escalate to Supervisory Authority</DialogTitle></DialogHeader>
          <div className="py-4 text-xs space-y-4">
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Supervisory Authority Name</label>
              <Input placeholder="e.g. CNIL, DPA..." value={regAuthority} onChange={(e) => setRegAuthority(e.target.value)} />
            </div>
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Authority Case Code (Reference)</label>
              <Input placeholder="Authority reference number..." value={regRefNum} onChange={(e) => setRegRefNum(e.target.value)} />
            </div>
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Referral Package URL</label>
              <Input placeholder="External URL link to referral documents..." value={referralUrl} onChange={(e) => setReferralUrl(e.target.value)} />
            </div>
            <div>
              <label className="font-bold text-muted-foreground block mb-1">Escalation Rationale</label>
              <Textarea placeholder="Explain detail of authority escalation..." value={escalateRationale} onChange={(e) => setEscalateRationale(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowEscalateRegulatoryModal(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleEscalateRegulatorySubmit} disabled={!regAuthority || !escalateRationale}>Log Regulatory Referral</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle className="text-destructive">Reject Grievance Case</DialogTitle></DialogHeader>
          <div className="py-4 text-xs space-y-3">
            <label className="font-bold text-muted-foreground block">Formal Rejection Rationale (Sent to Complainant)</label>
            <Textarea placeholder="Justify the rejection criteria details..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowRejectModal(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleRejectSubmit} disabled={!rejectReason}>Reject Case</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hold Modal */}
      <Dialog open={showHoldModal} onOpenChange={setShowHoldModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle>Pause SLA Clock (On Hold)</DialogTitle></DialogHeader>
          <div className="py-4 text-xs space-y-3">
            <label className="font-bold text-muted-foreground block">Reason for Pausing SLA</label>
            <Input placeholder="e.g. Awaiting complainant identity proof..." value={holdReason} onChange={(e) => setHoldReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowHoldModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handleHoldSubmit} disabled={!holdReason}>Confirm Pause</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
