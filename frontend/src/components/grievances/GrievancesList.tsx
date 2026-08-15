import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  STATUS_INFO,
  CATEGORY_INFO,
  PRIORITY_INFO,
  REGULATION_INFO,
  CHANNEL_LABELS,
  Grievance,
  GrievanceCategory,
  GrievanceStatus,
  GrievancePriority,
} from "./types";
import { grievancesService } from "@/services/grievancesService";
import { handleApiError } from "@/lib/errorHandler";
import { formatPiiDisplay } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Filter,
  MoreVertical,
  UserCheck,
  Check,
  AlertTriangle,
  ArrowUpRight,
  Download,
  ChevronLeft,
  ChevronRight,
  X,
  Link as LinkIcon,
} from "lucide-react";

interface GrievancesListProps {
  onSelectCase: (id: string) => void;
}

export function GrievancesList({ onSelectCase }: GrievancesListProps) {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // ─── Query Params State ────────────────────────────────────────────
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const search = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "ALL";
  const categoryFilter = searchParams.get("category") || "ALL";
  const regulationFilter = searchParams.get("regulation") || "ALL";
  const priorityFilter = searchParams.get("priority") || "ALL";
  const validityFilter = searchParams.get("validityCheck") || "ALL";

  // ─── Search Debounce ───────────────────────────────────────────────
  const [searchInput, setSearchInput] = useState(search);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // ─── Data State ───────────────────────────────────────────────────
  const [data, setData] = useState<Grievance[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── Dialog States ─────────────────────────────────────────────────
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isPriorityOpen, setIsPriorityOpen] = useState(false);
  const [isEscalateOpen, setIsEscalateOpen] = useState(false);
  const [actionTargetIds, setActionTargetIds] = useState<string[]>([]);

  // Form inputs for modals
  const [assignee, setAssignee] = useState("");
  const [selectedPriority, setSelectedPriority] = useState<GrievancePriority>("NORMAL");
  const [priorityReason, setPriorityReason] = useState("");
  const [escalateRationale, setEscalateRationale] = useState("");

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value === "ALL" || !value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.set("page", "1"); // Reset page on filter change
    setSearchParams(params);
  };

  // Debounced search sync
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (searchInput.length >= 2 || searchInput.length === 0) {
        if (!searchInput) {
          params.delete("search");
        } else {
          params.set("search", searchInput);
        }
        params.set("page", "1");
        setSearchParams(params);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchInput]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const params: Record<string, any> = {
        limit,
        offset: (page - 1) * limit,
      };
      if (search) params.search = search;
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (categoryFilter !== "ALL") params.category = categoryFilter;
      if (regulationFilter !== "ALL") params.regulation = regulationFilter;
      if (priorityFilter !== "ALL") params.priority = priorityFilter;
      if (validityFilter !== "ALL") params.validityCheck = validityFilter;

      const res = await grievancesService.getAll(params);
      setData(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      handleApiError(err, "Load Grievances");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, limit, search, statusFilter, categoryFilter, regulationFilter, priorityFilter, validityFilter]);

  // Checkbox interactions
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(data.map((g) => g.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
    }
  };

  // ─── BULK ACTIONS & SINGLE DIALOG ACTIONS ──────────────────────────
  const openAssignModal = (ids: string[]) => {
    setActionTargetIds(ids);
    setAssignee("");
    setIsAssignOpen(true);
  };

  const handleAssignSubmit = async () => {
    if (!assignee) return;
    try {
      if (actionTargetIds.length === 1) {
        await grievancesService.assign(actionTargetIds[0], assignee);
      } else {
        await grievancesService.bulkAssign(actionTargetIds, assignee);
      }
      toast({
        title: "Assignment Successful",
        description: `Assigned ${actionTargetIds.length} cases to ${assignee}`,
      });
      setIsAssignOpen(false);
      setSelectedIds([]);
      loadData();
    } catch (err) {
      handleApiError(err, "Assign Handler");
    }
  };

  const openPriorityModal = (ids: string[]) => {
    setActionTargetIds(ids);
    setSelectedPriority("NORMAL");
    setPriorityReason("");
    setIsPriorityOpen(true);
  };

  const handlePrioritySubmit = async () => {
    try {
      if (actionTargetIds.length === 1) {
        await grievancesService.changePriority(actionTargetIds[0], selectedPriority, priorityReason);
      } else {
        await grievancesService.bulkChangePriority(actionTargetIds, selectedPriority);
      }
      toast({
        title: "Priority Updated",
        description: `Priority updated for ${actionTargetIds.length} cases`,
      });
      setIsPriorityOpen(false);
      setSelectedIds([]);
      loadData();
    } catch (err) {
      handleApiError(err, "Update Priority");
    }
  };

  const openEscalateModal = (ids: string[]) => {
    setActionTargetIds(ids);
    setEscalateRationale("");
    setIsEscalateOpen(true);
  };

  const handleEscalateSubmit = async () => {
    try {
      if (actionTargetIds.length === 1) {
        await grievancesService.escalateInternal(actionTargetIds[0], {
          escalatedTo: "DPO",
          rationale: escalateRationale,
        });
      } else {
        await grievancesService.bulkEscalate(actionTargetIds, "DPO", escalateRationale);
      }
      toast({
        title: "Cases Escalated",
        description: `Successfully escalated ${actionTargetIds.length} cases to the DPO.`,
      });
      setIsEscalateOpen(false);
      setSelectedIds([]);
      loadData();
    } catch (err) {
      handleApiError(err, "Bulk Escalate");
    }
  };

  const handleBulkAcknowledge = async () => {
    try {
      await grievancesService.bulkAcknowledge(selectedIds);
      toast({
        title: "Cases Acknowledged",
        description: `Successfully acknowledged ${selectedIds.length} cases.`,
      });
      setSelectedIds([]);
      loadData();
    } catch (err) {
      handleApiError(err, "Bulk Acknowledge");
    }
  };

  const handleExport = async () => {
    try {
      // Simulate file export trigger
      toast({
        title: "Export Initiated",
        description: "Preparing Excel/CSV file download for selected cases.",
      });
    } catch (err) {
      handleApiError(err, "Export Data");
    }
  };

  // Helper formatting styles
  const getStatusBadge = (status: GrievanceStatus) => {
    const info = STATUS_INFO[status] || { label: status, color: "#6B7280", dotColor: "bg-gray-500" };
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-muted/60 text-foreground">
        <span className={`h-1.5 w-1.5 rounded-full ${info.dotColor}`} />
        {info.label}
      </span>
    );
  };

  const getPriorityBadge = (priority: GrievancePriority) => {
    const info = PRIORITY_INFO[priority] || { label: priority, badgeColor: "bg-gray-100 text-gray-800" };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${info.badgeColor}`}>
        {info.label}
      </span>
    );
  };

  const getCategoryBadge = (category: GrievanceCategory) => {
    const info = CATEGORY_INFO[category] || { label: category, color: "#6B7280" };
    return (
      <span
        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold leading-tight"
        style={{ backgroundColor: info.color?.replace("hsl(", "hsla(").replace(")", ", 0.15)"), color: info.color }}
      >
        {info.label}
      </span>
    );
  };

  const getSlaIndicator = (grievance: Grievance) => {
    const { resSlaBreached, resSlaDeadline } = grievance;
    if (resSlaBreached) {
      return <span className="text-red-500 font-extrabold text-xs">BREACHED</span>;
    }
    if (!resSlaDeadline) return <span className="text-muted-foreground text-xs">-</span>;

    const remainingDays = Math.ceil(
      (new Date(resSlaDeadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );

    if (remainingDays <= 0) {
      return <span className="text-red-500 font-extrabold text-xs">BREACHED</span>;
    }

    const color = remainingDays <= 3 ? "text-red-500 font-bold" : remainingDays <= 7 ? "text-amber-500 font-bold" : "text-green-600";
    return <span className={`text-xs ${color}`}>{remainingDays} days left</span>;
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* ─── FILTERS BAR ───────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-card p-4 rounded-xl border border-border">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by case #, subject, complainant..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filters Grid */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status */}
          <Select value={statusFilter} onValueChange={(val) => updateParam("status", val)}>
            <SelectTrigger className="w-[140px] text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {Object.keys(STATUS_INFO).map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_INFO[s as GrievanceStatus].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Category */}
          <Select value={categoryFilter} onValueChange={(val) => updateParam("category", val)}>
            <SelectTrigger className="w-[160px] text-xs">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {Object.keys(CATEGORY_INFO).map((c) => (
                <SelectItem key={c} value={c}>
                  {CATEGORY_INFO[c as GrievanceCategory].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Regulation */}
          <Select value={regulationFilter} onValueChange={(val) => updateParam("regulation", val)}>
            <SelectTrigger className="w-[130px] text-xs">
              <SelectValue placeholder="Regulation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Regulations</SelectItem>
              {Object.keys(REGULATION_INFO).map((r) => (
                <SelectItem key={r} value={r}>
                  {REGULATION_INFO[r].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Priority */}
          <Select value={priorityFilter} onValueChange={(val) => updateParam("priority", val)}>
            <SelectTrigger className="w-[120px] text-xs">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Priorities</SelectItem>
              {Object.keys(PRIORITY_INFO).map((p) => (
                <SelectItem key={p} value={p}>
                  {PRIORITY_INFO[p as GrievancePriority].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ─── BULK ACTION BAR ───────────────────────────────────────────── */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between bg-primary/5 border border-primary/20 p-3 rounded-lg animate-slide-in">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-primary">{selectedIds.length} items selected</span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="text-xs" onClick={() => openAssignModal(selectedIds)}>
              <UserCheck className="h-3.5 w-3.5 mr-1" /> Assign Handler
            </Button>
            <Button size="sm" variant="outline" className="text-xs" onClick={handleBulkAcknowledge}>
              <Check className="h-3.5 w-3.5 mr-1" /> Acknowledge
            </Button>
            <Button size="sm" variant="outline" className="text-xs" onClick={() => openPriorityModal(selectedIds)}>
              <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Set Priority
            </Button>
            <Button size="sm" variant="outline" className="text-xs" onClick={() => openEscalateModal(selectedIds)}>
              <ArrowUpRight className="h-3.5 w-3.5 mr-1" /> Escalate
            </Button>
            <Button size="sm" variant="outline" className="text-xs" onClick={handleExport}>
              <Download className="h-3.5 w-3.5 mr-1" /> Export Selected
            </Button>
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setSelectedIds([])}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── GRID TABLE ────────────────────────────────────────────────── */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-12 text-center">
                  <Checkbox
                    checked={data.length > 0 && selectedIds.length === data.length}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-[140px] text-xs font-bold">Case #</TableHead>
                <TableHead className="text-xs font-bold">Complainant</TableHead>
                <TableHead className="text-xs font-bold">Category</TableHead>
                <TableHead className="w-[120px] text-xs font-bold">Regulation</TableHead>
                <TableHead className="w-[140px] text-xs font-bold">Status</TableHead>
                <TableHead className="w-[100px] text-xs font-bold">Priority</TableHead>
                <TableHead className="w-[120px] text-xs font-bold">SLA (Res)</TableHead>
                <TableHead className="w-[120px] text-xs font-bold">Linked DSAR</TableHead>
                <TableHead className="w-[120px] text-xs font-bold">Assigned</TableHead>
                <TableHead className="w-10 text-center"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-20 text-muted-foreground text-sm">
                    Loading inbox data...
                  </TableCell>
                </TableRow>
              ) : data.length > 0 ? (
                data.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/10 transition-colors">
                    <TableCell className="text-center">
                      <Checkbox
                        checked={selectedIds.includes(item.id)}
                        onCheckedChange={(checked) => handleSelectOne(item.id, !!checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => onSelectCase(item.id)}
                        className="font-bold text-xs text-primary hover:underline"
                      >
                        {item.caseNumber || item.id.substring(0, 8)}
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-foreground">{item.userName || "Anonymous"}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatPiiDisplay(item.userEmail || item.userPhone, "-")}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{getCategoryBadge(item.category)}</TableCell>
                    <TableCell>
                      {item.regulation ? (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span>{REGULATION_INFO[item.regulation]?.icon}</span>
                          <span className="font-medium">{item.regulation}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell>{getPriorityBadge(item.priority)}</TableCell>
                    <TableCell>{getSlaIndicator(item)}</TableCell>
                    <TableCell>
                      {item.relatedDsar ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 rounded text-[10px] font-bold">
                          <LinkIcon className="h-2.5 w-2.5" />
                          {item.relatedDsar}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-[10px]">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-muted-foreground">{item.assignedTo || "Unassigned"}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-xs">
                          <DropdownMenuItem onClick={() => onSelectCase(item.id)}>
                            View Case Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openAssignModal([item.id])}>
                            Assign Handler
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openPriorityModal([item.id])}>
                            Change Priority
                          </DropdownMenuItem>
                          {item.escalationStatus === "NOT_ESCALATED" && (
                            <DropdownMenuItem onClick={() => openEscalateModal([item.id])} className="text-destructive font-semibold">
                              Escalate Management
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-12 text-muted-foreground text-xs">
                    No matching grievances found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* ─── PAGINATION ───────────────────────────────────────────────── */}
        <div className="flex items-center justify-between border-t border-border p-4 bg-muted/20">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Showing {data.length} of {total} grievances</span>
            <Select value={limit.toString()} onValueChange={(val) => updateParam("limit", val)}>
              <SelectTrigger className="w-[70px] h-8 text-xs">
                <SelectValue placeholder={limit} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page <= 1}
              onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.set("page", (page - 1).toString());
                setSearchParams(params);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-semibold px-3 text-foreground">Page {page} of {Math.ceil(total / limit) || 1}</span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= Math.ceil(total / limit)}
              onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.set("page", (page + 1).toString());
                setSearchParams(params);
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ─── ASSIGN MODAL ──────────────────────────────────────────────── */}
      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Assign Handler</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Handler User ID</label>
            <Input
              placeholder="e.g. John Doe, handler-id"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignOpen(false)}>Cancel</Button>
            <Button onClick={handleAssignSubmit} disabled={!assignee}>Save Assignment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── PRIORITY MODAL ────────────────────────────────────────────── */}
      <Dialog open={isPriorityOpen} onOpenChange={setIsPriorityOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Change Case Priority</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Select Priority</label>
              <Select value={selectedPriority} onValueChange={(val) => setSelectedPriority(val as GrievancePriority)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Normal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NORMAL">Normal</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {actionTargetIds.length === 1 && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Justification Reason</label>
                <Input
                  placeholder="Provide reason for override"
                  value={priorityReason}
                  onChange={(e) => setPriorityReason(e.target.value)}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPriorityOpen(false)}>Cancel</Button>
            <Button onClick={handlePrioritySubmit}>Update Priority</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── ESCALATION MODAL ──────────────────────────────────────────── */}
      <Dialog open={isEscalateOpen} onOpenChange={setIsEscalateOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Escalate to Management
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Escalation Rationale</label>
            <textarea
              className="w-full min-h-[100px] text-sm p-2 border border-border rounded-md bg-transparent focus-visible:outline-primary"
              placeholder="Provide clear reasons for raising this case to executive review..."
              value={escalateRationale}
              onChange={(e) => setEscalateRationale(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEscalateOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleEscalateSubmit} disabled={!escalateRationale}>
              Confirm Escalation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
