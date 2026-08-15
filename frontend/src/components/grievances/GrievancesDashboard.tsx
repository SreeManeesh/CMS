import { PageSection, SectionTitle } from "@/components/layout/DashboardLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MessageSquareWarning,
  Clock,
  CheckCircle,
  AlertTriangle,
  Eye,
  MessageSquare,
  ArrowUpRight,
  Timer,
  User,
  Activity,
  Percent,
  Calendar,
  AlertCircle,
  HelpCircle,
  FileText,
  TrendingUp,
} from "lucide-react";
import { Tooltip as UITooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useState, useEffect } from "react";
import { grievancesService } from "@/services/grievancesService";
import { handleApiError } from "@/lib/errorHandler";
import {
  STATUS_INFO,
  PRIORITY_INFO,
  CATEGORY_INFO,
  DashboardMetrics,
  AnalyticsMetrics,
  Grievance,
} from "./types";
import { WorkflowPipelineWidget } from "./WorkflowPipelineWidget";
import { SLAPriorityCards } from "./SLAPriorityCards";
import { CategoryBreakdownGrid } from "./CategoryBreakdownGrid";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip as ChartTooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

interface GrievancesDashboardProps {
  grievances: Grievance[];
  onView: (id: string) => void;
  onComment: (id: string) => void;
  onEscalate: (id: string) => void;
}

export function GrievancesDashboard({ grievances, onView, onComment, onEscalate }: GrievancesDashboardProps) {
  const [operationalMetrics, setOperationalMetrics] = useState<DashboardMetrics | null>(null);
  const [analyticsMetrics, setAnalyticsMetrics] = useState<AnalyticsMetrics | null>(null);
  const [isLoadingOperational, setIsLoadingOperational] = useState(true);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setIsLoadingOperational(true);
        const data = await grievancesService.getDashboardMetrics();
        setOperationalMetrics(data);
      } catch (error) {
        handleApiError(error, "Operational Metrics");
      } finally {
        setIsLoadingOperational(false);
      }

      try {
        setIsLoadingAnalytics(true);
        const data = await grievancesService.getAnalyticsMetrics();
        setAnalyticsMetrics(data);
      } catch (error) {
        handleApiError(error, "Analytics Metrics");
      } finally {
        setIsLoadingAnalytics(false);
      }
    }
    loadData();
  }, []);

  const getStatusStyle = (status: string) => {
    const s = status?.toUpperCase();
    switch (s) {
      case "RESOLVED":
      case "CLOSED":
        return "active";
      case "UNDER_INVESTIGATION":
        return "info";
      case "RECEIVED":
      case "ACKNOWLEDGED":
        return "warning";
      case "REJECTED":
        return "error";
      default:
        return "info";
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    const p = priority?.toUpperCase();
    return PRIORITY_INFO[p as keyof typeof PRIORITY_INFO]?.badgeColor || "bg-gray-100 text-gray-800";
  };

  // ─── Chart Data Formatting Helpers ─────────────────────────────────
  const getCategoryDonutData = () => {
    if (!operationalMetrics?.byCategory) return [];
    return Object.entries(operationalMetrics.byCategory).map(([catKey, value]) => {
      const info = CATEGORY_INFO[catKey as keyof typeof CATEGORY_INFO] || {
        label: catKey,
        color: "hsl(var(--primary))",
      };
      return {
        name: info.label,
        value,
        color: info.color,
      };
    });
  };

  const getRegulationDonutData = () => {
    if (!operationalMetrics?.byRegulation) return [];
    const colors = [
      "hsl(217, 91%, 60%)", // GDPR
      "hsl(25, 95%, 53%)",  // DPDP
      "hsl(174, 72%, 56%)", // CCPA
      "hsl(142, 71%, 45%)", // LGPD
      "hsl(271, 91%, 65%)", // PIPEDA
      "hsl(220, 13%, 46%)", // OTHER
    ];
    return Object.entries(operationalMetrics.byRegulation).map(([regKey, value], index) => {
      return {
        name: regKey,
        value,
        color: colors[index % colors.length],
      };
    });
  };

  // ─── Heatmap Render Helper ──────────────────────────────────────────
  const renderHeatmap = () => {
    if (!analyticsMetrics?.escalationHeatmap) return null;
    const categories = Object.keys(CATEGORY_INFO);
    const regulations = ["GDPR", "DPDP", "CCPA", "LGPD", "PIPEDA"];

    const getHeatmapColor = (count: number) => {
      if (!count || count === 0) return "bg-muted/20 text-muted-foreground/30";
      if (count <= 2) return "bg-violet-100 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 font-bold border border-violet-200 dark:border-violet-900";
      if (count <= 5) return "bg-violet-300 dark:bg-violet-900/60 text-violet-900 dark:text-violet-200 font-bold border border-violet-400 dark:border-violet-800";
      return "bg-violet-600 dark:bg-violet-700 text-white font-extrabold border border-violet-700 dark:border-violet-600 shadow-sm";
    };

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px] border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-left text-xs font-semibold text-muted-foreground w-1/3">Category</th>
              {regulations.map((reg) => (
                <th key={reg} className="p-2 text-center text-xs font-semibold text-muted-foreground">
                  {reg}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map((catKey) => {
              const info = CATEGORY_INFO[catKey as keyof typeof CATEGORY_INFO];
              return (
                <tr key={catKey} className="border-t border-muted/50">
                  <td className="p-2 text-xs font-medium text-foreground py-2.5">
                    {info.label}
                  </td>
                  {regulations.map((reg) => {
                    const count = analyticsMetrics.escalationHeatmap[catKey]?.[reg] || 0;
                    return (
                      <td key={reg} className="p-1 text-center">
                        <div className={`h-8 w-12 mx-auto rounded-md flex items-center justify-center text-xs transition-all ${getHeatmapColor(count)}`}>
                          {count}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ─── SECTION A & B: OPERATIONAL KPI CARDS ──────────────────────── */}
      <PageSection>
        <div className="flex flex-col gap-1 mb-4">
          <SectionTitle>Operational Metrics</SectionTitle>
          <p className="text-xs text-muted-foreground">Real-time status tracking and service level monitoring.</p>
        </div>

        {/* Section A: KPI Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
          <KPICard
            title="Total Grievances"
            value={isLoadingOperational ? "..." : operationalMetrics?.totalGrievances.toString() || "0"}
            icon={<FileText className="h-6 w-6" />}
            variant="info"
          />
          <KPICard
            title="New This Week"
            value={isLoadingOperational ? "..." : operationalMetrics?.newThisWeek.toString() || "0"}
            icon={<TrendingUp className="h-6 w-6" />}
            variant="warning"
          />
          <KPICard
            title="Pending Cases"
            value={isLoadingOperational ? "..." : operationalMetrics?.pendingCount.toString() || "0"}
            icon={<Clock className="h-6 w-6" />}
            variant="warning"
          />
          <KPICard
            title="Resolved Cases"
            value={isLoadingOperational ? "..." : operationalMetrics?.resolvedCount.toString() || "0"}
            icon={<CheckCircle className="h-6 w-6" />}
            variant="success"
          />
          <KPICard
            title="SLA Breaches"
            value={isLoadingOperational ? "..." : operationalMetrics?.slaBreaches.toString() || "0"}
            icon={<AlertCircle className="h-6 w-6" />}
            variant="destructive"
          />
        </div>

        {/* Section B: KPI Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="SLA Compliance Rate"
            value={isLoadingOperational ? "..." : `${operationalMetrics?.slaCompliance}%`}
            icon={<Percent className="h-6 w-6" />}
            variant={operationalMetrics && operationalMetrics.slaCompliance >= 90 ? "success" : "warning"}
          />
          <KPICard
            title="Avg. Resolution Time"
            value={isLoadingOperational ? "..." : `${operationalMetrics?.avgResolutionDays || 0} days`}
            icon={<Timer className="h-6 w-6" />}
          />
          <KPICard
            title="Escalated to Management"
            value={isLoadingOperational ? "..." : operationalMetrics?.escalatedCount.toString() || "0"}
            icon={<AlertTriangle className="h-6 w-6" />}
            variant="destructive"
          />
          <KPICard
            title="Log Intake Today"
            value={isLoadingOperational ? "..." : operationalMetrics?.newToday.toString() || "0"}
            icon={<Calendar className="h-6 w-6" />}
          />
        </div>
      </PageSection>

      {/* ─── SECTION C: DONUT CHARTS (OPERATIONAL) ────────────────────── */}
      <PageSection>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Type/Category Distribution */}
          <Card className="flex flex-col">
            <CardHeader className="pb-0">
              <CardTitle className="text-sm font-semibold text-foreground">Grievance Type Distribution</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow min-h-[300px] flex items-center justify-center">
              {isLoadingOperational ? (
                <div className="text-sm text-muted-foreground">Loading chart...</div>
              ) : getCategoryDonutData().length > 0 ? (
                <div className="w-full h-72 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getCategoryDonutData()}
                        cx="50%"
                        cy="45%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {getCategoryDonutData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend verticalAlign="bottom" height={40} iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No data available</div>
              )}
            </CardContent>
          </Card>

          {/* Regulation Distribution */}
          <Card className="flex flex-col">
            <CardHeader className="pb-0">
              <CardTitle className="text-sm font-semibold text-foreground">Distribution By Regulation</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow min-h-[300px] flex items-center justify-center">
              {isLoadingOperational ? (
                <div className="text-sm text-muted-foreground">Loading chart...</div>
              ) : getRegulationDonutData().length > 0 ? (
                <div className="w-full h-72 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getRegulationDonutData()}
                        cx="50%"
                        cy="45%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {getRegulationDonutData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend verticalAlign="bottom" height={40} iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No data available</div>
              )}
            </CardContent>
          </Card>
        </div>
      </PageSection>

      {/* ─── SECTION D: TREND & PIPELINE WIDGET ───────────────────────── */}
      <PageSection>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Chart (2/3 width) */}
          <Card className="lg:col-span-2 flex flex-col">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground">4-Week Intake Trend</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow min-h-[280px]">
              {isLoadingOperational ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading trend...</div>
              ) : operationalMetrics?.weeklyTrend && operationalMetrics.weeklyTrend.length > 0 ? (
                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={operationalMetrics.weeklyTrend} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No trend data</div>
              )}
            </CardContent>
          </Card>

          {/* Workflow Pipeline (1/3 width) */}
          <WorkflowPipelineWidget
            stages={operationalMetrics?.pipeline || []}
            className={isLoadingOperational ? "opacity-60" : ""}
          />
        </div>
      </PageSection>

      {/* ─── SECTION E: SLA COMPLIANCE BY PRIORITY ───────────────────── */}
      <PageSection>
        <div className="mb-4">
          <SectionTitle className="text-base font-semibold">SLA Compliance by Priority</SectionTitle>
        </div>
        {isLoadingOperational ? (
          <div className="h-24 flex items-center justify-center text-sm text-muted-foreground">Loading SLA metrics...</div>
        ) : (
          <SLAPriorityCards data={operationalMetrics?.slaPriorityData || []} />
        )}
      </PageSection>

      {/* ─── SECTION F: CATEGORY BREAKDOWN GRID ───────────────────────── */}
      <PageSection>
        <div className="mb-4">
          <SectionTitle className="text-base font-semibold">Category Breakdown</SectionTitle>
        </div>
        {isLoadingOperational ? (
          <div className="h-24 flex items-center justify-center text-sm text-muted-foreground">Loading category breakdowns...</div>
        ) : (
          <CategoryBreakdownGrid data={operationalMetrics?.byCategory || {}} />
        )}
      </PageSection>

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* ─── DEEP-DIVE ANALYTICS SECTION ───────────────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      <div className="relative py-4">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-muted-foreground/20" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-background px-4 text-xs font-black tracking-widest text-muted-foreground uppercase flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-violet-500 animate-pulse" />
            Deep-Dive Regulatory Analytics
          </span>
        </div>
      </div>

      <PageSection>
        {/* Section G: Analytics KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <KPICard
            title="Overall Resolution Rate"
            value={isLoadingAnalytics ? "..." : `${analyticsMetrics?.overallResolutionRate}%`}
            icon={<Percent className="h-6 w-6 text-violet-500" />}
          />
          <KPICard
            title="Avg. Investigation Duration"
            value={isLoadingAnalytics ? "..." : `${analyticsMetrics?.avgInvestigationDays} days`}
            icon={<Clock className="h-6 w-6 text-violet-500" />}
          />
          <KPICard
            title="Regulatory Escalation Rate"
            value={isLoadingAnalytics ? "..." : `${analyticsMetrics?.regulatoryEscalationRate}%`}
            icon={<AlertTriangle className="h-6 w-6 text-violet-500" />}
          />
          <KPICard
            title="Repeat Complainants Rate"
            value={isLoadingAnalytics ? "..." : `${analyticsMetrics?.repeatComplainantPct}% (${analyticsMetrics?.repeatComplainantCount} users)`}
            icon={<User className="h-6 w-6 text-violet-500" />}
          />
        </div>

        {/* Section H: 6-Month Regulation Trend + Category Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* 6-Month Regulation Trend */}
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground">6-Month Trend By Regulation</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow min-h-[300px]">
              {isLoadingAnalytics ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading trend...</div>
              ) : analyticsMetrics?.regulationTrend && analyticsMetrics.regulationTrend.length > 0 ? (
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analyticsMetrics.regulationTrend} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 9 }} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Line type="monotone" dataKey="GDPR" stroke="hsl(217, 91%, 60%)" strokeWidth={1.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="DPDP" stroke="hsl(25, 95%, 53%)" strokeWidth={1.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="CCPA" stroke="hsl(174, 72%, 56%)" strokeWidth={1.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="LGPD" stroke="hsl(142, 71%, 45%)" strokeWidth={1.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="PIPEDA" stroke="hsl(271, 91%, 65%)" strokeWidth={1.5} dot={{ r: 3 }} />
                      <Legend wrapperStyle={{ fontSize: "9px", paddingTop: "10px" }} iconSize={6} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No trend data</div>
              )}
            </CardContent>
          </Card>

          {/* Category Distribution (Donut for Analytics) */}
          <Card className="flex flex-col">
            <CardHeader className="pb-0">
              <CardTitle className="text-sm font-semibold text-foreground">Resolution Rate By Category</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow min-h-[300px] flex items-center justify-center">
              {isLoadingAnalytics ? (
                <div className="text-sm text-muted-foreground">Loading resolution rate...</div>
              ) : analyticsMetrics?.resolutionByCategory && analyticsMetrics.resolutionByCategory.length > 0 ? (
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analyticsMetrics.resolutionByCategory.map(c => ({
                        name: CATEGORY_INFO[c.category as keyof typeof CATEGORY_INFO]?.label || c.category,
                        Rate: c.rate,
                        fill: CATEGORY_INFO[c.category as keyof typeof CATEGORY_INFO]?.color || "hsl(var(--primary))",
                      }))}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 9 }} />
                      <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 8 }} />
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="Rate" radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No resolution rate data</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section I: Top Complaint Sources Table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground">Top Complaint Intake Channels</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAnalytics ? (
                <div className="text-sm text-muted-foreground py-6 text-center">Loading channels...</div>
              ) : analyticsMetrics?.topSources && analyticsMetrics.topSources.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-muted">
                        <th className="p-2 text-left text-xs font-semibold text-muted-foreground">Channel</th>
                        <th className="p-2 text-right text-xs font-semibold text-muted-foreground">Case Count</th>
                        <th className="p-2 text-right text-xs font-semibold text-muted-foreground">Percentage of Total</th>
                        <th className="p-2 text-left text-xs font-semibold text-muted-foreground">Intake Distribution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analyticsMetrics.topSources.map((sourceItem) => {
                        const channelLabel = sourceItem.source.replace("GRV_", "").replace("_", " ");
                        return (
                          <tr key={sourceItem.source} className="border-b border-muted/50 hover:bg-muted/10 transition-colors">
                            <td className="p-2 text-xs font-medium text-foreground capitalize">{channelLabel}</td>
                            <td className="p-2 text-right text-xs font-bold text-foreground">{sourceItem.count}</td>
                            <td className="p-2 text-right text-xs font-medium text-muted-foreground">{sourceItem.pctOfTotal}%</td>
                            <td className="p-2 text-left text-xs w-1/3">
                              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-primary rounded-full"
                                  style={{ width: `${sourceItem.pctOfTotal}%` }}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground py-6 text-center">No channel data available</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section J: Escalation Heatmap + Investigation Duration Histogram */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Heatmap */}
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                Escalation Intensity Heatmap
                <UITooltip>
                  <TooltipTrigger>
                    <HelpCircle className="h-4 w-4 text-muted-foreground cursor-pointer" />
                  </TooltipTrigger>
                  <TooltipContent>
                    Represents volume of escalated cases mapped by category against key regulations.
                  </TooltipContent>
                </UITooltip>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
              {isLoadingAnalytics ? (
                <div className="text-sm text-muted-foreground py-12 text-center">Loading heatmap...</div>
              ) : (
                renderHeatmap()
              )}
            </CardContent>
          </Card>

          {/* Histogram */}
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground">Investigation Duration Distribution (Days)</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow min-h-[300px]">
              {isLoadingAnalytics ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading distribution...</div>
              ) : analyticsMetrics?.investigationDistribution && analyticsMetrics.investigationDistribution.length > 0 ? (
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsMetrics.investigationDistribution} margin={{ top: 10, right: 20, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="range" tick={{ fontSize: 9 }} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="count" fill="hsl(271, 91%, 65%)" radius={[4, 4, 0, 0]} barSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No duration data available</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section K: Repeat Complainants Table + Complainant Response Rate Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Repeat Complainants Table (2/3 width) */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground">High-Frequency Complainants</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAnalytics ? (
                <div className="text-sm text-muted-foreground py-6 text-center">Loading repeat complainants...</div>
              ) : analyticsMetrics?.repeatComplainants && analyticsMetrics.repeatComplainants.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-muted">
                        <th className="p-2 text-left text-xs font-semibold text-muted-foreground">Complainant</th>
                        <th className="p-2 text-center text-xs font-semibold text-muted-foreground">Total Grievances</th>
                        <th className="p-2 text-left text-xs font-semibold text-muted-foreground">Last Grievance Date</th>
                        <th className="p-2 text-left text-xs font-semibold text-muted-foreground">Involved Categories</th>
                        <th className="p-2 text-left text-xs font-semibold text-muted-foreground">Latest Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analyticsMetrics.repeatComplainants.map((item, idx) => (
                        <tr key={idx} className="border-b border-muted/50 hover:bg-muted/10 transition-colors">
                          <td className="p-2 text-xs font-medium text-foreground">{item.complainant}</td>
                          <td className="p-2 text-center text-xs font-bold text-red-500">{item.grievanceCount}</td>
                          <td className="p-2 text-xs text-muted-foreground">
                            {item.lastGrievanceDate ? new Date(item.lastGrievanceDate).toLocaleDateString() : ""}
                          </td>
                          <td className="p-2 text-xs text-muted-foreground max-w-[200px] truncate">
                            {item.categories.map((c: string) => CATEGORY_INFO[c as keyof typeof CATEGORY_INFO]?.label || c).join(", ")}
                          </td>
                          <td className="p-2 text-xs">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              getStatusStyle(item.latestStatus) === "active" ? "bg-green-100 text-green-800" :
                              getStatusStyle(item.latestStatus) === "error" ? "bg-red-100 text-red-800" : "bg-blue-100 text-blue-800"
                            }`}>
                              {item.latestStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground py-6 text-center">No repeating complainants flagged.</div>
              )}
            </CardContent>
          </Card>

          {/* Complainant Response Rate Panel (1/3 width) */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-foreground">Complainant Information Request Response Rate</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col justify-center items-center py-6 space-y-4">
              {isLoadingAnalytics ? (
                <div className="text-sm text-muted-foreground">Loading rate...</div>
              ) : (
                <>
                  <div className="relative h-36 w-36 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Responded", value: analyticsMetrics?.responseRate.responsesReceived || 0, fill: "hsl(142, 71%, 45%)" },
                            { name: "Pending", value: analyticsMetrics?.responseRate.responsesPending || 0, fill: "hsl(0, 72%, 51%)" },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={55}
                          dataKey="value"
                        >
                          <Cell fill="hsl(142, 71%, 45%)" />
                          <Cell fill="hsl(0, 72%, 51%)" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-black text-foreground">{analyticsMetrics?.responseRate.responseRate}%</span>
                      <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Response Rate</span>
                    </div>
                  </div>
                  <div className="w-full space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Requests Sent:</span>
                      <span className="font-bold text-foreground">{analyticsMetrics?.responseRate.totalInfoRequests}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Responses Received:</span>
                      <span className="font-bold text-green-600 dark:text-green-400">{analyticsMetrics?.responseRate.responsesReceived}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Awaiting Response:</span>
                      <span className="font-bold text-red-500">{analyticsMetrics?.responseRate.responsesPending}</span>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </PageSection>

      {/* ─── ACTIVE CASES LIST (BOTTOM OF DASHBOARD) ────────────────── */}
      <PageSection>
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-6">
            <SectionTitle>Active Grievance Cases</SectionTitle>
            <Button variant="outline" size="sm" onClick={() => onView("all")}>
              View Inbox List
            </Button>
          </div>

          <div className="space-y-4">
            {Array.isArray(grievances) && grievances.length > 0 ? (
              grievances.slice(0, 5).map((grievance) => (
                <Card key={grievance.id} className="hover:shadow-card-hover transition-shadow relative overflow-hidden">
                  <div className={`absolute top-0 bottom-0 left-0 w-1 ${
                    getPriorityBadgeColor(grievance.priority).includes("red") ? "bg-red-500" :
                    getPriorityBadgeColor(grievance.priority).includes("amber") ? "bg-amber-500" : "bg-gray-400"
                  }`} />
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base font-semibold">
                            {grievance.caseNumber || grievance.id}
                          </CardTitle>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityBadgeColor(grievance.priority)}`}>
                            {grievance.priority}
                          </span>
                          {grievance.regulation && (
                            <span className="text-sm" title={`Invokes Regulation: ${grievance.regulation}`}>
                              {grievance.regulation === "GDPR" ? "🇪🇺" :
                               grievance.regulation === "DPDP" ? "🇮🇳" :
                               grievance.regulation === "CCPA" ? "🇺🇸" :
                               grievance.regulation === "LGPD" ? "🇧🇷" : "🇨🇦"} {grievance.regulation}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {grievance.subject}
                        </p>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        getStatusStyle(grievance.status) === "active" ? "bg-green-100 text-green-800" :
                        getStatusStyle(grievance.status) === "info" ? "bg-blue-100 text-blue-800" :
                        getStatusStyle(grievance.status) === "error" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                      }`}>
                        {grievance.status.replace("_", " ")}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground mb-4">
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {grievance.userName || grievance.userId}
                      </span>
                      <span>Category: {CATEGORY_INFO[grievance.category as keyof typeof CATEGORY_INFO]?.label || grievance.category}</span>
                      <span>Created: {new Date(grievance.createdAt).toLocaleDateString()}</span>
                      <span>Assigned: {grievance.assignedTo || "Unassigned"}</span>
                    </div>
                    <div className="flex items-center flex-wrap gap-2">
                      <UITooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 group"
                            onClick={() => onView(grievance.id)}
                          >
                            <Eye className="h-4 w-4 sm:mr-1" />
                            <span className="hidden sm:inline">View Details</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>View Details</TooltipContent>
                      </UITooltip>
                      <UITooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 group"
                            onClick={() => onComment(grievance.id)}
                          >
                            <MessageSquare className="h-4 w-4 sm:mr-1" />
                            <span className="hidden sm:inline">Add Comment</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Add Comment</TooltipContent>
                      </UITooltip>
                      {grievance.escalationStatus === "NOT_ESCALATED" && (
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 text-destructive hover:text-destructive group"
                              onClick={() => onEscalate(grievance.id)}
                            >
                              <ArrowUpRight className="h-4 w-4 sm:mr-1" />
                              <span className="hidden sm:inline">Escalate</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Escalate Case</TooltipContent>
                        </UITooltip>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 border-2 border-dashed rounded-lg bg-muted/20">
                <p className="text-muted-foreground">No active grievances found.</p>
              </div>
            )}
          </div>
        </div>
      </PageSection>
    </div>
  );
}
