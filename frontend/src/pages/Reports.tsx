import { DashboardLayout, PageSection, SectionTitle } from "@/components/layout/DashboardLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { TrendLineChart } from "@/components/charts/TrendLineChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FileCheck,
  Scale,
  MessageSquareWarning,
  Shield,
  Download,
  Calendar,
  Plus,
  FileText,
  Trash2,
  Loader2,
  X,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { reportsService, type GeneratedReport } from "@/services/reportsLogsSecurityService";
import { dashboardService } from "@/services/dashboardService";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";

const reportTrends = [
  { name: "Jan", consent: 12, rights: 8, grievance: 4, compliance: 2 },
  { name: "Feb", consent: 15, rights: 10, grievance: 5, compliance: 3 },
  { name: "Mar", consent: 18, rights: 12, grievance: 6, compliance: 4 },
  { name: "Apr", consent: 14, rights: 9, grievance: 3, compliance: 2 },
  { name: "May", consent: 20, rights: 15, grievance: 7, compliance: 5 },
  { name: "Jun", consent: 22, rights: 14, grievance: 5, compliance: 4 },
];

const reportTypeMapping = [
  {
    id: "CONSENT",
    title: "Consent Reports",
    description: "Consent collection, status, and lifecycle analytics",
    icon: FileCheck,
  },
  {
    id: "RIGHTS",
    title: "Rights Fulfilment Reports",
    description: "Data principal rights request processing metrics",
    icon: Scale,
  },
  {
    id: "AUDIT",
    title: "Audit Reports",
    description: "Detailed system audit and log analytics",
    icon: MessageSquareWarning,
  },
  {
    id: "COMPLIANCE",
    title: "Compliance Reports",
    description: "Overall DPDP Act compliance status and audit trails",
    icon: Shield,
  },
];

const PENDING_STATUSES = new Set(["RPT_PENDING", "RPT_PROCESSING"]);

function formatFileSize(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusBadge(status: string) {
  switch (status) {
    case "RPT_COMPLETED":
      return <Badge className="bg-success/10 text-success border-success/30">Completed</Badge>;
    case "RPT_FAILED":
      return <Badge className="bg-destructive/10 text-destructive border-destructive/30">Failed</Badge>;
    case "RPT_PROCESSING":
      return (
        <Badge variant="secondary" className="gap-1">
          <Loader2 className="h-3 w-3 animate-spin" /> Processing
        </Badge>
      );
    default:
      return <Badge variant="secondary">Pending</Badge>;
  }
}

function typeLabel(type: string) {
  return reportTypeMapping.find((r) => r.id === type)?.title ?? type;
}

export default function Reports() {
  const [reports, setReports] = useState<GeneratedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const { toast } = useToast();

  const generateCardRef = useRef<HTMLDivElement>(null);
  const listSectionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const { data: trendsData } = useQuery({
    queryKey: ["dashboard-trends"],
    queryFn: () => dashboardService.getChartData("trends"),
  });

  const liveTrends = trendsData?.data || [];

  const [generateForm, setGenerateForm] = useState({
    name: "",
    reportType: "CONSENT",
    startDate: "",
    endDate: "",
    format: "PDF"
  });

  const fetchReports = async () => {
    try {
      const result = await reportsService.getAll();
      if (result && result.data) {
        setReports(result.data);
      }
    } catch (error) {
      console.error("Failed to fetch reports", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Poll while any report is still being generated
  useEffect(() => {
    if (!reports.some((r) => PENDING_STATUSES.has(r.status))) return;
    const timer = setTimeout(fetchReports, 3000);
    return () => clearTimeout(timer);
  }, [reports]);

  const handleGenerate = async () => {
    if (!generateForm.name) {
      toast({
        title: "Validation Error",
        description: "Please provide a name for the report.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      await reportsService.create({
        name: generateForm.name,
        reportType: generateForm.reportType,
        format: generateForm.format,
        parameters: {
          startDate: generateForm.startDate,
          endDate: generateForm.endDate
        }
      });
      toast({
        title: "Success",
        description: "Report generation started successfully."
      });
      setGenerateForm({ ...generateForm, name: "" });
      fetchReports();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate report.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const scrollToGenerate = () => {
    generateCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => nameInputRef.current?.focus(), 400);
  };

  const handleDownload = async (report: GeneratedReport) => {
    try {
      await reportsService.download(report);
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "The report file could not be downloaded.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (report: GeneratedReport) => {
    if (!window.confirm(`Delete report "${report.name}"? This cannot be undone.`)) return;
    try {
      await reportsService.delete(report.id);
      toast({ title: "Deleted", description: "Report removed." });
      fetchReports();
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "The report could not be deleted.",
        variant: "destructive"
      });
    }
  };

  const viewAllByType = (type: string) => {
    setTypeFilter(type);
    setTimeout(() => listSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const visibleReports = typeFilter
    ? reports.filter((r) => r.reportType === typeFilter)
    : reports;

  // Compute metrics
  const getCountByType = (type: string) => reports.filter(r => r.reportType === type).length;
  const getLastGeneratedByType = (type: string) => {
    const typeReports = reports.filter(r => r.reportType === type);
    if (typeReports.length === 0) return "Never";
    const latest = [...typeReports].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    return format(new Date(latest.createdAt), "yyyy-MM-dd");
  };
  return (
    <DashboardLayout
      title="Reports"

      actions={
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="sm" onClick={scrollToGenerate}>
              <Plus className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Generate Report</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Generate Report</TooltipContent>
        </Tooltip>
      }
    >
      {/* KPI Cards */}
      <PageSection className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <KPICard key={i} title="Loading..." value="..." icon={<Skeleton className="h-6 w-6" />} />
            ))
          ) : (
            <>
              <KPICard
                title="Consent Reports"
                value={getCountByType("CONSENT").toString()}
                icon={<FileCheck className="h-6 w-6" />}
                className="h-full"
              />
              <KPICard
                title="Rights Reports"
                value={getCountByType("RIGHTS").toString()}
                icon={<Scale className="h-6 w-6" />}
                className="h-full"
              />
              <KPICard
                title="Audit Reports"
                value={getCountByType("AUDIT").toString()}
                icon={<MessageSquareWarning className="h-6 w-6" />}
                className="h-full"
              />
              <KPICard
                title="Compliance Reports"
                value={getCountByType("COMPLIANCE").toString()}
                icon={<Shield className="h-6 w-6" />}
                variant="success"
                className="h-full"
              />
            </>
          )}
        </div>
      </PageSection>

      {/* Report Generation & Trends */}
      <PageSection className="mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Quick Generate */}
          <div ref={generateCardRef} className="dashboard-card lg:h-full flex flex-col">
            <SectionTitle>Quick Generate</SectionTitle>
            <div className="mt-4 space-y-4 flex-grow">
              <div className="space-y-2">
                <Label>Report Name</Label>
                <Input
                  ref={nameInputRef}
                  placeholder="Monthly Compliance"
                  value={generateForm.name}
                  onChange={(e) => setGenerateForm({ ...generateForm, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select
                  value={generateForm.reportType}
                  onValueChange={(val) => setGenerateForm({ ...generateForm, reportType: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONSENT">Consent Report</SelectItem>
                    <SelectItem value="RIGHTS">Rights Fulfilment Report</SelectItem>
                    <SelectItem value="AUDIT">Audit Report</SelectItem>
                    <SelectItem value="COMPLIANCE">Compliance Report</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="date"
                      className="pl-9"
                      value={generateForm.startDate}
                      onChange={(e) => setGenerateForm({ ...generateForm, startDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="date"
                      className="pl-9"
                      value={generateForm.endDate}
                      onChange={(e) => setGenerateForm({ ...generateForm, endDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Format</Label>
                <Select
                  value={generateForm.format}
                  onValueChange={(val) => setGenerateForm({ ...generateForm, format: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PDF">PDF</SelectItem>
                    <SelectItem value="CSV">CSV</SelectItem>
                    <SelectItem value="XLSX">Excel</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                className="w-full mt-auto"
                onClick={handleGenerate}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Generate Report
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Trends Chart */}
          <div className="lg:col-span-2 lg:h-full">
            <TrendLineChart
              data={liveTrends.length > 0 ? liveTrends : reportTrends}
              lines={[
                { dataKey: "active", color: "hsl(142, 76%, 36%)", label: "Consents" },
                { dataKey: "rights", color: "hsl(199, 89%, 48%)", label: "Rights" },
                { dataKey: "grievances", color: "hsl(262, 83%, 58%)", label: "Grievances" },
              ]}
              title="Global Activity Trends"
            />
          </div>
        </div>
      </PageSection>

      {/* Report Type Cards */}
      <PageSection className="mb-8">
        <div className="dashboard-card">
          <SectionTitle>Report Categories</SectionTitle>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {loading ? (
              Array(4).fill(0).map((_, i) => (
                <Card key={i} className="hover:shadow-card-hover transition-shadow">
                  <CardHeader className="pb-3">
                    <Skeleton className="h-10 w-full" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : (
              reportTypeMapping.map((report) => {
                const Icon = report.icon;
                const count = getCountByType(report.id);
                const lastGenerated = getLastGeneratedByType(report.id);

                return (
                  <Card key={report.id} className="hover:shadow-card-hover transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-primary/10 text-primary">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{report.title}</CardTitle>
                            <CardDescription className="text-xs mt-0.5">
                              {count} reports generated
                            </CardDescription>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-4">
                        {report.description}
                      </p>
                      <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                        <span>Last generated</span>
                        <span className="font-medium text-foreground">{lastGenerated}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => viewAllByType(report.id)}>
                          <FileText className="h-4 w-4 mr-1" />
                          View All
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => setGenerateForm({ ...generateForm, reportType: report.id })}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Select
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </PageSection>

      {/* Generated Reports List */}
      <PageSection>
        <div ref={listSectionRef} className="dashboard-card scroll-mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle>Generated Reports</SectionTitle>
            {typeFilter && (
              <Button variant="outline" size="sm" onClick={() => setTypeFilter(null)}>
                <X className="h-4 w-4 mr-1" />
                Clear filter ({typeLabel(typeFilter)})
              </Button>
            )}
            {reports.some((r) => PENDING_STATUSES.has(r.status)) && (
              <span className="text-xs text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                Auto-refreshing…
              </span>
            )}
          </div>
          <div className="mt-4 rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <Skeleton className="h-10 w-full" />
                    </TableCell>
                  </TableRow>
                ) : visibleReports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                      No {typeFilter ? typeLabel(typeFilter).toLowerCase() : ""} reports generated yet.
                      Use the Quick Generate form above to create one.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleReports.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium max-w-[220px] truncate">{r.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="whitespace-nowrap">{typeLabel(r.reportType)}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{r.format}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatFileSize(r.fileSize)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {format(new Date(r.createdAt), "dd MMM yyyy HH:mm")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                disabled={r.status !== "RPT_COMPLETED"}
                                onClick={() => handleDownload(r)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {r.status === "RPT_COMPLETED" ? "Download" : "Not ready yet"}
                            </TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => handleDelete(r)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Delete</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </PageSection>
    </DashboardLayout>
  );
}