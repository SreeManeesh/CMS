import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  LayoutDashboard,
  Inbox,
  FileText,
  Shield,
  Plus,
  Download,
  AlertTriangle,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Import Custom Grievance Components
import { GrievancesDashboard } from "@/components/grievances/GrievancesDashboard";
import { GrievancesList } from "@/components/grievances/GrievancesList";
import { GrievanceCaseView } from "@/components/grievances/GrievanceCaseView";
import { EscalationManagement } from "@/components/grievances/EscalationManagement";
import { GrievanceEvidence } from "@/components/grievances/GrievanceEvidence";
import { NewGrievanceDialog } from "@/components/grievances/NewGrievanceDialog";

import { useToast } from "@/hooks/use-toast";
import { grievancesService } from "@/services/grievancesService";
import { handleApiError } from "@/lib/errorHandler";
import { Grievance } from "@/components/grievances/types";

export default function Grievances() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const { toast } = useToast();

  // State for Grievances List
  const [grievancesList, setGrievancesList] = useState<Grievance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchGrievances = async () => {
    try {
      setIsLoading(true);
      const res = await grievancesService.getAll();
      setGrievancesList(res.data || []);
    } catch (error) {
      handleApiError(error, 'Grievances');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGrievances();
  }, []);

  const handleSelectCase = (caseId: string) => {
    if (caseId === "all") {
      setActiveTab("grievances");
      setSelectedCaseId(null);
    } else {
      setSelectedCaseId(caseId);
      setActiveTab("case-view");
    }
  };

  const handleEscalate = async (id: string) => {
    try {
      await grievancesService.escalate(id);
      toast({
        title: "Case Escalated",
        description: `Case ${id} has been internally escalated.`,
        variant: "destructive",
      });
      fetchGrievances();
    } catch (error) {
      handleApiError(error, 'Escalate Case');
    }
  };

  return (
    <DashboardLayout
      title="Grievances"
      actions={
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Export Report</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Export Report</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="sm" onClick={() => setIsNewRequestOpen(true)}>
                <Plus className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Log Grievance</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Log New Grievance</TooltipContent>
          </Tooltip>
        </div>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        {/* Mobile Tab Selector */}
        <div className="sm:hidden mb-4">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select view" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dashboard">
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </div>
              </SelectItem>
              <SelectItem value="grievances">
                <div className="flex items-center gap-2">
                  <Inbox className="h-4 w-4" />
                  <span>Grievances Inbox</span>
                </div>
              </SelectItem>
              <SelectItem value="case-view">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span>Case View</span>
                </div>
              </SelectItem>
              <SelectItem value="escalation">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Escalations</span>
                </div>
              </SelectItem>
              <SelectItem value="evidence">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <span>Evidence & Logs</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Desktop Tabs List */}
        <TabsList className="hidden sm:grid w-full grid-cols-5 h-auto p-1 bg-muted/50">
          <TabsTrigger value="dashboard" className="flex items-center gap-2 py-2.5">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </TabsTrigger>
          <TabsTrigger value="grievances" className="flex items-center gap-2 py-2.5">
            <Inbox className="h-4 w-4" />
            <span className="hidden sm:inline">Grievances Inbox</span>
          </TabsTrigger>
          <TabsTrigger value="case-view" className="flex items-center gap-2 py-2.5">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Case View</span>
          </TabsTrigger>
          <TabsTrigger value="escalation" className="flex items-center gap-2 py-2.5">
            <AlertTriangle className="h-4 w-4" />
            <span className="hidden sm:inline">Escalations</span>
          </TabsTrigger>
          <TabsTrigger value="evidence" className="flex items-center gap-2 py-2.5">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">Evidence & Logs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="m-0 focus-visible:ring-0">
          <GrievancesDashboard
            grievances={grievancesList}
            onView={handleSelectCase}
            onComment={(id) => {
              setSelectedCaseId(id);
              setActiveTab("case-view");
              toast({ title: "Opening Memo", description: "Use the 'Internal Notes' tab to add comments." });
            }}
            onEscalate={handleEscalate}
          />
        </TabsContent>

        <TabsContent value="grievances" className="m-0 focus-visible:ring-0">
          <GrievancesList onSelectCase={handleSelectCase} />
        </TabsContent>

        <TabsContent value="case-view" className="m-0 focus-visible:ring-0">
          {selectedCaseId ? (
            <GrievanceCaseView
              caseId={selectedCaseId}
              onBack={() => setActiveTab("grievances")}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <p className="text-muted-foreground mb-4">No grievance selected.</p>
              <Button onClick={() => setActiveTab("grievances")}>Go to Grievances Inbox</Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="escalation" className="m-0 focus-visible:ring-0">
          <EscalationManagement onSelectCase={handleSelectCase} />
        </TabsContent>

        <TabsContent value="evidence" className="m-0 focus-visible:ring-0">
          <GrievanceEvidence />
        </TabsContent>
      </Tabs>

      <NewGrievanceDialog
        open={isNewRequestOpen}
        onOpenChange={setIsNewRequestOpen}
        onSubmit={() => {
          toast({ title: "Grievance Logged", description: "The case has been generated and queued." });
          fetchGrievances();
        }}
        title="Log New Grievance"
        description="Manually log a grievance received via email, phone, or in-person."
      />
    </DashboardLayout>
  );
}
