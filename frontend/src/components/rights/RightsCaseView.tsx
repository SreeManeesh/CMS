import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
} from "lucide-react";
import { RightsRequest, RIGHTS_TYPE_INFO, REGULATION_INFO, STATUS_INFO, DEFAULT_WORKFLOW_STEPS, WorkflowStep, CaseNote, AuditEntry, CaseAttachment } from "./types";
import { rightsService } from "@/services/rightsService";
import { usersService } from "@/services/userSetupService";
import { handleApiError } from "@/lib/errorHandler";
import { formatPiiDisplay, formatDateTime } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { FraudFlagBanner } from "@/rights-requests/components/FraudFlagBanner"; // PHASE 5 CHANGE
import { QuickActionsPanel } from "@/rights-requests/components/QuickActionsPanel"; // PHASE 5 CHANGE
import { useToast } from "@/hooks/use-toast";

interface RightsCaseViewProps {
  request: RightsRequest;
  onBack: () => void;
}

const getStepStatusColor = (status: string) => {
  const normStatus = (status || "").toLowerCase().replace("wf_", "");
  switch (normStatus) {
    case "completed":
      return "bg-success text-success-foreground";
    case "in_progress":
      return "bg-primary text-primary-foreground animate-pulse";
    default:
      return "bg-muted text-muted-foreground";
  }
};

const STATUS_TRANSITIONS: Record<string, string[]> = {
  RECEIVED:           ["IN_VERIFICATION", "REJECTED"],
  IN_VERIFICATION:    ["IN_REVIEW", "REJECTED"],
  IN_REVIEW:          ["ACTION_TAKEN", "ON_HOLD", "REJECTED", "ESCALATED"],
  ON_HOLD:            ["IN_REVIEW", "REJECTED"],
  ACTION_TAKEN:       ["COMPLETED", "PARTIAL_FULFILMENT", "IN_REVIEW"],
  PARTIAL_FULFILMENT: ["COMPLETED", "IN_REVIEW"],
  ESCALATED:          ["IN_REVIEW", "ACTION_TAKEN", "REJECTED"],
  COMPLETED:          [],
  REJECTED:           [],
};

const STATUS_LABELS: Record<string, string> = {
  RECEIVED: "Received",
  IN_VERIFICATION: "In Verification",
  IN_REVIEW: "In Review",
  ON_HOLD: "On Hold",
  ACTION_TAKEN: "Action Taken",
  PARTIAL_FULFILMENT: "Partial Fulfilment",
  ESCALATED: "Escalated",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
};

const STEP_CONFIG = [
  {
    index: 0,
    label: "Received",
    standardStatus: "RECEIVED",
    allStatuses: ["RECEIVED"],
  },
  {
    index: 1,
    label: "Verification",
    standardStatus: "IN_VERIFICATION",
    allStatuses: ["IN_VERIFICATION"],
  },
  {
    index: 2,
    label: "Review",
    standardStatus: "IN_REVIEW",
    allStatuses: ["IN_REVIEW", "ON_HOLD", "ESCALATED"],
  },
  {
    index: 3,
    label: "Action Taken",
    standardStatus: "ACTION_TAKEN",
    allStatuses: ["ACTION_TAKEN"],
  },
  {
    index: 4,
    label: "Resolution",
    standardStatus: "COMPLETED",
    allStatuses: ["COMPLETED", "PARTIAL_FULFILMENT", "REJECTED"],
  },
];

export function RightsCaseView({ request, onBack }: RightsCaseViewProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [newNote, setNewNote] = useState("");
  const [assignee, setAssignee] = useState(request.assignedTo || "");
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [notes, setNotes] = useState<CaseNote[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [attachments, setAttachments] = useState<CaseAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const noteFileInputRef = useRef<HTMLInputElement>(null);
  const [noteAttachments, setNoteAttachments] = useState<{ id: string; fileName: string; url: string }[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteType, setNoteType] = useState<"internal" | "external">("internal");
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showEscalateDialog, setShowEscalateDialog] = useState(false);
  const [users, setUsers] = useState<{ id: string; name: string; email: string }[]>([]);

  // Verification States
  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const [verifyStatusInput, setVerifyStatusInput] = useState<string>("VER_PENDING");
  const [verifyMethodInput, setVerifyMethodInput] = useState<string>("");
  const [reVerifyInput, setReVerifyInput] = useState<boolean>(false);
  const [fraudFlagInput, setFraudFlagInput] = useState<boolean>(false);

  // Scope States
  const [showScopeDialog, setShowScopeDialog] = useState(false);
  const [categoriesInput, setCategoriesInput] = useState<string[]>([]);
  const [appsInput, setAppsInput] = useState<string>("");
  const [consentsInput, setConsentsInput] = useState<string>("");

  // Closure States
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [closureSummary, setClosureSummary] = useState<string>("");

  // PHASE 5 CHANGE
  const [currentRequest, setCurrentRequest] = useState<RightsRequest>(request);

  const workflowEnabled = (() => {
    if (!currentRequest.assignedTo) return false;
    const identifiers = [user?.id, user?.name, user?.username]
      .filter(Boolean)
      .map((v) => String(v).toLowerCase());
    const assigned = currentRequest.assignedTo.toLowerCase();
    return identifiers.some(
      (id) => id === assigned || id.includes(assigned) || assigned.includes(id),
    );
  })();

  // PHASE 5 CHANGE
  useEffect(() => {
    setCurrentRequest(request);
  }, [request]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await usersService.getAll();
        if (res && Array.isArray(res)) {
          setUsers(res);
        } else if (res?.data && Array.isArray(res.data)) {
          setUsers(res.data);
        }
      } catch (error) {
        console.error("Failed to fetch users:", error);
      }
    };
    fetchUsers();
  }, []);

  // PHASE 5 CHANGE
  const handleRefresh = async () => {
    try {
      setIsLoadingData(true);
      const [reqData, wf, nt, al, att] = await Promise.all([
        rightsService.getById(request.id),
        rightsService.getWorkflow(request.id),
        rightsService.getNotes(request.id),
        rightsService.getAuditTrail(request.id),
        rightsService.getAttachments(request.id)
      ]);
      setCurrentRequest(reqData);
      setWorkflowSteps(wf);
      setNotes(nt);
      setAuditLog(al);
      setAttachments(att || []);
      if (reqData.assignedTo) {
        setAssignee(reqData.assignedTo);
      }
    } catch (error) {
      handleApiError(error, 'Rights Case Details');
    } finally {
      setIsLoadingData(false);
    }
  };

  // PHASE 5 CHANGE
  useEffect(() => {
    handleRefresh();
  }, [request.id]);

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === "COMPLETED") {
      setClosureSummary("");
      setShowCloseDialog(true);
      return;
    }
    try {
      setIsLoadingData(true);
      await rightsService.updateStatus(currentRequest.id, { status: newStatus });
      toast({
        title: "Status Updated",
        description: `Case status has been successfully updated to ${STATUS_LABELS[newStatus] || newStatus}.`,
      });
      handleRefresh();
    } catch (error) {
      handleApiError(error, 'Updating Status');
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    try {
      setIsAddingNote(true);
      const res = await rightsService.addNote(request.id, { 
        type: noteType, 
        content: newNote,
        attachments: noteAttachments.map(a => a.url)
      });
      setNotes(prev => [...prev, res]);
      setNewNote("");
      setNoteAttachments([]);
    } catch (error) {
      handleApiError(error, 'Adding Note');
    } finally {
      setIsAddingNote(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "ATT_OTHER");

      await rightsService.addAttachment(request.id, formData);
      toast({
        title: "Success",
        description: "File uploaded successfully.",
      });
      // Refresh list
      const att = await rightsService.getAttachments(request.id);
      setAttachments(att);
    } catch (error) {
      handleApiError(error, "Uploading File");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleViewAttachment = async (att: any) => {
    try {
      toast({
        title: "Opening File",
        description: "Loading file preview...",
      });
      await rightsService.viewAttachment(request.id, att.id);
    } catch (error) {
      handleApiError(error, "Viewing File");
    }
  };

  const handleDownloadAttachment = async (att: any) => {
    try {
      toast({
        title: "Downloading File",
        description: "Starting download...",
      });
      await rightsService.downloadAttachment(request.id, att.id, att.fileName);
    } catch (error) {
      handleApiError(error, "Downloading File");
    }
  };

  const handleNoteFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsAddingNote(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "COMMUNICATION");

      const res = await rightsService.addAttachment(request.id, formData);
      setNoteAttachments(prev => [...prev, {
        id: res.id,
        fileName: res.fileName,
        url: res.url
      }]);
      toast({
        title: "Attached",
        description: `${res.fileName} attached to note.`,
      });
    } catch (error) {
      handleApiError(error, "Attaching File to Note");
    } finally {
      setIsAddingNote(false);
      if (noteFileInputRef.current) noteFileInputRef.current.value = "";
    }
  };

  const handleViewNoteAttachment = async (attPath: string) => {
    try {
      toast({
        title: "Opening Attachment",
        description: "Loading file preview...",
      });
      await rightsService.viewFileByPath(request.id, attPath);
    } catch (error) {
      handleApiError(error, "Viewing Attachment");
    }
  };

  const handleDownloadNoteAttachment = async (attPath: string) => {
    try {
      toast({
        title: "Downloading Attachment",
        description: "Starting download...",
      });
      const fileName = attPath.split('/').pop() || 'attachment';
      await rightsService.downloadFileByPath(request.id, attPath, fileName);
    } catch (error) {
      handleApiError(error, "Downloading Attachment");
    }
  };

  const handleAssign = async (userId: string) => {
    try {
      await rightsService.assign(request.id, { assignedTo: userId });
      setAssignee(userId);
      setShowAssignDialog(false);
      toast({
        title: "Success",
        description: `Case successfully assigned to ${userId}.`,
      });
      handleRefresh();
    } catch (error) {
      handleApiError(error, 'Assigning Request');
    }
  };

  const handleUpdateVerification = async () => {
    try {
      setIsLoadingData(true);
      await rightsService.update(currentRequest.id, {
        verificationStatus: verifyStatusInput,
        verificationMethod: verifyMethodInput || null,
        reVerificationRequired: reVerifyInput,
        fraudFlag: fraudFlagInput,
      });
      toast({
        title: "Verification Updated",
        description: "Identity verification details updated successfully.",
      });
      setShowVerifyDialog(false);
      handleRefresh();
    } catch (error) {
      handleApiError(error, "Updating Verification Details");
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleUpdateScope = async () => {
    try {
      setIsLoadingData(true);
      const relatedApplications = appsInput
        .split(",")
        .map((a) => a.trim())
        .filter((a) => a.length > 0);
      const relatedConsents = consentsInput
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      await rightsService.update(currentRequest.id, {
        dataCategories: categoriesInput,
        relatedApplications,
        relatedConsents,
      });
      toast({
        title: "Scope Updated",
        description: "Case scope details updated successfully.",
      });
      setShowScopeDialog(false);
      handleRefresh();
    } catch (error) {
      handleApiError(error, "Updating Scope Details");
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleWorkflowStepUpdate = async (stepId: string, status: string) => {
    try {
      setIsLoadingData(true);
      await rightsService.updateWorkflowStep(currentRequest.id, stepId, status);
      toast({
        title: "Step Updated",
        description: `Workflow step status changed to ${status.replace("WF_", "")}.`,
      });
      handleRefresh();
    } catch (error) {
      handleApiError(error, "Updating Workflow Step");
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleCloseCase = async () => {
    if (!closureSummary.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a closure summary.",
        variant: "destructive",
      });
      return;
    }
    try {
      setIsLoadingData(true);
      await rightsService.addNote(currentRequest.id, {
        type: "NOTE_INTERNAL",
        content: `Closure Summary: ${closureSummary}`,
      });
      await rightsService.updateStatus(currentRequest.id, { status: "COMPLETED" });
      toast({
        title: "Case Closed",
        description: `Case ${currentRequest.caseNumber} has been successfully closed.`,
      });
      setShowCloseDialog(false);
      setClosureSummary("");
      handleRefresh();
    } catch (error) {
      handleApiError(error, "Closing Case");
    } finally {
      setIsLoadingData(false);
    }
  };

  const formatDate = formatDateTime;

  const currentStepIndex = workflowSteps.findIndex((s) => (s.status || "").toLowerCase().replace("wf_", "") === "in_progress");
  const progressPercentage = workflowSteps.length > 0 ? ((currentStepIndex > -1 ? currentStepIndex + 1 : workflowSteps.length) / workflowSteps.length) * 100 : 0;

  const activeStepIndex = STEP_CONFIG.findIndex((step) =>
    step.allStatuses.includes(currentRequest.status)
  );
  const allowedTransitions = STATUS_TRANSITIONS[currentRequest.status] || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-foreground">{currentRequest.caseNumber}</h2>
              <StatusBadge status={currentRequest.slaBreached ? "error" : "info"}>
                {STATUS_LABELS[currentRequest.status] || currentRequest.status}
              </StatusBadge>
              {currentRequest.fraudFlag && (
                <Badge variant="destructive">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Fraud Flag
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1">
              {RIGHTS_TYPE_INFO[currentRequest.type]?.label || currentRequest.type} • {REGULATION_INFO[currentRequest.regulation]?.label || currentRequest.regulation}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoadingData}>
            <RotateCcw className={`h-4 w-4 mr-2 ${isLoadingData ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Interactive Status Pathway Stepper */}
      <Card className="border shadow-sm overflow-hidden bg-gradient-to-r from-card to-background animate-fade-in">
        <CardContent className="py-6 px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Case Status Pathway
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Current State: <span className="font-medium text-foreground">{STATUS_LABELS[currentRequest.status] || currentRequest.status}</span>.
                {allowedTransitions.length > 0
                  ? " Click highlighted stages to transition status."
                  : " This request is in a final state."}
              </p>
            </div>
            {currentRequest.slaBreached && (
              <Badge variant="destructive" className="animate-pulse self-start sm:self-center">SLA Breached</Badge>
            )}
          </div>

          <div className="overflow-x-auto pb-4 md:pb-0">
            <div className="relative flex items-center justify-between w-full min-w-[650px] px-4 py-2">
              {/* Progress Line Container */}
              <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-muted rounded-full -z-10">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{
                    width: `${(Math.max(0, activeStepIndex) / (STEP_CONFIG.length - 1)) * 100}%`,
                  }}
                />
              </div>

              {STEP_CONFIG.map((step, idx) => {
                const isCompleted = idx < activeStepIndex;
                const isActive = idx === activeStepIndex;
                const isUpcoming = idx > activeStepIndex;

                const stepAllowedTransitions = step.allStatuses.filter((status) =>
                  allowedTransitions.includes(status)
                );
                const isInteractive = stepAllowedTransitions.length > 0 && !isLoadingData;

                let stepColorClass = "border-muted bg-background text-muted-foreground";
                let stepIcon = <span className="text-sm font-semibold">{idx + 1}</span>;
                let stepLabel = step.label;

                if (isCompleted) {
                  stepColorClass = "border-success bg-success/10 text-success dark:bg-success/20";
                  stepIcon = <CheckCircle className="h-5 w-5" />;
                } else if (isActive) {
                  const reqStatusStr = currentRequest.status as string;
                  if (reqStatusStr === "ON_HOLD") {
                    stepColorClass = "border-warning bg-warning/10 text-warning animate-pulse dark:bg-warning/20";
                    stepIcon = <Clock className="h-5 w-5" />;
                    stepLabel = "Review (On Hold)";
                  } else if (reqStatusStr === "ESCALATED") {
                    stepColorClass = "border-destructive bg-destructive/10 text-destructive animate-pulse dark:bg-destructive/20";
                    stepIcon = <AlertTriangle className="h-5 w-5" />;
                    stepLabel = "Review (Escalated)";
                  } else if (reqStatusStr === "PARTIAL_FULFILMENT") {
                    stepColorClass = "border-indigo-500 bg-indigo-500/10 text-indigo-500 dark:bg-indigo-500/20";
                    stepIcon = <CheckCircle className="h-5 w-5" />;
                    stepLabel = "Partially Fulfilled";
                  } else if (reqStatusStr === "REJECTED") {
                    stepColorClass = "border-destructive bg-destructive/10 text-destructive dark:bg-destructive/20";
                    stepIcon = <XCircle className="h-5 w-5" />;
                    stepLabel = "Rejected";
                  } else if (reqStatusStr === "COMPLETED") {
                    stepColorClass = "border-success bg-success/10 text-success dark:bg-success/20";
                    stepIcon = <CheckCircle className="h-5 w-5" />;
                    stepLabel = "Completed";
                  } else {
                    stepColorClass = "border-primary bg-primary/10 text-primary animate-pulse dark:bg-primary/20";
                    stepIcon = <span className="text-sm font-semibold">{idx + 1}</span>;
                  }
                } else if (isInteractive) {
                  stepColorClass = "border-primary bg-background text-primary hover:bg-primary hover:text-primary-foreground hover:scale-105 hover:border-primary transition-all cursor-pointer shadow-sm border-dashed";
                  stepIcon = (
                    <div className="relative flex items-center justify-center">
                      <span className="text-sm font-semibold group-hover:hidden">{idx + 1}</span>
                      <ArrowUpRight className="h-4 w-4 hidden group-hover:block text-primary group-hover:text-primary-foreground animate-bounce" />
                    </div>
                  );
                }

                const nodeContent = (
                  <div className="flex flex-col items-center group relative z-10">
                    <div
                      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 font-medium ${stepColorClass}`}
                    >
                      {stepIcon}
                    </div>
                    <span
                      className={`text-xs mt-2 font-medium max-w-[120px] text-center transition-colors duration-200 ${
                        isActive
                          ? "text-foreground font-bold"
                          : isInteractive
                          ? "text-primary font-semibold group-hover:text-primary"
                          : "text-muted-foreground"
                      }`}
                    >
                      {stepLabel}
                    </span>

                    {isInteractive && (
                      <span className="absolute -top-7 bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5 rounded font-semibold opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow whitespace-nowrap">
                        Click to Transition
                      </span>
                    )}
                  </div>
                );

                if (isInteractive) {
                  if (stepAllowedTransitions.length === 1) {
                    return (
                      <button
                        key={step.standardStatus}
                        onClick={() => handleStatusChange(stepAllowedTransitions[0])}
                        disabled={isLoadingData}
                        className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full cursor-pointer"
                      >
                        {nodeContent}
                      </button>
                    );
                  } else {
                    return (
                      <DropdownMenu key={step.standardStatus}>
                        <DropdownMenuTrigger asChild>
                          <button
                            disabled={isLoadingData}
                            className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full cursor-pointer"
                          >
                            {nodeContent}
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="center" className="w-[180px]">
                          {stepAllowedTransitions.map((status) => (
                            <DropdownMenuItem
                              key={status}
                              onClick={() => handleStatusChange(status)}
                              className="text-xs cursor-pointer font-medium"
                            >
                              Move to: {STATUS_LABELS[status] || status}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    );
                  }
                }

                return <div key={step.standardStatus}>{nodeContent}</div>;
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* // PHASE 5 CHANGE */}
      {currentRequest.fraudFlag === true && (
        <FraudFlagBanner />
      )}

      {/* SLA & Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">SLA Status</p>
              <div className="flex items-center gap-2 mt-1">
                {currentRequest.slaBreached ? (
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                ) : currentRequest.daysRemaining <= 3 ? (
                  <Clock className="h-5 w-5 text-warning" />
                ) : (
                  <CheckCircle className="h-5 w-5 text-success" />
                )}
                <span className={`text-lg font-semibold ${currentRequest.slaBreached ? "text-destructive" :
                    currentRequest.daysRemaining <= 3 ? "text-warning" :
                      "text-success"
                  }`}>
                  {currentRequest.slaBreached
                    ? `${Math.abs(currentRequest.daysRemaining)} days overdue`
                    : `${currentRequest.daysRemaining} days remaining`}
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Due Date</p>
              <p className="text-lg font-semibold">{currentRequest.dueDate}</p>
            </div>
          </div>
          <Progress
            value={currentRequest.slaBreached ? 100 : Math.max(0, 100 - (currentRequest.daysRemaining / 30) * 100)}
            className={`h-3 ${currentRequest.slaBreached ? "[&>div]:bg-destructive" :
                currentRequest.daysRemaining <= 3 ? "[&>div]:bg-warning" :
                  "[&>div]:bg-success"
              }`}
          />
        </CardContent>
      </Card>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="workflow">Workflow</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
              <TabsTrigger value="attachments">Files</TabsTrigger>
              <TabsTrigger value="audit">Audit Log</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Requester Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{request.requesterName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{formatPiiDisplay(request.requesterEmail, "Email protected")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Requester ID</p>
                    <p className="font-medium">{request.requesterId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Submission Channel</p>
                    <Badge variant="outline" className="capitalize">{request.submissionChannel}</Badge>
                  </div>
                  
                  {request.aadhaarNumber && (
                    <div className="col-span-2">
                       <p className="text-sm text-muted-foreground">Aadhaar Number (PII)</p>
                       <div className="flex items-center gap-2 mt-1">
                         <Fingerprint className="h-4 w-4 text-primary" />
                         <p className="font-medium">{request.aadhaarNumber}</p>
                       </div>
                    </div>
                  )}

                  {request.isAuthorizedRep && request.authorizedRepDetails && (
                    <>
                      <Separator className="col-span-2" />
                      <div className="col-span-2">
                        <p className="text-sm text-muted-foreground mb-2">Authorized Representative</p>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-muted-foreground">Rep Name</p>
                            <p className="font-medium">{request.authorizedRepDetails.name}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Relationship</p>
                            <p className="font-medium">{request.authorizedRepDetails.relationship}</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Verification Status
                  </CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-foreground" 
                    onClick={() => {
                      setVerifyStatusInput(currentRequest.verificationStatus);
                      setVerifyMethodInput(currentRequest.verificationMethod || "");
                      setReVerifyInput(currentRequest.reVerificationRequired || false);
                      setFraudFlagInput(currentRequest.fraudFlag || false);
                      setShowVerifyDialog(true);
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge variant={(currentRequest.verificationStatus as string) === "VERIFIED" || currentRequest.verificationStatus === "verified" ? "default" : "secondary"} className="capitalize">
                      {currentRequest.verificationStatus?.replace("VER_", "") || "Pending"}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Method</p>
                    <p className="font-medium capitalize">{currentRequest.verificationMethod?.replace("_", " ") || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Re-verification Required</p>
                    <p className="font-medium">{currentRequest.reVerificationRequired ? "Yes" : "No"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Fraud Flag</p>
                    <Badge variant={currentRequest.fraudFlag ? "destructive" : "outline"}>
                      {currentRequest.fraudFlag ? "Flagged" : "Clear"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Request Details
                  </CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-foreground" 
                    onClick={() => {
                      setCategoriesInput(currentRequest.dataCategories || []);
                      setAppsInput(currentRequest.relatedApplications?.join(", ") || "");
                      setConsentsInput(currentRequest.relatedConsents?.join(", ") || "");
                      setShowScopeDialog(true);
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Description</p>
                    <p className="font-medium mt-1">{request.description}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Data Categories</p>
                    <div className="flex flex-wrap gap-2">
                      {(request.dataCategories || []).map((cat) => (
                        <Badge key={cat} variant="outline">{cat}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Related Applications</p>
                    <div className="flex flex-wrap gap-2">
                      {(request.relatedApplications || []).map((app) => (
                        <Badge key={app} variant="secondary">
                          <Building className="h-3 w-3 mr-1" />
                          {app}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Related Consents</p>
                    <div className="flex flex-wrap gap-2">
                      {(request.relatedConsents || []).map((con) => (
                        <Badge key={con} variant="outline">{con}</Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="workflow" className="mt-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Workflow Progress</CardTitle>
                    <Badge variant="outline">{Math.round(progressPercentage)}% Complete</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {isLoadingData ? (
                  <div className="text-center py-8 text-muted-foreground">Loading workflow...</div>
                ) : (
                  workflowSteps.map((step, index) => (
                      <div key={step.id} className="flex items-start gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium ${getStepStatusColor(step.status)}`}>
                            {(step.status || "").toLowerCase().replace("wf_", "") === "completed" ? (
                              <CheckCircle className="h-5 w-5" />
                            ) : (
                              index + 1
                            )}
                          </div>
                          {index < workflowSteps.length - 1 && (
                            <div className={`w-0.5 h-12 ${(step.status || "").toLowerCase().replace("wf_", "") === "completed" ? "bg-success" : "bg-muted"}`} />
                          )}
                        </div>
                        <div className="flex-1 pb-8">
                          <p className="font-medium">{step.name}</p>
                          {step.assignedRole && (
                            <p className="text-sm text-muted-foreground">Assigned to: {step.assignedRole}</p>
                          )}
                          {step.completedAt && (
                            <p className="text-sm text-muted-foreground">
                              Completed by {step.completedBy} on {formatDate(step.completedAt)}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            {(step.status || "").toLowerCase().replace("wf_", "") === "in_progress" && (
                              <Badge variant="secondary">Current Step</Badge>
                            )}
                            {["WF_PENDING", "WF_IN_PROGRESS", "pending", "in_progress"].includes(step.status as string) && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs py-1"
                                onClick={() => handleWorkflowStepUpdate(step.id, "WF_COMPLETED")}
                              >
                                <CheckCircle className="h-3 w-3 mr-1 text-success" />
                                Complete Step
                              </Button>
                            )}
                            {((step.status as string) === "WF_COMPLETED" || step.status === "completed") && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs py-1 text-muted-foreground hover:text-foreground"
                                onClick={() => handleWorkflowStepUpdate(step.id, "WF_IN_PROGRESS")}
                              >
                                Reset Step
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notes" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add Note</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      variant={noteType === "internal" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setNoteType("internal")}
                    >
                      Internal
                    </Button>
                    <Button
                      variant={noteType === "external" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setNoteType("external")}
                    >
                      External (To Requester)
                    </Button>
                  </div>
                  <Textarea
                    placeholder={noteType === "internal" ? "Add internal note..." : "Message to requester..."}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    rows={3}
                  />
                  {noteAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {noteAttachments.map((att) => (
                        <Badge key={att.id} variant="secondary" className="flex items-center gap-1">
                          <Paperclip className="h-3 w-3" />
                          <span className="truncate max-w-[150px]">{att.fileName}</span>
                          <button 
                            type="button" 
                            onClick={() => setNoteAttachments(prev => prev.filter(a => a.id !== att.id))}
                            className="text-muted-foreground hover:text-foreground ml-1"
                          >
                            &times;
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-between">
                    <input
                      type="file"
                      ref={noteFileInputRef}
                      onChange={handleNoteFileUpload}
                      className="hidden"
                    />
                    <Button variant="outline" size="sm" onClick={() => noteFileInputRef.current?.click()} disabled={isAddingNote}>
                      <Paperclip className="h-4 w-4 mr-2" />
                      Attach File
                    </Button>
                    <Button size="sm" onClick={handleAddNote} disabled={isAddingNote}>
                      <Send className="h-4 w-4 mr-2" />
                      {noteType === "external" ? "Send" : "Add Note"}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                {notes.slice().reverse().map((note) => (
                  <Card key={note.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={note.type === "internal" ? "secondary" : "default"}>
                            {note.type === "internal" ? "Internal" : "External"}
                          </Badge>
                          <span className="text-sm font-medium">{note.createdBy}</span>
                        </div>
                        <span className="text-sm text-muted-foreground">{formatDate(note.createdAt)}</span>
                      </div>
                      <p className="text-sm">{note.content}</p>
                      {note.attachments && note.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-dashed">
                          {note.attachments.map((attPath, idx) => {
                            const fileName = attPath.split('/').pop() || 'Attachment';
                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-1 bg-muted/40 hover:bg-muted/80 border rounded-md px-2 py-1 text-xs transition-colors"
                              >
                                <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="max-w-[200px] truncate mr-1 font-medium">{fileName}</span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-5 w-5 rounded-sm"
                                  onClick={() => handleViewNoteAttachment(attPath)}
                                  title="View inline"
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-5 w-5 rounded-sm"
                                  onClick={() => handleDownloadNoteAttachment(attPath)}
                                  title="Download file"
                                >
                                  <Download className="h-3 w-3" />
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="attachments" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">Case Attachments</CardTitle>
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      <Paperclip className="h-4 w-4 mr-2" />
                      {isUploading ? "Uploading..." : "Upload File"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {attachments.length > 0 ? (
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>File Name</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Size</TableHead>
                            <TableHead>Uploaded By</TableHead>
                            <TableHead>Upload Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {attachments.map((att) => (
                            <TableRow key={att.id}>
                              <TableCell className="font-medium flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                {att.fileName}
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary" className="uppercase text-[10px]">
                                  {att.category?.replace("ATT_", "") || "OTHER"}
                                </Badge>
                              </TableCell>
                              <TableCell>{att.fileSize}</TableCell>
                              <TableCell className="text-muted-foreground text-sm">{att.uploadedBy}</TableCell>
                              <TableCell className="text-muted-foreground text-sm">
                                {formatDate(att.uploadedAt)}
                              </TableCell>
                              <TableCell className="text-right flex items-center justify-end gap-1">
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  onClick={() => handleViewAttachment(att)}
                                  title="View inline"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  onClick={() => handleDownloadAttachment(att)}
                                  title="Download file"
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Paperclip className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No attachments yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="audit" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Audit Trail
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {auditLog.slice().reverse().map((entry) => (
                      <div key={entry.id} className="flex items-start gap-4 pb-4 border-b last:border-0">
                        <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="font-medium">{entry.action}</p>
                            <span className="text-sm text-muted-foreground">{formatDate(entry.performedAt)}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{entry.details}</p>
                          <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                            <span>By: {entry.performedBy}</span>
                            {entry.ipAddress && <span>IP: {entry.ipAddress}</span>}
                            {entry.systemApplication && <span>System: {entry.systemApplication}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column - Quick Actions & Info */}
        <div className="space-y-6">
          {/* // PHASE 5 CHANGE */}
          <QuickActionsPanel
            request={currentRequest}
            onStatusUpdate={handleRefresh}
            workflowEnabled={workflowEnabled}
          />

          {/* // PHASE 5 CHANGE */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Case Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Case ID</span>
                <span className="font-medium">{currentRequest.caseNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">{formatDate(currentRequest.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last Updated</span>
                <span className="font-medium">{formatDate(currentRequest.updatedAt)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Assigned To</span>
                <div className="flex items-center gap-1.5">
                  {currentRequest.assignedTo ? (
                    <span className="font-medium text-foreground">{currentRequest.assignedTo}</span>
                  ) : (
                    <span className="font-medium text-muted-foreground italic">Unassigned</span>
                  )}
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6 text-muted-foreground hover:text-foreground" 
                    onClick={() => setShowAssignDialog(true)}
                    title="Change assignee"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <Separator className="my-1" />
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Regulation</span>
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: REGULATION_INFO[currentRequest.regulation]?.color || "#71717a" }} />
                  <span>{REGULATION_INFO[currentRequest.regulation]?.label || currentRequest.regulation}</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Rights Type</span>
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  <span>{RIGHTS_TYPE_INFO[currentRequest.type]?.label || currentRequest.type}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Assign Case Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Request</DialogTitle>
            <DialogDescription>
              Select a handler to assign this DSAR rights request to.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <span className="text-sm font-medium">Assignee</span>
            {users.length > 0 ? (
              <Select value={assignee} onValueChange={setAssignee}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select User" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.name}>
                      {u.name} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="space-y-2">
                <Textarea
                  placeholder="Enter assignee username or email..."
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  rows={1}
                  className="w-full min-h-[40px] h-10 resize-none py-2"
                />
                <p className="text-xs text-muted-foreground">Type name manually as no system users were found.</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssignDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleAssign(assignee)} disabled={!assignee.trim()}>
              Assign Case
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Identity Verification Dialog */}
      <Dialog open={showVerifyDialog} onOpenChange={setShowVerifyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Identity Verification</DialogTitle>
            <DialogDescription>
              Modify requester identity verification status, methods, and flags.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <span className="text-sm font-medium">Verification Status</span>
              <Select value={verifyStatusInput} onValueChange={setVerifyStatusInput}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VER_PENDING">Pending (VER_PENDING)</SelectItem>
                  <SelectItem value="VERIFIED">Verified (VERIFIED)</SelectItem>
                  <SelectItem value="VER_FAILED">Failed (VER_FAILED)</SelectItem>
                  <SelectItem value="VER_EXPIRED">Expired (VER_EXPIRED)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <span className="text-sm font-medium">Verification Method</span>
              <Select value={verifyMethodInput} onValueChange={setVerifyMethodInput}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None / N/A</SelectItem>
                  <SelectItem value="EMAIL_VERIFY">Email Verification</SelectItem>
                  <SelectItem value="OTP">OTP (One-Time Password)</SelectItem>
                  <SelectItem value="AADHAAR_EKYC">Aadhaar eKYC</SelectItem>
                  <SelectItem value="DIGILOCKER">Digilocker</SelectItem>
                  <SelectItem value="KNOWLEDGE_BASED">Knowledge Based</SelectItem>
                  <SelectItem value="MANUAL_VERIFY">Manual Override</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between border rounded-md p-3">
              <div>
                <span className="text-sm font-medium">Re-verification Required</span>
                <p className="text-xs text-muted-foreground">Flag requester to perform verification again.</p>
              </div>
              <input
                type="checkbox"
                checked={reVerifyInput}
                onChange={(e) => setReVerifyInput(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between border rounded-md p-3 border-destructive/20 bg-destructive/5">
              <div>
                <span className="text-sm font-medium text-destructive">Fraud Alert Flag</span>
                <p className="text-xs text-muted-foreground">Flag case as suspicious for identity theft or anomalies.</p>
              </div>
              <input
                type="checkbox"
                checked={fraudFlagInput}
                onChange={(e) => setFraudFlagInput(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-destructive focus:ring-destructive cursor-pointer"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVerifyDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateVerification} disabled={isLoadingData}>
              Save Verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Scope Edit Dialog */}
      <Dialog open={showScopeDialog} onOpenChange={setShowScopeDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Case Scope</DialogTitle>
            <DialogDescription>
              Update the data categories, linked applications, and consents in scope for this DSAR request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <span className="text-sm font-medium">Data Categories</span>
              <div className="grid grid-cols-2 gap-2 border rounded-md p-3">
                {["Identity", "Contact", "Financial", "Health", "Biometric", "Behavioral", "Location", "Custom"].map((cat) => {
                  const isChecked = categoriesInput.includes(cat);
                  return (
                    <label key={cat} className="flex items-center gap-2 text-sm cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setCategoriesInput(categoriesInput.filter((c) => c !== cat));
                          } else {
                            setCategoriesInput([...categoriesInput, cat]);
                          }
                        }}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <span>{cat}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium">Related Applications</span>
              <Textarea
                placeholder="e.g. Website, CRM, Mobile App (comma-separated)"
                value={appsInput}
                onChange={(e) => setAppsInput(e.target.value)}
                rows={2}
                className="w-full"
              />
              <p className="text-[10px] text-muted-foreground">Enter applications as a comma-separated list.</p>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium">Related Consents</span>
              <Textarea
                placeholder="e.g. template-uuid-1, template-uuid-2 (comma-separated)"
                value={consentsInput}
                onChange={(e) => setConsentsInput(e.target.value)}
                rows={2}
                className="w-full"
              />
              <p className="text-[10px] text-muted-foreground">Enter consent template IDs as a comma-separated list.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowScopeDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateScope} disabled={isLoadingData}>
              Save Scope
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Case Closure Dialog */}
      <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close DSAR Request</DialogTitle>
            <DialogDescription>
              Confirm closing this DSAR request. Please document a closure summary outlining the actions taken.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <span className="text-sm font-medium">Closure Summary</span>
            <Textarea
              placeholder="Provide a detailed summary of the data gathered, deleted, or verified (mandatory)..."
              value={closureSummary}
              onChange={(e) => setClosureSummary(e.target.value)}
              rows={3}
              className="w-full"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCloseDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCloseCase} disabled={isLoadingData || !closureSummary.trim()}>
              Confirm Closure
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
