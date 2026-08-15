import { useState, useEffect, useCallback, useRef } from "react";
import { DashboardLayout, PageSection, SectionTitle } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft,
  Plus,
  RefreshCw,
  Trash2,
  FileText,
  Download,
  ExternalLink,
} from "lucide-react";
import { assessmentService } from "@/services/assessmentService";

const RUNNING_STATUSES = new Set([
  "INITIALIZING",
  "DISCOVERING",
  "ANALYZING_BUSINESS",
  "CRAWLING",
  "SCANNING_COMPLIANCE",
  "CALCULATING",
  "GENERATING_REPORT",
]);

const POLL_MS = 10000;

const inr = (n: any, dec = 2) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? "—"
    : "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: dec, minimumFractionDigits: 0 });
const usd = (n: any) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? "—"
    : "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const fmtDate = (iso: any) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const statusVariant = (status: string) => {
  if (status === "COMPLETED") return "default";
  if (status === "FAILED") return "destructive";
  if (RUNNING_STATUSES.has(status)) return "secondary";
  return "outline";
};
const statusLabel = (status: string) =>
  status === "COMPLETED" ? "Completed" : status === "FAILED" ? "Failed" : status.replace(/_/g, " ").toLowerCase();
const gradeVariant = (g: string) => (g === "A" || g === "B" ? "default" : g === "C" ? "secondary" : "destructive");
const riskVariant = (r: string) => (r === "LOW" ? "default" : r === "MEDIUM" ? "secondary" : "destructive");

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "discovery", label: "Discovery" },
  { key: "cookies", label: "Cookies" },
  { key: "third-parties", label: "Third parties" },
  { key: "compliance", label: "Compliance" },
  { key: "business-value", label: "Business value" },
  { key: "exposure", label: "Exposure" },
  { key: "findings", label: "Findings" },
  { key: "report", label: "Report" },
];

function StatCard({ label, value, sub, className }: { label: string; value: any; sub?: string; className?: string }) {
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <p className="text-xs font-medium text-muted-foreground leading-tight">{label}</p>
        <p className="text-2xl font-bold text-foreground tracking-tight mt-1 truncate">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5 truncate">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function PanelLoading() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-2/3" />
    </div>
  );
}

function usePanelData<T>(fetcher: () => Promise<T>, disabled: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (disabled) return;
    let cancelled = false;
    setLoading(true);
    fetcher()
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e: any) => { if (!cancelled) setError(e?.response?.data?.message || e?.message || "Request failed"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [disabled, fetcher]);
  return { data, loading, error };
}

/* ── Tab panels ────────────────────────────────────────── */

function OverviewPanel({ id, detail }: { id: string; detail: any }) {
  const a = detail;
  const openReport = () => {
    window.open(`/api/v1/cookie-assessment/assessments/${id}/report?format=html`, "_blank");
  };
  return (
    <div className="space-y-4">
      {a.reportAvailable && (
        <Button size="sm" onClick={openReport}>
          <ExternalLink className="h-4 w-4 mr-1.5" /> Open HTML report
        </Button>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Compliance score"
          value={a.complianceScore !== null && a.complianceScore !== undefined ? Number(a.complianceScore).toFixed(1) + " / 100" : "—"}
          sub={"Grade " + (a.complianceGrade || "—") + " · gap " + (a.complianceGap ?? "—") + "%"}
        />
        <StatCard label="Risk level" value={a.riskLevel || "—"} />
        <StatCard label="Pages crawled" value={String(a.pagesCrawled ?? 0)} />
        <StatCard label="Cookies detected" value={String(a.cookiesDetected ?? 0)} sub={a.firstPartyCookies !== null && a.firstPartyCookies !== undefined ? a.firstPartyCookies + " first-party · " + a.thirdPartyCookies + " third-party" : ""} />
        <StatCard label="Digital business value" value={a.businessValueAvailable ? inr(a.digitalBusinessValue, 0) : "—"} />
        <StatCard label="Exposure (BVaR)" value={a.exposureAvailable ? inr(a.riskAdjustedBVaR, 0) : "—"} sub={a.exposureAvailable ? "risk factor " + Math.round((a.riskFactor ?? 0) * 100) + "%" : ""} />
        <StatCard label="Third-party domains" value={String(a.thirdPartyDomainCount ?? 0)} />
        {a.businessInputs && (
          <>
            <StatCard label="Annual revenue" value={a.businessInputs.annualRevenue ? inr(a.businessInputs.annualRevenue, 0) : "—"} sub={a.businessInputs.revenueSource ? String(a.businessInputs.revenueSource).replace(/_/g, " ").toLowerCase() : "not provided"} />
            <StatCard label="Digital contribution" value={a.businessInputs.digitalContribution !== null && a.businessInputs.digitalContribution !== undefined ? Math.round(a.businessInputs.digitalContribution * 100) + "%" : "—"} />
          </>
        )}
      </div>
      {a.config && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Scan configuration</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Max depth {a.config.maxDepth} · max pages {a.config.maxPages} · same-origin only {a.config.sameOriginOnly ? "yes" : "no"}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function DiscoveryPanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getDiscovery(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data || !data.pages || !data.pages.length) return <p className="text-sm text-muted-foreground">No pages discovered.</p>;
  const types = Object.keys(data.pageTypes || {}).map((k) => `${k}: ${data.pageTypes[k]}`).join(" · ");
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{data.pageCount} page(s) · {types}</p>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>URL</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>HTTP</TableHead>
              <TableHead>Depth</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Title</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.pages.map((p: any) => (
              <TableRow key={p.url}>
                <TableCell className="max-w-xs truncate">{p.url}</TableCell>
                <TableCell><Badge variant="outline">{p.pageType || "GENERAL"}</Badge></TableCell>
                <TableCell>{p.httpStatus ?? "—"}</TableCell>
                <TableCell>{p.depth ?? "—"}</TableCell>
                <TableCell>{p.source || "—"}</TableCell>
                <TableCell className="max-w-xs truncate">{p.title || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function CookiesPanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getCookies(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) return null;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Total" value={data.total} />
        <StatCard label="First-party" value={data.summary?.firstParty ?? 0} />
        <StatCard label="Third-party" value={data.summary?.thirdParty ?? 0} />
      </div>
      {!data.items?.length ? (
        <p className="text-sm text-muted-foreground">No cookies were detected on the scanned pages.</p>
      ) : (
        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Path</TableHead>
                <TableHead>Party</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Secure</TableHead>
                <TableHead>HttpOnly</TableHead>
                <TableHead>SameSite</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Source page</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((ck: any, i: number) => (
                <TableRow key={ck.id || i}>
                  <TableCell className="max-w-xs truncate">{ck.name}</TableCell>
                  <TableCell>{ck.domain || "—"}</TableCell>
                  <TableCell>{ck.path || "—"}</TableCell>
                  <TableCell>
                    {ck.party ? (
                      <Badge variant={ck.party === "FIRST_PARTY" ? "default" : "secondary"}>
                        {String(ck.party).replace(/_/g, " ").toLowerCase()}
                      </Badge>
                    ) : "—"}
                  </TableCell>
                  <TableCell>{ck.category ? <Badge variant="outline">{String(ck.category).replace(/_/g, " ").toLowerCase()}</Badge> : "—"}</TableCell>
                  <TableCell>{ck.secure ? "Yes" : ck.secure === false ? "No" : "—"}</TableCell>
                  <TableCell>{ck.httpOnly ? "Yes" : ck.httpOnly === false ? "No" : "—"}</TableCell>
                  <TableCell>{ck.sameSite || "—"}</TableCell>
                  <TableCell>{ck.expires === null || ck.expires === undefined ? "Session" : new Date(ck.expires).toLocaleDateString("en-IN")}</TableCell>
                  <TableCell className="max-w-xs truncate">{ck.sourcePage || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function ThirdPartiesPanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getThirdParties(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data?.items?.length) return <p className="text-sm text-muted-foreground">No third-party domains detected.</p>;
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Domain</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Purpose</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((t: any, i: number) => (
            <TableRow key={t.id || i}>
              <TableCell>{t.domain}</TableCell>
              <TableCell><Badge variant="outline">{t.category || "OTHER"}</Badge></TableCell>
              <TableCell>{t.purpose || "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function CompliancePanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getCompliance(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) return null;
  const c = data;
  const ringColor = c.grade === "A" || c.grade === "B" ? "bg-success" : c.grade === "C" ? "bg-warning" : "bg-destructive";
  const stats = [
    ["Grade", c.grade || "—"],
    ["Risk", c.riskLevel || "—"],
    ["Gap", (c.gap ?? "—") + "%"],
    ["Passed", c.counts?.passed ?? 0],
    ["Partial", c.counts?.partial ?? 0],
    ["Failed", c.counts?.failed ?? 0],
    ["Not assessed", c.counts?.notAssessed ?? 0],
    ["Controls", c.factors?.length ?? 0],
  ] as const;
  const statusBadge = (s: string) => (
    <Badge variant={s === "PASS" ? "default" : s === "PARTIAL" ? "secondary" : s === "FAIL" ? "destructive" : "outline"}>
      {String(s).replace(/_/g, " ")}
    </Badge>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div
          className={cn("h-24 w-24 rounded-full flex items-center justify-center text-white text-2xl font-bold", ringColor)}
        >
          {c.score === null || c.score === undefined ? "—" : Number(c.score).toFixed(1)}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
          {stats.map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-lg font-semibold">{value}</p>
            </div>
          ))}
        </div>
      </div>
      {c.factors.map((f: any) => (
        <Card key={f.factorNumber}>
          <CardContent className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{f.factorNumber}. {f.factorName}</p>
                <p className="text-xs text-muted-foreground">{f.description || ""} · weight {f.weight}</p>
              </div>
              {statusBadge(f.status)}
            </div>
            {Array.isArray(f.evidence) && f.evidence.length > 0 && (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {f.evidence.map((item: any) => (typeof item === "string" ? item : item?.url ? item.url + (item.snippet ? " — " + item.snippet : "") : JSON.stringify(item))).join("\n")}
              </p>
            )}
            {(!f.evidence || !f.evidence.length) && Array.isArray(f.limitations) && f.limitations.length > 0 && (
              <p className="text-sm text-muted-foreground">{f.limitations.join(" ")}</p>
            )}
            {f.recommendation && (
              <p className="text-sm">
                <span className="font-medium">Recommendation: </span>
                {f.recommendation}
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function BusinessValuePanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getBusinessValue(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) return null;
  const bv = data;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard
          label="Digital business value"
          value={bv.available ? inr(bv.digitalBusinessValue, 0) : "Not quantified"}
          sub={bv.businessValueConfidence ? "Confidence: " + String(bv.businessValueConfidence).toLowerCase() : ""}
        />
        <StatCard label="USD equivalent" value={bv.usdDigitalBusinessValue ? usd(bv.usdDigitalBusinessValue) : "—"} />
      </div>
      {bv.businessValue?.reasonUnavailable && (
        <p className="text-sm text-muted-foreground">{bv.businessValue.reasonUnavailable}</p>
      )}
      {bv.businessValue?.assumptions?.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Assumptions</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              {bv.businessValue.assumptions.map((a: any, i: number) => (
                <li key={i}>{a.label}{a.detail ? " — " + a.detail : ""}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {bv.businessValue?.observedIndicators?.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Observed indicators</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              {bv.businessValue.observedIndicators.map((i: string, idx: number) => (
                <li key={idx}>{i}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {bv.businessProfile && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Business profile (inferred)</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p><span className="font-medium">Company:</span> {bv.businessProfile.companyName || "—"}</p>
            <p><span className="font-medium">Business model:</span> {bv.businessProfile.businessModel ? String(bv.businessProfile.businessModel).replace(/_/g, " ").toLowerCase() : "—"}{bv.businessProfile.businessModelConfidence ? " (" + String(bv.businessProfile.businessModelConfidence).toLowerCase() + " confidence)" : ""}</p>
            <p><span className="font-medium">Industry:</span> {bv.businessProfile.industry ? String(bv.businessProfile.industry).replace(/_/g, " ").toLowerCase() : "—"}</p>
            <p><span className="font-medium">Geography:</span> {bv.businessProfile.geography || "—"}</p>
            <p><span className="font-medium">Digital maturity:</span> {bv.businessProfile.digitalMaturity || "—"}</p>
            {bv.businessProfile.inferredDigitalContribution !== null && bv.businessProfile.inferredDigitalContribution !== undefined && (
              <p><span className="font-medium">Inferred digital contribution:</span> {Math.round(bv.businessProfile.inferredDigitalContribution * 100)}%</p>
            )}
            {bv.businessProfile.signals?.length > 0 && (
              <ul className="list-disc pl-5 space-y-1 mt-2">
                {bv.businessProfile.signals.map((s: any, i: number) => (
                  <li key={i}>{s.type} → {s.value || "—"} ({String(s.confidence || "").toLowerCase()} confidence, {s.basis})</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ExposurePanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getExposure(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) return null;
  const ex = data;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Gross exposure"
          value={ex.available ? inr(ex.grossExposure, 0) : "—"}
          sub={ex.available ? "DBV × compliance gap" : ""}
        />
        <StatCard
          label="Risk-adjusted BVaR"
          value={ex.available ? inr(ex.riskAdjustedBVaR, 0) : "—"}
          sub={ex.available ? "risk factor " + Math.round((ex.riskFactor ?? 0) * 100) + "% (" + (ex.riskLevel || "") + ")" : ""}
        />
        <StatCard
          label="USD BVaR"
          value={ex.usdRiskAdjustedBVaR ? usd(ex.usdRiskAdjustedBVaR) : "—"}
          sub={ex.exchangeRateUsed ? "at ₹" + ex.exchangeRateUsed + "/USD" : ""}
        />
      </div>
      {!ex.available && (
        <p className="text-sm text-muted-foreground">Exposure could not be quantified. {ex.exposure?.reasonUnavailable || "Business value is unavailable."}</p>
      )}
      {ex.exposure?.basis && <p className="text-sm text-muted-foreground">{ex.exposure.basis}</p>}
    </div>
  );
}

function FindingsPanel({ id }: { id: string }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getFindings(id), [id]), false);
  if (loading) return <PanelLoading />;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) return null;
  const f = data;
  return (
    <div className="space-y-4">
      {f.report?.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Management priorities</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              {f.report.map((p: string, i: number) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {!f.findings?.length ? (
        <p className="text-sm text-muted-foreground">No remediation findings. All assessed controls passed or could not be evidenced.</p>
      ) : (
        [...f.findings]
          .sort((a: any, b: any) => ({ CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }[a.priority] ?? 9) - ({ CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }[b.priority] ?? 9))
          .map((finding: any) => (
            <Card key={finding.id || finding.factorNumber}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{finding.factorNumber}. {finding.factorName}</p>
                  <Badge variant={finding.priority === "CRITICAL" || finding.priority === "HIGH" ? "destructive" : finding.priority === "MEDIUM" ? "secondary" : "outline"}>
                    {finding.priority || finding.severity || ""}
                  </Badge>
                </div>
                <p className="text-sm">{finding.businessImpact || ""}</p>
                {finding.regulatoryBasis && (
                  <p className="text-sm"><span className="font-medium">Regulatory basis:</span> {finding.regulatoryBasis}</p>
                )}
                <p className="text-sm"><span className="font-medium">Recommendation:</span> {finding.recommendation}</p>
              </CardContent>
            </Card>
          ))
      )}
    </div>
  );
}

function ReportPanel({ id, detail }: { id: string; detail: any }) {
  const { data, loading, error } = usePanelData(useCallback(() => assessmentService.getReportHtml(id), [id]), false);
  const downloadJson = async () => {
    try {
      const report = await assessmentService.getReport(id);
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = (detail.assessmentId || "assessment") + "-report.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      /* swallow */
    }
  };
  if (!detail.reportAvailable) {
    return <p className="text-sm text-muted-foreground">Report not available yet. The assessment may still be running or failed before report generation.</p>;
  }
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button size="sm" onClick={() => window.open(`/api/v1/cookie-assessment/assessments/${id}/report?format=html`, "_blank")}>
          <ExternalLink className="h-4 w-4 mr-1.5" /> Open HTML report
        </Button>
        <Button variant="outline" size="sm" onClick={downloadJson}>
          <Download className="h-4 w-4 mr-1.5" /> Download JSON
        </Button>
      </div>
      {loading ? (
        <PanelLoading />
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <iframe
          title="Assessment report"
          srcDoc={data}
          className="w-full h-[80vh] rounded-lg border bg-white"
        />
      )}
    </div>
  );
}

/* ── Main page ─────────────────────────────────────────── */

export default function CookieAssessment() {
  const { toast } = useToast();
  const [assessments, setAssessments] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [selected, setSelected] = useState<any>(null);
  const [tab, setTab] = useState("overview");
  const [refreshKey, setRefreshKey] = useState(0);

  // new assessment form state
  const [url, setUrl] = useState("");
  const [revenue, setRevenue] = useState("");
  const [source, setSource] = useState("");
  const [contribution, setContribution] = useState("");
  const [rate, setRate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadAssessments = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await assessmentService.list(100);
      setAssessments(res.items || []);
      setListError(null);
    } catch (e: any) {
      setListError(e?.response?.data?.message || e?.message || "Failed to load assessments");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  // poll while running
  const running = selected && RUNNING_STATUSES.has(selected.status);
  useEffect(() => {
    if (!running || !selected) return;
    const t = setTimeout(async () => {
      try {
        const fresh = await assessmentService.getById(selected.id);
        setSelected(fresh);
        setRefreshKey((k) => k + 1);
      } catch {
        /* keep polling */
      }
    }, POLL_MS);
    return () => clearTimeout(t);
  }, [running, selected, refreshKey]);

  const openDetail = async (id: string) => {
    try {
      const detail = await assessmentService.getById(id);
      setSelected(detail);
      setTab("overview");
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.message || e?.message || "Failed to open assessment", variant: "destructive" });
    }
  };

  const backToList = () => {
    setSelected(null);
    setTab("overview");
    loadAssessments();
  };

  const handleDelete = async (a: any) => {
    if (!window.confirm(`Delete assessment ${a.assessmentId}?`)) return;
    try {
      await assessmentService.remove(a.id);
      toast({ title: "Deleted", description: `${a.assessmentId} removed.` });
      loadAssessments();
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.message || e?.message || "Delete failed", variant: "destructive" });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const body: any = { websiteUrl: url.trim() };
      if (revenue !== "") body.annualRevenue = Number(revenue);
      if (source) body.revenueSource = source;
      if (contribution !== "") body.digitalContribution = Number(contribution);
      if (rate !== "") body.usdExchangeRate = Number(rate);
      const created = await assessmentService.create(body);
      setShowForm(false);
      setUrl(""); setRevenue(""); setSource(""); setContribution(""); setRate("");
      toast({ title: "Started", description: `${created.assessmentId} pipeline started.` });
      loadAssessments();
      openDetail(created.id);
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.message || e?.message || "Failed to start assessment", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // detail head
  const stages = selected?.stages || [];
  const stagesDone = stages.filter((s: any) => s.status === "COMPLETED").length;

  const renderTab = () => {
    if (!selected) return null;
    const { key: panelKey, ...panelProps } = { id: selected.id, key: `${selected.id}-${tab}-${refreshKey}`, detail: selected };
    switch (tab) {
      case "overview": return <OverviewPanel key={panelKey} {...panelProps} />;
      case "discovery": return <DiscoveryPanel id={selected.id} />;
      case "cookies": return <CookiesPanel id={selected.id} />;
      case "third-parties": return <ThirdPartiesPanel id={selected.id} />;
      case "compliance": return <CompliancePanel id={selected.id} />;
      case "business-value": return <BusinessValuePanel id={selected.id} />;
      case "exposure": return <ExposurePanel id={selected.id} />;
      case "findings": return <FindingsPanel id={selected.id} />;
      case "report": return <ReportPanel key={panelKey} {...panelProps} />;
      default: return null;
    }
  };

  return (
    <DashboardLayout title="Cookie Compliance & Business Value Assessment">
      <PageSection>
        {!selected ? (
          <>
            <SectionTitle
              children="Assessments"
              description="Run the 10-stage pipeline on any public website and get the 16-factor compliance score, digital business value and risk exposure."
              action={
                <Button onClick={() => setShowForm(!showForm)}>
                  <Plus className="h-4 w-4 mr-1.5" /> New assessment
                </Button>
              }
            />

            {showForm && (
              <Card>
                <CardContent className="p-5">
                  <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="col-span-1 md:col-span-2 lg:col-span-3">
                      <Label>Website URL *</Label>
                      <Input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" />
                    </div>
                    <div>
                      <Label>Annual revenue (₹)</Label>
                      <Input type="number" min={0} step="0.01" value={revenue} onChange={(e) => setRevenue(e.target.value)} placeholder="e.g. 50000000" />
                    </div>
                    <div>
                      <Label>Revenue source</Label>
                      <Select value={source || "none"} onValueChange={(v) => setSource(v === "none" ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="Not provided" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Not provided</SelectItem>
                          <SelectItem value="USER_INPUT">User input</SelectItem>
                          <SelectItem value="PUBLIC_SOURCE">Public source</SelectItem>
                          <SelectItem value="ESTIMATE">Estimate</SelectItem>
                          <SelectItem value="UNKNOWN">Unknown</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Digital contribution (0–1)</Label>
                      <Input type="number" min={0} max={1} step="0.05" value={contribution} onChange={(e) => setContribution(e.target.value)} placeholder="e.g. 0.6" />
                    </div>
                    <div>
                      <Label>USD exchange rate (₹ per USD)</Label>
                      <Input type="number" min={0} step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 83.5" />
                    </div>
                    <div className="col-span-1 md:col-span-2 lg:col-span-3 flex align-middle">
                      <div className="flex gap-2">
                        <Button type="submit" disabled={submitting}>
                          {submitting ? "Starting…" : "Start assessment"}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                      </div>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {listError && <p className="text-sm text-destructive">{listError}</p>}

            {loadingList ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : assessments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assessments yet. Start one above.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Assessment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Risk</TableHead>
                      <TableHead>Cookies</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Exposure</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assessments.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">
                          <span className="cursor-pointer" onClick={() => openDetail(a.id)}>
                            {a.assessmentId} · {a.websiteUrl}
                          </span>
                        </TableCell>
                        <TableCell><Badge variant={statusVariant(a.status)}>{statusLabel(a.status)}</Badge></TableCell>
                        <TableCell>
                          {a.complianceScore !== null && a.complianceScore !== undefined ? (
                            <Badge variant={gradeVariant(a.complianceGrade)}>{Number(a.complianceScore).toFixed(1)} {a.complianceGrade || ""}</Badge>
                          ) : "—"}
                        </TableCell>
                        <TableCell>{a.riskLevel ? <Badge variant={riskVariant(a.riskLevel)}>{a.riskLevel}</Badge> : "—"}</TableCell>
                        <TableCell>{(a.cookiesDetected ?? 0) + " / " + (a.pagesCrawled ?? 0) + " pgs"}</TableCell>
                        <TableCell>{a.businessValueAvailable ? inr(a.digitalBusinessValue, 0) : "—"}</TableCell>
                        <TableCell>{a.exposureAvailable ? inr(a.riskAdjustedBVaR, 0) : "—"}</TableCell>
                        <TableCell>{fmtDate(a.createdAt)}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => openDetail(a.id)}>Open</Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(a)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={backToList}>
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to list
            </Button>

            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{selected.assessmentId} — {selected.websiteUrl}</h2>
                  <p className="text-sm text-muted-foreground">
                    Created {fmtDate(selected.createdAt)} · By {selected.createdBy || "—"}
                    {selected.failedAt && <> · Failed {fmtDate(selected.failedAt)}</>}
                  </p>
                </div>
                <Badge variant={statusVariant(selected.status)}>{statusLabel(selected.status)}</Badge>
              </div>

              {/* stage timeline */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {stages.map((s: any) => (
                  <div
                    key={s.key}
                    className={
                      "rounded-lg border p-3 " +
                      (s.status === "COMPLETED" ? "bg-success/10 border-success/30" : s.status === "FAILED" ? "bg-destructive/10 border-destructive/30" : running ? "bg-muted" : "bg-muted/50")
                    }
                  >
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Stage {s.order}</p>
                    <p className="text-sm font-medium truncate mt-0.5">{s.name}</p>
                    <p className={"text-xs mt-0.5 " + (s.status === "COMPLETED" ? "text-success" : s.status === "FAILED" ? "text-destructive" : "text-muted-foreground")}>
                      {s.status === "COMPLETED" ? "✓ Completed" : s.status === "FAILED" ? "✗ Failed" : String(s.status).replace(/_/g, " ").toLowerCase()}
                    </p>
                    {s.error && <p className="text-xs text-destructive mt-1 break-words">{s.error}</p>}
                  </div>
                ))}
              </div>

              {running && (
                <p className="text-sm text-warning flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Pipeline running — {statusLabel(selected.status)}. Results refresh automatically.
                </p>
              )}
              {selected.limitations?.length > 0 && (
                <p className="text-sm text-muted-foreground">Limitations: {selected.limitations.join(" · ")}</p>
              )}

              {/* tabs */}
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="flex flex-wrap h-auto w-full bg-muted/50 p-1">
                  {TABS.map((t) => (
                    <TabsTrigger key={t.key} value={t.key} className="flex-1 sm:flex-none text-sm">
                      {t.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="mt-4">{renderTab()}</div>
            </div>
          </>
        )}
      </PageSection>
    </DashboardLayout>
  );
}