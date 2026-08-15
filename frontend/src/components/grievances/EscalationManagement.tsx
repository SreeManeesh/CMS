import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { grievancesService } from "@/services/grievancesService";
import { handleApiError } from "@/lib/errorHandler";
import { GrievanceEscalation, CATEGORY_INFO, REGULATION_INFO } from "./types";
import { ShieldAlert, Users, Landmark, AlertTriangle, ArrowUpRight, Clock, RotateCcw } from "lucide-react";

interface EscalationManagementProps {
  onSelectCase: (id: string) => void;
}

export function EscalationManagement({ onSelectCase }: EscalationManagementProps) {
  const [activeQueueTab, setActiveQueueTab] = useState<"INTERNAL" | "REGULATORY">("INTERNAL");
  const [escalations, setEscalations] = useState<GrievanceEscalation[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadEscalations = async () => {
    try {
      setIsLoading(true);
      const params: Record<string, any> = {
        type: activeQueueTab,
        limit: 25,
        offset: 0,
      };
      if (statusFilter !== "ALL") {
        params.status = statusFilter;
      }
      const res = await grievancesService.getAllEscalations(params);
      setEscalations(res.data || []);
      setTotalCount(res.total || 0);
    } catch (err) {
      handleApiError(err, "Load Escalations");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEscalations();
  }, [activeQueueTab, statusFilter]);

  // Compute metric counts
  const internalCount = activeQueueTab === "INTERNAL" ? totalCount : 0;
  const regulatoryCount = activeQueueTab === "REGULATORY" ? totalCount : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ─── SUMMARY METRICS ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase">Escalations Queue Type</CardTitle>
            <ShieldAlert className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{totalCount} Active</div>
            <p className="text-xs text-muted-foreground mt-1">Requiring immediate executive / legal review.</p>
          </CardContent>
        </Card>

        <Card
          className={`hover:shadow-md transition-all cursor-pointer ${
            activeQueueTab === "INTERNAL" ? "border-primary bg-primary/5 shadow-sm" : ""
          }`}
          onClick={() => {
            setActiveQueueTab("INTERNAL");
            setStatusFilter("ALL");
          }}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase">Internal Management Queue</CardTitle>
            <Users className="h-5 w-5 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{activeQueueTab === "INTERNAL" ? totalCount : "Select to view"}</div>
            <p className="text-xs text-muted-foreground mt-1">Escalated to DPO, Legal, or Upper management.</p>
          </CardContent>
        </Card>

        <Card
          className={`hover:shadow-md transition-all cursor-pointer ${
            activeQueueTab === "REGULATORY" ? "border-primary bg-primary/5 shadow-sm" : ""
          }`}
          onClick={() => {
            setActiveQueueTab("REGULATORY");
            setStatusFilter("ALL");
          }}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase">Regulatory Authorities Queue</CardTitle>
            <Landmark className="h-5 w-5 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{activeQueueTab === "REGULATORY" ? totalCount : "Select to view"}</div>
            <p className="text-xs text-muted-foreground mt-1">Referrals tracked with Supervisory Authorities.</p>
          </CardContent>
        </Card>
      </div>

      {/* ─── FILTERS ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between bg-card p-4 rounded-xl border border-border">
        <h3 className="text-sm font-bold text-foreground capitalize">
          {activeQueueTab.toLowerCase()} Escalations Queue ({totalCount})
        </h3>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px] h-8 text-xs font-semibold">
              <SelectValue placeholder="All States" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All States</SelectItem>
              <SelectItem value="PENDING">Pending Review</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={loadEscalations}>
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* ─── ESCALATION TABLE QUEUE ────────────────────────────────────── */}
      <Card className="border border-border rounded-xl bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="text-xs font-bold">Case #</TableHead>
              <TableHead className="text-xs font-bold">Complainant</TableHead>
              <TableHead className="text-xs font-bold">Category</TableHead>
              <TableHead className="text-xs font-bold">Regulation</TableHead>
              <TableHead className="text-xs font-bold">Escalated By/To</TableHead>
              <TableHead className="text-xs font-bold">Escalation Reason</TableHead>
              <TableHead className="text-xs font-bold">Urgency</TableHead>
              <TableHead className="text-xs font-bold">Escalated On</TableHead>
              <TableHead className="text-xs font-bold">Status</TableHead>
              <TableHead className="text-xs font-bold w-20 text-center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-12 text-xs text-muted-foreground">
                  Loading escalations records...
                </TableCell>
              </TableRow>
            ) : escalations.length > 0 ? (
              escalations.map((esc) => {
                const grv = esc.grievance || {};
                const catInfo = CATEGORY_INFO[grv.category as keyof typeof CATEGORY_INFO] || {
                  label: grv.category,
                  color: "#6b7280",
                };
                const regInfo = REGULATION_INFO[grv.regulation as keyof typeof REGULATION_INFO] || {
                  label: grv.regulation,
                  icon: "",
                };

                return (
                  <TableRow key={esc.id} className="hover:bg-muted/5 transition-colors">
                    <TableCell className="font-bold text-xs">
                      {grv.caseNumber || "GRV-CASE"}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{grv.userName || "Complainant"}</TableCell>
                    <TableCell>
                      {grv.category ? (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{ backgroundColor: catInfo.color?.replace("hsl(", "hsla(").replace(")", ", 0.15)"), color: catInfo.color }}
                        >
                          {catInfo.label}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-medium">
                        {regInfo.icon} {grv.regulation}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex flex-col">
                        <span>By: {esc.escalatedBy}</span>
                        <span className="text-[10px] text-muted-foreground">To: {esc.escalatedTo || esc.regulatoryAuthority}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate" title={esc.rationale}>
                      {esc.rationale}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-black ${
                          esc.urgencyLevel === "HIGH" || esc.type === "REGULATORY"
                            ? "bg-red-100 text-red-800"
                            : esc.urgencyLevel === "MEDIUM"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {esc.urgencyLevel || (esc.type === "REGULATORY" ? "HIGH" : "NORMAL")}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(esc.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={esc.status === "PENDING" ? "secondary" : "default"} className="text-[10px] font-bold">
                        {esc.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button size="sm" variant="ghost" className="h-8 p-1 text-primary" onClick={() => onSelectCase(esc.grievanceId)}>
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-12 text-xs text-muted-foreground">
                  No escalated cases in this queue.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
