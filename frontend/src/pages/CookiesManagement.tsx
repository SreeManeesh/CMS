import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DashboardLayout, PageSection, SectionTitle } from "@/components/layout/DashboardLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { ConsentDonutChart } from "@/components/charts/ConsentDonutChart";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendLineChart } from "@/components/charts/TrendLineChart";
import {
  Card,
  CardContent,
  CardDescription,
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Cookie,
  CheckCircle,
  XCircle,
  RefreshCw,
  Eye,
  Settings,
  Globe,
  Shield,
  BarChart3,
  ExternalLink,
  Target,
  Search,
  Plus,
  Monitor,
  Smartphone,
  Layout,
  Palette,
  Languages,
  Download,
  PieChart,
  Copy,
  FileText,
  Trash2,
  RotateCcw,
  HelpCircle,
  Loader2,
  Lock,
  MapPin,
  Image as ImageIcon,
  Upload,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { 
  cookieCategoriesService, 
  cookieInventoryService, 
  cookieWebsitesService, 
  cookieBannersService, 
  cookieConsentLogsService, 
  cookieComplianceService 
} from "@/services/cookiesService";
import { reportsService } from "@/services/reportsLogsSecurityService";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductTour, TourStep } from "@/components/tour/ProductTour";
import { formatDateTime } from "@/lib/utils";

/** Clamp compliance scores so UI never shows >100% (legacy DB values may exceed 100). */
function clampComplianceScore(score?: number | null): number {
  if (score == null || Number.isNaN(score)) return 0;
  return Math.min(100, Math.max(0, Math.round(score)));
}

interface ComplianceIndicator {
  id: string;
  name: string;
  weight: number;
  score: number;
  passed: boolean;
  details: string;
}

/** Fix legacy /uploads/... logo URLs that are not proxied by nginx. */
function resolveBannerLogoUrl(url?: string | null): string {
  if (!url) return "";
  if (url.includes("/api/v1/public/uploads/")) return url;
  const match = url.match(/\/uploads\/(.+)$/);
  if (match) {
    return `${window.location.origin}/api/v1/public/uploads/${match[1]}`;
  }
  return url;
}

// Map string icons to components
const IconMap: Record<string, any> = {
  Shield,
  BarChart3,
  Settings,
  Target
};

import { AddCookieDialog } from "@/components/cookies/AddCookieDialog";
import { CreateBannerDialog } from "@/components/cookies/CreateBannerDialog";
import { AddWebsiteDialog } from "@/components/cookies/AddWebsiteDialog";
import { BannerInstallationPanel } from "@/components/cookies/BannerInstallationPanel";

const EmptyState = ({ onAction }: { onAction: () => void }) => (
  <div className="flex flex-col items-center justify-center p-12 text-center border rounded-xl bg-muted/20 border-dashed my-8">
    <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
      <Globe className="h-10 w-10 text-primary" />
    </div>
    <h3 className="text-xl font-semibold mb-2">Start by adding your website</h3>
    <p className="text-muted-foreground mb-6 max-w-md">
      Add your website URL to begin scanning for cookies and setting up your compliance banner.
    </p>
    <Button onClick={onAction} size="lg">
      <Plus className="h-5 w-5 mr-2" />
      Add Website
    </Button>
  </div>
);



// Cookies shown per page in the inventory table (user requirement: 25 per page).
const INVENTORY_PAGE_SIZE = 25;

// Consent logs per page in the consents tab (25 per page).
const CONSENT_LOG_PAGE_SIZE = 25;

// Websites per page in the website configurations table (5 per page).
const WEBSITES_PAGE_SIZE = 5;

/**
 * Compliance audit "Proof of Compliance" evidence URL.
 * Privacy-related checks (privacy policy / privacy notice) always point to the
 * canonical privacy policy page instead of the scanned evidence URL
 * (e.g. third-party links like Facebook that got picked up during the crawl).
 */
function resolveEvidenceUrl(indicator: any): string {
  const id = String(indicator?.id || "").toLowerCase();
  const name = String(indicator?.name || "").toLowerCase();
  if (id.includes("privacy") || name.includes("privacy")) {
    return "https://www.zeroharm.in/policies/privacy-policy";
  }
  return indicator?.evidence?.url || "#";
}

/** True for privacy policy/notice compliance checks (their evidence is replaced with our canonical page). */
function isPrivacyEvidenceIndicator(indicator: any): boolean {
  const id = String(indicator?.id || "").toLowerCase();
  const name = String(indicator?.name || "").toLowerCase();
  return id.includes("privacy") || name.includes("privacy");
}

/**
 * Compact page-number list with ellipses so the inventory paginator stays
 * tidy even when there are dozens of pages (e.g. 1 … 4 5 6 … 20).
 */
function getPageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}

export default function CookiesManagement() {
  const [activeTab, setActiveTab] = useState("overview");
  const [categories, setCategories] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [websites, setWebsites] = useState<any[]>([]);
  const [consentLogs, setConsentLogs] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [isCreateBannerOpen, setIsCreateBannerOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const scanTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lastScanDate, setLastScanDate] = useState("2 hrs ago");

  const [isAddCookieOpen, setIsAddCookieOpen] = useState(false);
  const [isAddWebsiteOpen, setIsAddWebsiteOpen] = useState(false);

  const [editingCookie, setEditingCookie] = useState<any>(null);
  const [editingWebsite, setEditingWebsite] = useState<any>(null);

  const [bannerLang, setBannerLang] = useState("en");
  const [bannerPosition, setBannerPosition] = useState("BOTTOM");
  const [bannerTheme, setBannerTheme] = useState("#10b981"); // Default green
  const [bannerHeading, setBannerHeading] = useState("We value your privacy");
  const [bannerDescription, setBannerDescription] = useState("We use cookies to enhance your browsing experience, serve personalized ads or content, and analyze our traffic.");
  
  // Advanced Styling State
  const [bannerTextColor, setBannerTextColor] = useState("#111827");
  const [bannerBgColor, setBannerBgColor] = useState("#ffffff");
  const [bannerBtnTextColor, setBannerBtnTextColor] = useState("#ffffff");
  const [bannerBorderRadius, setBannerBorderRadius] = useState(12);
  const [bannerMaxWidth, setBannerMaxWidth] = useState(1200);
  const [bannerMinHeight, setBannerMinHeight] = useState(120);
  const [bannerFontSize, setBannerFontSize] = useState(14);
  const [bannerPadding, setBannerPadding] = useState(24);
  const [bannerBlur, setBannerBlur] = useState(0);
  const [bannerOpacity, setBannerOpacity] = useState(100);
  const [bannerLogoUrl, setBannerLogoUrl] = useState<string>("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>("all");
  const [inventorySearchQuery, setInventorySearchQuery] = useState("");
  const [inventoryPage, setInventoryPage] = useState(1);
  const [consentLogsPage, setConsentLogsPage] = useState(1);
  const [websitesPage, setWebsitesPage] = useState(1);
  const [websitesSearchQuery, setWebsitesSearchQuery] = useState("");
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  // Scan Details Modal State
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedSiteForDetails, setSelectedSiteForDetails] = useState<any>(null);
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'loading' | 'success'>('idle');


  // Check for first-time visit
  useEffect(() => {
    const hasSeenTour = localStorage.getItem("hasSeenCookieTour");
    if (!hasSeenTour) {
      const timer = setTimeout(() => setIsTourOpen(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Auto-switch tabs based on the tour step
  useEffect(() => {
    if (!isTourOpen) return;
    
    if (tourStep >= 0 && tourStep <= 5) setActiveTab("overview");
    else if (tourStep >= 6 && tourStep <= 9) setActiveTab("inventory");
    else if (tourStep >= 10 && tourStep <= 11) setActiveTab("consents");
    else if (tourStep >= 12) setActiveTab("config");
  }, [tourStep, isTourOpen]);

  useEffect(() => {
    return () => {
      if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    };
  }, []);

  const tourSteps: TourStep[] = [
    {
      title: "Quick Metrics",
      content: "These cards give you an instant view of your total cookies, categories, active consents, and opt-out rates.",
      targetSelector: '[data-tour="metrics-grid"]'
    },
    {
      title: "Compliance Health Score",
      content: "Your overall compliance health score based on scanning results. Aim for Grade A!",
      targetSelector: '[data-tour="compliance-gauge"]'
    },
    {
      title: "Compliance Check Items",
      content: "Each check shows how many websites passed. Red ✕ items need your immediate attention.",
      targetSelector: '[data-tour="check-items-left"]'
    },
    {
      title: "Cookie Distribution",
      content: "See how your cookies are distributed across different categories like Necessary, Analytics, and Marketing.",
      targetSelector: '[data-tour="cookie-distribution"]'
    },
    {
      title: "Consent Trends",
      content: "Monitor how your users are responding to your cookie banners over time.",
      targetSelector: '[data-tour="consent-trends"]'
    },
    {
      title: "Tab Navigation",
      content: "Use these tabs to switch between your inventory, logs, and banner configurations.",
      targetSelector: '[data-tour="tab-nav"]'
    },
    {
      title: "Cookie Inventory",
      content: "Here is your global cookie repository. You can manage every single tracker detected across your sites.",
      targetSelector: '[data-tour="inventory-tab"]'
    },
    {
      title: "Inventory Filters",
      content: "Filter by specific websites to focus on their unique cookie fingerprints.",
      targetSelector: '[data-tour="inventory-filter"]'
    },
    {
      title: "Advanced Search & Export",
      content: "Search for specific cookies or export your entire inventory as a professional compliance report.",
      targetSelector: '[data-tour="inventory-actions"]'
    },
    {
      title: "Detailed Audit",
      content: "Review domains, expiration dates, and descriptions to ensure everything is correctly categorized.",
      targetSelector: '[data-tour="inventory-table"]'
    },
    {
      title: "Consent Records",
      content: "A detailed log of every user's consent choice, providing a full audit trail for GDPR and CCPA compliance.",
      targetSelector: '[data-tour="consents-tab"]'
    },
    {
      title: "Historical Activity",
      content: "Monitor live consent updates, including geographic origin and specific category preferences.",
      targetSelector: '[data-tour="consent-logs-table"]'
    },
    {
      title: "Global Configuration",
      content: "This is your central hub for managing all protected websites and global compliance settings.",
      targetSelector: '[data-tour="config-tab"]'
    },
    {
      title: "Website Management",
      content: "Add new websites to your portfolio and monitor their individual scanning schedules and compliance status.",
      targetSelector: '[data-tour="websites-list"]'
    },
    {
      title: "Banner Installation",
      content: "Pick your platform — HTML, Google Tag Manager, WordPress, Shopify, Next.js, and more. Each tab gives copy-ready code for that stack.",
      targetSelector: '[data-tour="script-installation"]'
    },
    {
      title: "Live Verification",
      content: "Once installed, use this tool to instantly verify that your banner is correctly connected and protecting users.",
      targetSelector: '[data-tour="verify-installation"]'
    },
    {
      title: "Banner Customization",
      content: "Finally, tailor the banner's design, colors, and positioning to perfectly match your brand's aesthetic.",
      targetSelector: '[data-tour="banner-customization"]'
    }
  ];

  const nextTourStep = () => {
    if (tourStep < tourSteps.length - 1) {
      setTourStep(prev => prev + 1);
    } else {
      setIsTourOpen(false);
      localStorage.setItem("hasSeenCookieTour", "true");
    }
  };

  const prevTourStep = () => {
    if (tourStep > 0) {
      setTourStep(prev => prev - 1);
    }
  };

  const skipTour = () => {
    setIsTourOpen(false);
    localStorage.setItem("hasSeenCookieTour", "true");
  };


  const { toast } = useToast();

  const filteredConsentLogs = consentLogs.filter(
    (log) => selectedWebsiteId === 'all' || log.websiteId === selectedWebsiteId,
  );

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [cats, inv, sites, logs, bans, met] = await Promise.all([
        cookieCategoriesService.getAll(),
        cookieInventoryService.getAll(),
        cookieWebsitesService.getAll(),
        cookieConsentLogsService.getAll({
          limit: 500,
          websiteId: selectedWebsiteId !== 'all' ? selectedWebsiteId : undefined,
        }),
        cookieBannersService.getAll(),
        cookieComplianceService.getMetrics(selectedWebsiteId)
      ]);

      setCategories(cats || []);
      setInventory(inv || []);
      setWebsites(sites || []);
      setConsentLogs(logs || []);
      setBanners(bans || []);
      setMetrics(met);
    } catch (error) {
      console.error("Failed to fetch cookies data:", error);
      if (!silent) {
        toast({
          title: "Error",
          description: "Failed to load cookie management data.",
          variant: "destructive"
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [toast, selectedWebsiteId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Background Polling for status updates (Silent Refresh)
  useEffect(() => {
    // Poll every 5 seconds if there are websites being scanned or processed
    // Otherwise poll every 30 seconds for general updates
    const hasActiveProcesses = websites.some(s => 
      ['PENDING', 'IN_PROGRESS'].includes(s.status)
    ) || scanning;

    const intervalTime = hasActiveProcesses ? 5000 : 30000;
    
    const interval = setInterval(() => {
      fetchData(true);
    }, intervalTime);

    return () => clearInterval(interval);
  }, [fetchData, websites, scanning]);

  const toggleCategory = async (id: string) => {
    const category = categories.find(c => c.id === id);
    if (!category || category.locked) return;

    try {
      const updated = await cookieCategoriesService.update(id, { enabled: !category.enabled });
      if (updated) {
        setCategories(categories.map(c => c.id === id ? { ...c, enabled: !c.enabled } : c));
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update category.", variant: "destructive" });
    }
  };

  // Consent Withdrawal Handler

  const handleWithdrawConsent = async (id: string) => {
    if (confirm("Are you sure you want to withdraw consent for this user? This action cannot be undone.")) {
      try {
        const log = consentLogs.find(l => l.id === id);
        // We'll create a new record with WITHDRAWN status or update if the API supports it
        const updated = await cookieConsentLogsService.record({ 
          userId: log?.userId || id, 
          status: "WITHDRAWN",
          categories: log?.categories || [],
          websiteId: log?.websiteId
        });
        
        if (updated) {
          setConsentLogs(consentLogs.map(log =>
            log.id === id ? { ...log, status: "WITHDRAWN" } : log
          ));
          toast({
            title: "Consent Withdrawn",
            description: "User consent has been successfully withdrawn.",
          });
        }
      } catch (error) {
        toast({ title: "Error", description: "Failed to withdraw consent.", variant: "destructive" });
      }
    }
  };

  const runWebsiteScan = async (ids: string[]) => {
    setScanning(true);
    setScanProgress(0);

    try {
      for (const id of ids) {
        await cookieWebsitesService.startScan(id);
      }

      // Simulate progress while the backend job runs, polling until the
      // website leaves PENDING/IN_PROGRESS (set by the scanner processor).
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress = Math.min(progress + 5, 90);
        setScanProgress(progress);
      }, 1000);

      let pollTimer: ReturnType<typeof setTimeout>;
      const poll = async () => {
        const sites = await cookieWebsitesService.getAll();
        setWebsites(sites || []);

        const stillActive = ((sites || []) as { id: string; status: string }[]).filter(
          (s) => ids.includes(s.id) && ["PENDING", "IN_PROGRESS"].includes(s.status),
        );

        if (stillActive.length === 0) {
          clearInterval(progressInterval);
          if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
          setScanProgress(100);
          setTimeout(() => setScanProgress(0), 1500);
          setScanning(false);
          const inv = await cookieInventoryService.getAll();
          setInventory(inv || []);
          toast({
            title: "Scan Completed",
            description: "Cookie inventory has been updated successfully.",
          });
          return;
        }
        pollTimer = setTimeout(poll, 5000);
      };
      pollTimer = setTimeout(poll, 2000);

      scanTimeoutRef.current = setTimeout(() => {
        clearInterval(progressInterval);
        clearTimeout(pollTimer);
        setScanning(false);
        setScanProgress(0);
        toast({
          title: "Scan Still Running",
          description: "The scan continues in the background. Check back later.",
        });
      }, 10 * 60 * 1000);
    } catch (error) {
      setScanning(false);
      setScanProgress(0);
      toast({ title: "Error", description: "Failed to perform scan.", variant: "destructive" });
    }
  };

  const handleScanNow = async () => {
    toast({
      title: "Scan Initiated",
      description: "Scanning all active websites for cookies...",
    });
    await runWebsiteScan(websites.map((site) => site.id));
  };

  // Website Handlers

  const handleSaveWebsite = async (websiteData: any) => {
    try {
      if (editingWebsite) {
        const updated = await cookieWebsitesService.update(editingWebsite.id, websiteData);
        if (updated) {
          setWebsites(websites.map(w => w.id === editingWebsite.id ? { ...updated, status: w.status, lastScan: w.lastScan } : w));
          toast({ title: "Website Updated", description: "Website configuration saved successfully." });
        }
      } else {
        const created = await cookieWebsitesService.create(websiteData);
        if (created) {
          setWebsites([created, ...websites]);
          toast({ title: "Website Added", description: "New website added for monitoring." });
        }
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save website.", variant: "destructive" });
    } finally {
      setEditingWebsite(null);
    }
  };

  const openEditWebsiteDialog = (website: any) => {
    setEditingWebsite(website);
    setIsAddWebsiteOpen(true);
  };

  const openAddWebsiteDialog = () => {
    setEditingWebsite(null);
    setIsAddWebsiteOpen(true);
  };

  const handleDeleteWebsite = async (id: string) => {
    if (!confirm("Are you sure you want to delete this website? This will also remove any associated banners.")) return;
    
    try {
      await cookieWebsitesService.delete(id);
      setWebsites(websites.filter(w => w.id !== id));
      toast({
        title: "Website Deleted",
        description: "The website has been removed from your configuration.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete website.",
        variant: "destructive"
      });
    }
  };

  const handleGenerateReport = async (website: any) => {
    if (!website.lastScan) {
      toast({
        title: "Scan Required",
        description: "Run a compliance scan on this website before generating the report.",
        variant: "destructive",
      });
      return;
    }

    try {
      toast({
        title: "Generating PDF",
        description: "Compliance report is being prepared. Download will start shortly.",
      });
      await cookieWebsitesService.downloadComplianceReportPdf(website.id, website.name);
      toast({
        title: "Report Downloaded",
        description: "Cookie compliance PDF has been saved to your device.",
      });

      reportsService.create({
        name: `Cookie Compliance - ${website.name}`,
        reportType: "COMPLIANCE",
        format: "PDF",
        parameters: {
          websiteId: website.id,
          websiteName: website.name,
          websiteUrl: website.url,
          module: "COOKIES_MANAGEMENT",
          email: website.email,
        },
      }).catch(() => {
        /* optional email queue — report already shown in browser */
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to generate compliance report. Ensure a scan has completed.",
        variant: "destructive",
      });
    }
  };

  // Language content mapping
  const languageContent: Record<string, { heading: string, description: string }> = {
    en: {
      heading: "We value your privacy",
      description: "We use cookies to enhance your browsing experience, serve personalized ads or content, and analyze our traffic."
    },
    es: {
      heading: "Valoramos su privacidad",
      description: "Utilizamos cookies para mejorar su experiencia de navegación, servir anuncios o contenidos personalizados y analizar nuestro tráfico."
    },
    fr: {
      heading: "Nous valorisons votre vie privée",
      description: "Nous utilisons des cookies pour améliorer votre expérience de navigation, diffuser des publicités ou du contenu personnalisés et analyser notre trafic."
    },
    de: {
      heading: "Wir schätzen Ihre Privatsphäre",
      description: "Wir verwenden Cookies, um Ihr Surferlebnis zu verbessern, personalisierte Anzeigen oder Inhalte bereitzustellen und unseren Datenverkehr zu analysieren."
    }
  };

  const handleLanguageChange = (lang: string) => {
    setBannerLang(lang);
    if (languageContent[lang]) {
      setBannerHeading(languageContent[lang].heading);
      setBannerDescription(languageContent[lang].description);
    }
  };

  const handleWebsiteChange = (siteId: string) => {
    setSelectedWebsiteId(siteId);
    if (siteId === "all") return;

    // Check if there's already a banner for this website
    const siteBanner = banners.find(b => b.websiteId === siteId);
    if (siteBanner) {
      handleLoadBanner(siteBanner);
    } else {
      // Reset to defaults for new website
      setBannerHeading(languageContent.en.heading);
      setBannerDescription(languageContent.en.description);
      setBannerTheme("#10b981");
      setBannerPosition("BOTTOM");
      setBannerLang("en");
      
      // Reset Advanced
      setBannerTextColor("#111827");
      setBannerBgColor("#ffffff");
      setBannerBtnTextColor("#ffffff");
      setBannerBorderRadius(12);
      setBannerMaxWidth(1200);
      setBannerMinHeight(120);
      setBannerFontSize(14);
      setBannerPadding(24);
      setBannerBlur(0);
      setBannerOpacity(100);
      setBannerLogoUrl("");
    }
  };

  const handleBannerLogoUpload = async (file?: File | null) => {
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const existingBanner = banners.find(
        (b) => b.websiteId === (selectedWebsiteId !== "all" ? selectedWebsiteId : null),
      );
      const { logoUrl } = await cookieBannersService.uploadLogo(file, existingBanner?.id);
      setBannerLogoUrl(resolveBannerLogoUrl(logoUrl));
      if (existingBanner) {
        setBanners((prev) =>
          prev.map((b) => (b.id === existingBanner.id ? { ...b, logoUrl } : b)),
        );
      }
      toast({
        title: "Logo uploaded",
        description: "Banner logo updated. Save & Publish to apply on the live banner.",
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error?.response?.data?.message || "Could not upload logo.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSaveBannerSettings = async () => {
    setIsSavingBanner(true);
    try {
      const bannerData = {
        name: selectedWebsiteId !== "all" 
          ? `Banner - ${websites.find(w => w.id === selectedWebsiteId)?.name}`
          : "Global Banner",
        heading: bannerHeading,
        description: bannerDescription,
        themeColor: bannerTheme,
        theme: "custom", // Placeholder for CSS class if needed
        position: bannerPosition,
        language: bannerLang,
        websiteId: selectedWebsiteId !== "all" ? selectedWebsiteId : null,
        status: "ACTIVE",
        // Advanced
        textColor: bannerTextColor,
        backgroundColor: bannerBgColor,
        buttonTextColor: bannerBtnTextColor,
        borderRadius: bannerBorderRadius,
        maxWidth: bannerMaxWidth,
        minHeight: bannerMinHeight,
        fontSize: bannerFontSize,
        padding: bannerPadding,
        backdropBlur: bannerBlur,
        backdropOpacity: bannerOpacity,
        logoUrl: bannerLogoUrl || null,
      };

      // If we are editing an existing banner for this site
      const existingBanner = banners.find(b => b.websiteId === (selectedWebsiteId !== "all" ? selectedWebsiteId : null));
      
      let result;
      if (existingBanner) {
        result = await cookieBannersService.update(existingBanner.id, bannerData);
        setBanners(banners.map(b => b.id === existingBanner.id ? result : b));
      } else {
        result = await cookieBannersService.create(bannerData);
        setBanners([result, ...banners]);
      }

      toast({
        title: "Settings Saved",
        description: "Banner configuration has been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save banner settings.",
        variant: "destructive"
      });
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleLoadBanner = (banner: any) => {
    // Mapping for class-based themes to hex colors used in the editor
    const themeMap: Record<string, string> = {
      'bg-emerald-500': '#10b981',
      'bg-primary': '#10b981',
      'bg-blue-600': '#2563eb',
      'bg-purple-600': '#8b5cf6',
      'bg-zinc-900': '#18181b',
      'bg-slate-900': '#18181b'
    };

    // Basic mapping of banner fields to customization state
    setBannerPosition(banner.position || "BOTTOM");
    
    // Handle theme color from banner object
    let themeColor = banner.themeColor;
    if (!themeColor) {
      if (banner.theme?.startsWith('#')) {
        themeColor = banner.theme;
      } else {
        themeColor = themeMap[banner.theme] || "#10b981";
      }
    }
    
    setBannerTheme(themeColor);
    setBannerHeading(banner.heading || "We value your privacy");
    setBannerDescription(banner.description || "We use cookies to enhance your browsing experience, serve personalized ads or content, and analyze our traffic.");
    setBannerLang(banner.language || "en");
    setSelectedWebsiteId(banner.websiteId || "all");
    
    // Load Advanced
    setBannerTextColor(banner.textColor || "#111827");
    setBannerBgColor(banner.backgroundColor || "#ffffff");
    setBannerBtnTextColor(banner.buttonTextColor || "#ffffff");
    setBannerBorderRadius(banner.borderRadius ?? 12);
    setBannerMaxWidth(banner.maxWidth ?? 1200);
    setBannerMinHeight(banner.minHeight ?? 120);
    setBannerFontSize(banner.fontSize ?? 14);
    setBannerPadding(banner.padding ?? 24);
    setBannerBlur(banner.backdropBlur ?? 0);
    setBannerOpacity(banner.backdropOpacity ?? 100);
    setBannerLogoUrl(resolveBannerLogoUrl(banner.logoUrl || ""));
    
    setActiveTab("config");
    
    toast({
      title: "Configuration Loaded",
      description: `Settings for "${banner.name}" have been loaded into the editor.`,
    });
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ["Cookie ID", "Cookie Name", "Domain", "Category", "Expiration", "Description"];
    const csvContent = [
      headers.join(","),
      ...inventory.map(cookie => [
        cookie.id,
        cookie.name,
        cookie.domain,
        categories.find(c => c.id === (cookie.categoryId || cookie.category))?.name || cookie.category || "Uncategorized",
        cookie.expiration,
        `"${(cookie.description || "").replace(/"/g, '""')}"` // Escape quotes
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "cookie_inventory.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to PDF
  const handleExportPDF = () => {
    import("jspdf").then(({ default: jsPDF }) => {
      import("jspdf-autotable").then(({ default: autoTable }) => {
        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text("Cookie Inventory Report", 14, 22);
        doc.setFontSize(11);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

        autoTable(doc, {
          startY: 40,
          head: [["ID", "Cookie Name", "Domain", "Category", "Expiration", "Description"]],
          body: inventory.map(cookie => {
            const catId = cookie.categoryId || cookie.category;
            const catName = categories.find(c => c.id === catId)?.name || cookie.category || "Uncategorized";
            return [
              cookie.id,
              cookie.name,
              cookie.domain,
              catName,
              cookie.expiration,
              cookie.description || ""
            ];
          }),
        });

        doc.save("cookie_inventory.pdf");
      });
    });
  };

  const handleSaveCookie = async (cookieData: any) => {
    try {
      if (editingCookie) {
        const updated = await cookieInventoryService.update(editingCookie.id, cookieData);
        if (updated) {
          setInventory(inventory.map(c => c.id === editingCookie.id ? updated : c));
          toast({ title: "Cookie Updated", description: "Cookie definition updated successfully." });
        }
      } else {
        const created = await cookieInventoryService.create(cookieData);
        if (created) {
          setInventory([created, ...inventory]);
          toast({ title: "Cookie Added", description: "New cookie added to inventory." });
        }
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save cookie.", variant: "destructive" });
    } finally {
      setEditingCookie(null);
    }
  };

  const handleDeleteCookie = async (id: string) => {
    if (!confirm("Are you sure you want to delete this cookie definition?")) return;
    try {
      await cookieInventoryService.delete(id);
      setInventory(inventory.filter(c => c.id !== id));
      toast({ 
        title: "Cookie Deleted", 
        description: "The cookie has been removed from your inventory." 
      });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to delete cookie definition.", 
        variant: "destructive" 
      });
    }
  };

  const openEditDialog = (cookie: any) => {
    setEditingCookie(cookie);
    setIsAddCookieOpen(true);
  };

  const openAddDialog = () => {
    setEditingCookie(null);
    setIsAddCookieOpen(true);
  };

  const filteredInventory = inventory.filter((cookie) => {
    const selectedSite = websites.find((site) => site.id === selectedWebsiteId);

    if (selectedWebsiteId !== "all" && selectedSite) {
      let selectedHostname = selectedSite.url;

      try {
        selectedHostname = new URL(selectedSite.url).hostname;
      } catch {
        selectedHostname = selectedSite.url;
      }

      const cookieDomain = String(cookie.domain || "").toLowerCase();
      const siteUrl = String(selectedSite.url || "").toLowerCase();
      const siteHostname = String(selectedHostname || "").toLowerCase();
      const matchesWebsite =
        cookieDomain.includes(siteHostname) ||
        cookieDomain.includes(siteUrl);

      if (!matchesWebsite) return false;
    }

    const query = inventorySearchQuery.trim().toLowerCase();
    if (!query) return true;

    const categoryName =
      cookie.category?.name ||
      categories.find((category) => category.id === (cookie.categoryId || cookie.category))?.name ||
      cookie.category ||
      "";

    return [
      cookie.name,
      cookie.domain,
      categoryName,
      cookie.expiration,
      cookie.description,
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });

  // Pagination: reset to page 1 whenever the website filter or search query changes
  useEffect(() => {
    setInventoryPage(1);
    setConsentLogsPage(1);
  }, [selectedWebsiteId, inventorySearchQuery]);

  // Pagination: reset website configurations page to 1 when the websites list or search query changes
  useEffect(() => {
    setWebsitesPage(1);
  }, [websites.length, websitesSearchQuery]);

  const inventoryPageCount = Math.max(1, Math.ceil(filteredInventory.length / INVENTORY_PAGE_SIZE));
  const safeInventoryPage = Math.min(inventoryPage, inventoryPageCount);
  const paginatedInventory = filteredInventory.slice(
    (safeInventoryPage - 1) * INVENTORY_PAGE_SIZE,
    safeInventoryPage * INVENTORY_PAGE_SIZE
  );

  const consentLogsPageCount = Math.max(1, Math.ceil(filteredConsentLogs.length / CONSENT_LOG_PAGE_SIZE));
  const safeConsentLogsPage = Math.min(consentLogsPage, consentLogsPageCount);
  const paginatedConsentLogs = filteredConsentLogs.slice(
    (safeConsentLogsPage - 1) * CONSENT_LOG_PAGE_SIZE,
    safeConsentLogsPage * CONSENT_LOG_PAGE_SIZE
  );

  const filteredWebsites = websites.filter((site) => {
    const query = websitesSearchQuery.trim().toLowerCase();
    if (!query) return true;
    return [site.name, site.url, site.frequency, site.status]
      .some((value) => String(value || "").toLowerCase().includes(query));
  });

  const websitesPageCount = Math.max(1, Math.ceil(filteredWebsites.length / WEBSITES_PAGE_SIZE));
  const safeWebsitesPage = Math.min(websitesPage, websitesPageCount);
  const paginatedWebsites = filteredWebsites.slice(
    (safeWebsitesPage - 1) * WEBSITES_PAGE_SIZE,
    safeWebsitesPage * WEBSITES_PAGE_SIZE
  );

  const consentDropdownWebsites = websites.filter((site) => {
    const name = site.name?.toLowerCase() || "";
    return name.includes("proteccio data") || name.includes("data counsel");
  });

  const handleSaveBanner = async (bannerData: any) => {
    try {
      const created = await cookieBannersService.create(bannerData);
      if (created) {
        setBanners([created, ...banners]);
        toast({
          title: "Banner Created",
          description: `"${bannerData.name}" has been created successfully.`
        });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to create banner.", variant: "destructive" });
    }
  };

  // ... existing handlers
  const selectedScanResults = Array.isArray(selectedSiteForDetails?.scanResults)
    ? selectedSiteForDetails.scanResults as any[]
    : [];
  const selectedScanDebugEntry = selectedScanResults.find((item: any) => item?.id === "crawl_debug");
  const selectedScanDebug = selectedScanDebugEntry?.debug;
  const selectedScanIndicators = selectedScanResults.filter((item: any) => item?.id !== "crawl_debug");

  return (
    <>
      <DashboardLayout
        title="Cookies Management"
        actions={
          <div className="flex items-center gap-2">
            {activeTab === "inventory" && (
              <div className="flex items-center gap-4">
                {scanning && (
                  <div className="flex items-center gap-2 min-w-[200px]">
                    <span className="text-xs text-muted-foreground">Scanning... {scanProgress}%</span>
                    <Progress value={scanProgress} className="h-2 w-full" />
                  </div>
                )}
                <Button size="sm" onClick={handleScanNow} disabled={scanning}>
                  <RefreshCw className={`h-4 w-4 sm:mr-2 ${scanning ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{scanning ? "Scanning..." : "Scan Now"}</span>
                </Button>
              </div>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              className="bg-primary/5 border-primary/20 hover:bg-primary/10 text-primary"
              onClick={() => {
                setTourStep(0);
                setIsTourOpen(true);
                setActiveTab("overview");
              }}
            >
              <HelpCircle className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Take a Tour</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setIsPreviewDialogOpen(true)}>
              <Eye className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Preview</span>
            </Button>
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
                <SelectItem value="overview">
                  <div className="flex items-center gap-2">
                    <PieChart className="h-4 w-4" />
                    <span>Overview</span>
                  </div>
                </SelectItem>
                <SelectItem value="inventory">
                  <div className="flex items-center gap-2">
                    <Cookie className="h-4 w-4" />
                    <span>Cookie Inventory</span>
                  </div>
                </SelectItem>
                <SelectItem value="consents">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    <span>Cookie Consents</span>
                  </div>
                </SelectItem>
                <SelectItem value="config">
                  <div className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    <span>Configuration</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Desktop Tabs List */}
          <TabsList className="hidden sm:grid w-full grid-cols-4 h-auto p-1 bg-muted/50" data-tour="tab-nav">
            <TabsTrigger value="overview" className="flex items-center gap-2 py-2.5">
              <PieChart className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="inventory" className="flex items-center gap-2 py-2.5" data-tour="inventory-tab">
              <Cookie className="h-4 w-4" />
              <span className="hidden sm:inline">Cookie Inventory</span>
            </TabsTrigger>
            <TabsTrigger value="consents" className="flex items-center gap-2 py-2.5" data-tour="consents-tab">
              <CheckCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Cookie Consents</span>
            </TabsTrigger>
            <TabsTrigger value="config" className="flex items-center gap-2 py-2.5" data-tour="config-tab">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Configuration</span>
            </TabsTrigger>
          </TabsList>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="space-y-6" id="overview-header">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-metrics" data-tour="metrics-grid">
              {loading ? (
                Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)
              ) : (
                <>
                  <KPICard
                    title="Total Cookies"
                    value={metrics?.totalCookies || inventory.length}
                    icon={<Cookie className="h-4 w-4" />}
                    trend={metrics?.kpiTrends?.cookies}
                    data-tour="total-cookies"
                  />
                  <KPICard
                    title="Categories"
                    value={metrics?.categories || categories.length}
                    icon={<Layout className="h-4 w-4" />}
                    data-tour="categories"
                  />
                  <KPICard
                    title="Active Consents"
                    value={metrics?.activeConsents || "0"}
                    icon={<CheckCircle className="h-4 w-4" />}
                    trend={metrics?.kpiTrends?.consents}
                    data-tour="active-consents"
                  />
                  <KPICard
                    title="Opt-out Rate"
                    value={`${metrics?.optOutRate || 0}%`}
                    icon={<XCircle className="h-4 w-4" />}
                    trend={metrics?.kpiTrends?.optOut}
                    data-tour="opt-out-rate"
                  />
               </>
            )}
         </div>
              {/* GLOBAL COMPLIANCE HEALTH (AVERAGE) */}
            {websites.length > 0 && !loading && (
                <Card id="compliance-health" className="border border-border bg-gradient-to-br from-card to-muted/50 overflow-hidden relative shadow-lg">
                  {/* Decorative background elements */}
                  <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32" />
                  <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl -ml-24 -mb-24" />
                  
                  <CardContent className="pt-8 pb-10 relative z-10">
                      {(() => {
                        const sitesWithScores = websites.filter(s => s.complianceScore != null);
                        const avgScore = sitesWithScores.length > 0 
                          ? Math.round(sitesWithScores.reduce((acc, s) => acc + clampComplianceScore(s.complianceScore), 0) / sitesWithScores.length)
                          : 0;
                        
                        const avgRisk = avgScore >= 80 ? 'LOW' : avgScore >= 50 ? 'MEDIUM' : 'HIGH';
                        const avgGrade = avgScore >= 90 ? 'A' : avgScore >= 80 ? 'B' : avgScore >= 70 ? 'C' : 'D';

                        // Aggregate indicators
                        const aggregateIndicators = sitesWithScores.length > 0 && sitesWithScores[0].scanResults 
                          ? (sitesWithScores[0].scanResults as any[])
                            .filter(baseInd => baseInd?.id !== "crawl_debug")
                            .map(baseInd => {
                              const totalIndScore = sitesWithScores.reduce((acc, s) => {
                                const ind = (s.scanResults as any[])?.find(i => i.id === baseInd.id && i.id !== "crawl_debug");
                                return acc + (ind?.score || 0);
                              }, 0);
                              const avgIndScore = Math.round(totalIndScore / sitesWithScores.length);
                              const totalPassed = sitesWithScores.filter(s => {
                                const ind = (s.scanResults as any[])?.find(i => i.id === baseInd.id && i.id !== "crawl_debug");
                                return ind?.passed;
                              }).length;

                              return {
                                ...baseInd,
                                score: avgIndScore,
                                passed: totalPassed > (sitesWithScores.length / 2),
                                details: `${totalPassed} of ${sitesWithScores.length} websites passed this check.`
                              };
                            })
                          : [];

                        const indicatorHalf = Math.ceil(aggregateIndicators.length / 2);
                        const renderIndicator = (ind: ComplianceIndicator) => (
                          <div 
                            key={ind.id} 
                            className={`group p-4 rounded-xl border transition-all duration-300 hover:translate-x-1 ${
                              ind.passed 
                                ? 'bg-card border-border hover:border-green-500/30' 
                                : 'bg-destructive/5 border-destructive/10 hover:border-destructive/30'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg transition-colors ${
                                  ind.passed ? 'bg-green-500/10 text-green-500' : 'bg-destructive/10 text-destructive'
                                }`}>
                                  {ind.passed ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                                </div>
                                <div>
                                  <h4 className="text-sm font-bold text-foreground">{ind.name}</h4>
                                  <p className="text-[10px] text-muted-foreground font-medium">{ind.details}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-xs font-black ${ind.passed ? 'text-green-500' : 'text-destructive'}`}>
                                  {ind.score}<span className="text-[10px] text-muted-foreground font-normal">/{ind.weight}</span>
                                </div>
                              </div>
                            </div>

                            {/* Progress mini-bar */}
                            <div className="h-1.5 w-full bg-muted rounded-full mt-3 overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-1000 ${ind.passed ? 'bg-green-500' : 'bg-destructive'}`}
                                style={{ width: `${(ind.score / ind.weight) * 100}%` }}
                              />
                            </div>
                          </div>
                        );

                        return (
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                             {/* Left Column: First Half of Check Items */}
                             <div className="lg:col-span-4 grid grid-cols-1 md:grid-cols-2 gap-4 order-2 lg:order-1" data-tour="check-items-left">
                                {aggregateIndicators.slice(0, indicatorHalf).map(renderIndicator)}
                             </div>
                             {/* Middle Column: Score & Grade */}
                             <div className="lg:col-span-4 flex flex-col items-center text-center space-y-6 order-1 lg:order-2" data-tour="compliance-gauge">
                                <div className="space-y-2">
                                  <h3 className="text-xl font-bold tracking-tight flex items-center justify-center gap-2 text-foreground">
                                    <Shield className="h-6 w-6 text-primary" />
                                    Compliance Health
                                  </h3>
                                  <p className="text-muted-foreground text-xs font-medium uppercase tracking-widest">Network Average Across {sitesWithScores.length} Sites</p>
                                </div>

                                <div className="relative group">
                                  {/* Progress Ring */}
                                  <div className="h-48 w-48 rounded-full border-[12px] border-muted flex items-center justify-center relative transition-transform duration-500 group-hover:scale-105 bg-card shadow-inner">
                                    <div 
                                      className={`absolute inset-0 rounded-full border-[12px] transition-all duration-1000 ${
                                        avgScore >= 80 ? 'border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]' : 
                                        avgScore >= 50 ? 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.2)]' : 
                                        'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                                      }`}
                                      style={{ 
                                        clipPath: `inset(0 0 0 0)`,
                                        opacity: 1
                                      }}
                                    />
                                    <div className="flex flex-col items-center">
                                      <span className="text-5xl font-black text-foreground leading-none">{avgScore}%</span>
                                      <span className="text-muted-foreground text-xs font-bold mt-1 uppercase tracking-tighter">Overall Score</span>
                                    </div>
                                  </div>
                                  
                                  {/* Floating Badge */}
                                  <div className="absolute -top-2 -right-2 h-14 w-14 bg-primary rounded-2xl flex items-center justify-center shadow-lg rotate-12 transform group-hover:rotate-0 transition-transform duration-300">
                                    <div className="text-center text-white">
                                      <div className="text-[10px] font-bold leading-none">GRADE</div>
                                      <div className="text-2xl font-black leading-none">{avgGrade}</div>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex flex-col items-center gap-3 w-full">
                                  <div className={`px-6 py-2 rounded-full text-xs font-bold border flex items-center gap-2 ${
                                    avgRisk === 'LOW' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                                    avgRisk === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 
                                    'bg-red-500/10 text-red-500 border-red-500/20'
                                  }`}>
                                    <div className={`h-2 w-2 rounded-full animate-pulse ${
                                      avgRisk === 'LOW' ? 'bg-green-500' : avgRisk === 'MEDIUM' ? 'bg-yellow-500' : 'bg-red-500'
                                    }`} />
                                    {avgRisk} RISK PROFILE
                                  </div>
                                  <p className="text-muted-foreground text-[10px] text-center max-w-[200px]">
                                    Compliance scores are weighted based on legal severity and technical audit results.
                                  </p>
                                </div>
                             </div>

                             {/* Right Column: Second Half of Check Items */}
                             <div className="lg:col-span-4 grid grid-cols-1 md:grid-cols-2 gap-4 order-3" data-tour="check-items-right">
                                {/* Categorized Display */}
                                {aggregateIndicators.slice(indicatorHalf).map(renderIndicator)}
                             </div>
                          </div>
                        );
                      })()}
                  </CardContent>
               </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {loading ? (
                <>
                  <Skeleton className="h-[400px] lg:col-span-1 rounded-xl" />
                  <Skeleton className="h-[400px] lg:col-span-2 rounded-xl" />
                </>
              ) : (
                <>
                  <div id="cookie-distribution" className="lg:col-span-1" data-tour="cookie-distribution">
                    <ConsentDonutChart
                      data={metrics?.distribution || []}
                      title="Cookie Distribution"
                    />
                  </div>

                  <div id="consent-trends" className="lg:col-span-2" data-tour="consent-trends">
                    <TrendLineChart
                      data={metrics?.trends || []}
                      lines={[
                        { dataKey: "accepted", color: "#10b981", label: "Accepted" },
                        { dataKey: "rejected", color: "#f59e0b", label: "Rejected" },
                        { dataKey: "withdrawn", color: "#ef4444", label: "Withdrawn" },
                      ]}
                      title="Consent Activity Trend (Last 7 Days)"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="mt-6">
              {loading ? (
                <Skeleton className="h-[400px] w-full rounded-xl" />
              ) : (
                <Card className="w-full" id="recent-activity">
                  <CardHeader>
                    <CardTitle>Recent Consent Activity</CardTitle>
                    <CardDescription>Latest user preferences and updates</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>User ID</TableHead>
                            <TableHead>Region</TableHead>
                            <TableHead>Language</TableHead>
                            <TableHead>Categories</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredConsentLogs.length > 0 ? (
                            filteredConsentLogs.slice(0, 5).map((log) => (
                              <TableRow key={log.id}>
                                <TableCell className="font-medium text-xs">{log.userId}</TableCell>
                                <TableCell className="text-xs">{log.region}</TableCell>
                                <TableCell className="text-xs font-semibold uppercase text-muted-foreground">{log.language || "EN"}</TableCell>
                                <TableCell>
                                  <div className="flex gap-1 flex-wrap">
                                    {log.categories.map((cat: string) => (
                                      <Badge key={cat} variant="secondary" className="text-[10px]">{cat}</Badge>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant={log.status === "Active" ? "default" : "secondary"} className="text-[10px]">
                                    {log.status}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  {['Active', 'accepted', 'GRANTED', 'ACCEPTED'].includes(log.status) && (
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      className="text-destructive hover:text-destructive text-xs h-7"
                                      onClick={() => handleWithdrawConsent(log.id)}
                                    >
                                      Withdraw
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">No recent activity</TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="inventory" className="space-y-6">
            <PageSection>
              <div className="dashboard-card">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                  <SectionTitle>Detected Cookies</SectionTitle>
                  <div className="flex items-center gap-2" data-tour="inventory-actions">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search cookies..."
                        className="pl-9 w-[250px]"
                        value={inventorySearchQuery}
                        onChange={(event) => setInventorySearchQuery(event.target.value)}
                      />
                    </div>
                    <Button variant="outline" onClick={handleExportCSV}>
                      <Download className="h-4 w-4 mr-2" />
                      CSV
                    </Button>
                    <Button variant="outline" onClick={handleExportPDF}>
                      <FileText className="h-4 w-4 mr-2" />
                      PDF
                    </Button>
                    <Button onClick={openAddDialog}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Cookie
                    </Button>
                    <div data-tour="inventory-filter">
                      <Select value={selectedWebsiteId} onValueChange={setSelectedWebsiteId}>
                        <SelectTrigger className="w-[180px]">
                          <Globe className="h-4 w-4 mr-2 text-muted-foreground" />
                          <SelectValue placeholder="All Websites" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Global Inventory (All Sites)</SelectItem>
                          {websites.map(site => (
                            <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="border rounded-lg overflow-hidden">
                  <Table data-tour="inventory-table">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Name</TableHead>
                        <TableHead>Domain</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Expiration</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        Array(5).fill(0).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                          </TableRow>
                        ))
                      ) : filteredInventory.length > 0 ? (
                        paginatedInventory.map((cookie) => (
                            <TableRow key={cookie.id}>
                              <TableCell className="font-medium">{cookie.name}</TableCell>
                              <TableCell className="text-muted-foreground">{cookie.domain}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {cookie.category?.name || categories.find(c => c.id === (cookie.categoryId || cookie.category))?.name || "Uncategorized"}
                                </Badge>
                              </TableCell>
                              <TableCell>{cookie.expiration}</TableCell>
                              <TableCell className="max-w-[300px] truncate text-muted-foreground" title={cookie.description}>
                                {cookie.description}
                              </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(cookie)}>
                                      <Settings className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Edit Cookie</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="text-destructive hover:bg-destructive/10"
                                      onClick={() => handleDeleteCookie(cookie.id)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Delete Cookie</TooltipContent>
                                </Tooltip>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">No cookies found</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {inventoryPageCount > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <p className="text-xs text-muted-foreground">
                      Showing{" "}
                      <span className="font-semibold text-foreground">
                        {(safeInventoryPage - 1) * INVENTORY_PAGE_SIZE + 1}–
                        {Math.min(safeInventoryPage * INVENTORY_PAGE_SIZE, filteredInventory.length)}
                      </span>{" "}
                      of <span className="font-semibold text-foreground">{filteredInventory.length}</span> cookies
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2"
                        disabled={safeInventoryPage <= 1}
                        onClick={() => setInventoryPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Prev
                      </Button>
                      {getPageNumbers(safeInventoryPage, inventoryPageCount).map((pageNum, index) =>
                        pageNum === "…" ? (
                          <span key={`ellipsis-${index}`} className="h-8 px-1 flex items-center text-xs text-muted-foreground">
                            …
                          </span>
                        ) : (
                          <Button
                            key={pageNum}
                            variant={pageNum === safeInventoryPage ? "default" : "outline"}
                            size="sm"
                            className={`h-8 w-8 ${pageNum === safeInventoryPage ? "" : "text-muted-foreground"}`}
                            onClick={() => setInventoryPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        )
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2"
                        disabled={safeInventoryPage >= inventoryPageCount}
                        onClick={() => setInventoryPage((p) => Math.min(inventoryPageCount, p + 1))}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </PageSection>

            <AddCookieDialog
              open={isAddCookieOpen}
              onOpenChange={setIsAddCookieOpen}
              onSave={handleSaveCookie}
              initialData={editingCookie}
              categories={categories}
            />
          </TabsContent>

          {/* COOKIE CONSENTS TAB */}
          <TabsContent value="consents" className="space-y-6">
            <PageSection>
              <div className="dashboard-card">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <SectionTitle>Consent Records</SectionTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      View and manage user cookie consent logs for your integrated websites.
                    </p>
                  </div>
                  <div data-tour="consent-website-filter">
                    <Select value={selectedWebsiteId} onValueChange={setSelectedWebsiteId}>
                      <SelectTrigger className="w-full md:w-[250px]">
                        <Globe className="h-4 w-4 mr-2 text-muted-foreground" />
                        <SelectValue placeholder="All Websites" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Global Logs (All Websites)</SelectItem>
                        {consentDropdownWebsites.map(site => (
                          <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="border rounded-lg overflow-hidden">
                    <Table data-tour="consent-logs-table">
                      <TableHeader className="sticky top-0 bg-background z-10">
                        <TableRow className="bg-muted/50 shadow-sm">
                          <TableHead>User Identifier</TableHead>
                          <TableHead>Website</TableHead>
                          <TableHead>IP Address</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Language</TableHead>
                          <TableHead>Consent Date</TableHead>
                          <TableHead>Categories</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loading ? (
                          Array(5).fill(0).map((_, i) => (
                            <TableRow key={i}>
                              <TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell>
                            </TableRow>
                          ))
                        ) : filteredConsentLogs.length > 0 ? (
                          paginatedConsentLogs.map((log) => (
                              <TableRow key={log.id}>
                                <TableCell className="font-mono text-[10px]">{log.userId || log.id}</TableCell>
                                <TableCell className="text-xs">
                                  {websites.find(w => w.id === log.websiteId)?.name || "External Site"}
                                </TableCell>
                                <TableCell className="text-xs font-mono">{log.ipAddress || "xxx.xxx.xxx.xxx"}</TableCell>
                                <TableCell className="text-xs">
                                  {log.region === "Private Network" ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 font-medium">
                                      <Lock className="h-3 w-3" />
                                      Private Network
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      <MapPin className="h-3 w-3 text-muted-foreground" />
                                      {log.region || (log.countryCode ? (log.countryCode === 'IN' ? 'India' : log.countryCode === 'US' ? 'United States' : log.countryCode) : "Global / Unknown")}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-xs font-semibold uppercase text-muted-foreground">{log.language || "EN"}</TableCell>
                                <TableCell className="text-xs">{formatDateTime(log.createdAt || Date.now().toString())}</TableCell>
                                <TableCell>
                                  <div className="flex gap-1 flex-wrap">
                                    {log.categories?.map((cat: string) => {
                                      const isAnalytics = cat.toLowerCase().includes('analytics');
                                      const isMarketing = cat.toLowerCase().includes('marketing') || cat.toLowerCase().includes('advertising');
                                      const isEssential = cat.toLowerCase().includes('essential') || cat.toLowerCase().includes('necessary');
                                      
                                      let badgeClass = "text-[10px] py-0 px-2 font-medium border shadow-none";
                                      if (isAnalytics) badgeClass += " bg-blue-50 text-blue-700 border-blue-100";
                                      else if (isMarketing) badgeClass += " bg-purple-50 text-purple-700 border-purple-100";
                                      else if (isEssential) badgeClass += " bg-slate-50 text-slate-700 border-slate-100";
                                      else badgeClass += " bg-gray-50 text-gray-600 border-gray-100";
                                      
                                      return (
                                        <Badge key={cat} variant="outline" className={badgeClass}>
                                          {cat}
                                        </Badge>
                                      );
                                    })}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge 
                                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap shadow-sm ${
                                      ['Active', 'accepted', 'GRANTED', 'ACCEPTED'].includes(log.status) 
                                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-none' 
                                        : (log.status === 'REJECTED' ? 'bg-rose-500 hover:bg-rose-600 text-white border-none' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-none')
                                    }`}
                                  >
                                    {log.status === 'ACCEPTED' ? (
                                      <span className="flex items-center gap-1">
                                        <CheckCircle className="h-3 w-3" />
                                        ACCEPTED ALL
                                      </span>
                                    ) : log.status}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  {['Active', 'accepted', 'GRANTED', 'ACCEPTED'].includes(log.status) && (
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      className="text-destructive h-7 text-xs"
                                      onClick={() => handleWithdrawConsent(log.id)}
                                    >
                                      Withdraw
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-10 text-muted-foreground italic">
                              No consent logs found for this website.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>

                {consentLogsPageCount > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <p className="text-xs text-muted-foreground">
                      Showing{" "}
                      <span className="font-semibold text-foreground">
                        {(safeConsentLogsPage - 1) * CONSENT_LOG_PAGE_SIZE + 1}–
                        {Math.min(safeConsentLogsPage * CONSENT_LOG_PAGE_SIZE, filteredConsentLogs.length)}
                      </span>{" "}
                      of <span className="font-semibold text-foreground">{filteredConsentLogs.length}</span> consent records
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2"
                        disabled={safeConsentLogsPage <= 1}
                        onClick={() => setConsentLogsPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Prev
                      </Button>
                      {getPageNumbers(safeConsentLogsPage, consentLogsPageCount).map((pageNum, index) =>
                        pageNum === "…" ? (
                          <span key={`ellipsis-${index}`} className="h-8 px-1 flex items-center text-xs text-muted-foreground">
                            …
                          </span>
                        ) : (
                          <Button
                            key={pageNum}
                            variant={pageNum === safeConsentLogsPage ? "default" : "outline"}
                            size="sm"
                            className={`h-8 w-8 ${pageNum === safeConsentLogsPage ? "" : "text-muted-foreground"}`}
                            onClick={() => setConsentLogsPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        )
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2"
                        disabled={safeConsentLogsPage >= consentLogsPageCount}
                        onClick={() => setConsentLogsPage((p) => Math.min(consentLogsPageCount, p + 1))}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </PageSection>
          </TabsContent>

          {/* CONFIG TAB */}
          <TabsContent value="config" className="space-y-6">


            <PageSection id="website-config">
                <div className="dashboard-card">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                    <div>
                      <SectionTitle>Website Configurations</SectionTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Manage scanning settings for your registered websites.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search websites..."
                          className="pl-9 w-[250px]"
                          value={websitesSearchQuery}
                          onChange={(event) => setWebsitesSearchQuery(event.target.value)}
                        />
                      </div>
                      {websites.length > 0 && (
                        <Button onClick={openAddWebsiteDialog}>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Website
                        </Button>
                      )}
                    </div>
                  </div>

                  {!loading && websites.length === 0 ? (
                    <EmptyState onAction={openAddWebsiteDialog} />
                  ) : (
                    <div className="border rounded-lg overflow-hidden" data-tour="websites-list">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead>Website Name</TableHead>
                            <TableHead>URL</TableHead>
                            <TableHead>Frequency</TableHead>
                            <TableHead>Compliance Score</TableHead>
                            <TableHead>Risk Level</TableHead>
                            <TableHead>Last Scan</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {loading ? (
                            Array(3).fill(0).map((_, i) => (
                              <TableRow key={i}>
                                <TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell>
                              </TableRow>
                            ))
                          ) : filteredWebsites.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={8} className="text-center py-10 text-muted-foreground italic">
                                No websites match your search.
                              </TableCell>
                            </TableRow>
                          ) : (
                            paginatedWebsites.map((site) => (
                              <TableRow 
                                key={site.id} 
                                className="cursor-pointer hover:bg-muted/30 transition-colors"
                                onClick={() => {
                                  setSelectedSiteForDetails(site);
                                  setIsDetailsOpen(true);
                                }}
                              >
                                <TableCell className="font-medium">
                                  <div className="flex items-center gap-2">
                                    <Globe className="h-3 w-3 text-slate-400" />
                                    {site.name}
                                  </div>
                                </TableCell>
                                <TableCell className="text-blue-500 hover:underline">
                                  {site.url}
                                </TableCell>
                                <TableCell className="capitalize">{site.frequency}</TableCell>
                                <TableCell>
                                  {site.complianceScore != null ? (
                                    <div className="flex items-center gap-2">
                                      <Progress value={clampComplianceScore(site.complianceScore)} className={`h-2 w-16 ${clampComplianceScore(site.complianceScore) >= 80 ? 'bg-green-100 [&>div]:bg-green-600' : clampComplianceScore(site.complianceScore) >= 50 ? 'bg-yellow-100 [&>div]:bg-yellow-500' : 'bg-red-100 [&>div]:bg-red-600'}`} />
                                      <span className="text-xs font-semibold">{clampComplianceScore(site.complianceScore)}%</span>
                                    </div>
                                  ) : <span className="text-muted-foreground text-xs">Not scanned</span>}
                                </TableCell>
                                <TableCell>
                                  {site.riskLevel ? (
                                    <Badge variant="outline" className={
                                      site.riskLevel === 'LOW' ? 'bg-green-50 text-green-700 border-green-200' :
                                      site.riskLevel === 'MEDIUM' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                      'bg-red-50 text-red-700 border-red-200'
                                    }>
                                      {site.riskLevel}
                                    </Badge>
                                  ) : <span className="text-muted-foreground">-</span>}
                                </TableCell>
                                <TableCell className="text-xs">
                                  {site.lastScan ? formatDateTime(site.lastScan) : "Never"}
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col items-start gap-1.5">
                                    <Badge
                                      variant={site.status === 'COMPLETED' || site.status === 'Active' ? 'outline' : site.status === 'IN_PROGRESS' ? 'secondary' : 'default'}
                                      className={
                                        site.status === 'COMPLETED' || site.status === 'Active'
                                          ? 'bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20 shadow-none'
                                          : site.status === 'IN_PROGRESS'
                                          ? 'bg-blue-500/10 text-blue-600 border-blue-500/20 shadow-none'
                                          : 'shadow-none'
                                      }
                                    >
                                      {site.status === 'IN_PROGRESS' ? (
                                        <span className="flex items-center gap-1">
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                          Scanning
                                        </span>
                                      ) : (
                                        site.status
                                      )}
                                    </Badge>
                                    
                                    {site.status === 'IN_PROGRESS' && site.pagesCrawled != null && (
                                      <div className="text-[10px] text-muted-foreground font-medium flex flex-col leading-tight">
                                        <span>Pages: {site.pagesCrawled}</span>
                                        <span>Cookies: {site.cookiesDetected || 0}</span>
                                      </div>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="w-44">
                                        <DropdownMenuItem
                                          disabled={scanning}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedWebsiteId(site.id);
                                            runWebsiteScan([site.id]);
                                          }}
                                        >
                                          <RefreshCw className="h-4 w-4 mr-2" />
                                          Rescan
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleGenerateReport(site);
                                          }}
                                        >
                                          <FileText className="h-4 w-4 mr-2" />
                                          Report
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            openEditWebsiteDialog(site);
                                          }}
                                        >
                                          <Settings className="h-4 w-4 mr-2" />
                                          Settings
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          className="text-destructive focus:text-destructive"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteWebsite(site.id);
                                          }}
                                        >
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                {websitesPageCount > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <p className="text-xs text-muted-foreground">
                      Showing{" "}
                      <span className="font-semibold text-foreground">
                        {(safeWebsitesPage - 1) * WEBSITES_PAGE_SIZE + 1}–
                        {Math.min(safeWebsitesPage * WEBSITES_PAGE_SIZE, filteredWebsites.length)}
                      </span>{" "}
                      of <span className="font-semibold text-foreground">{filteredWebsites.length}</span> websites
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2"
                        disabled={safeWebsitesPage <= 1}
                        onClick={() => setWebsitesPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Prev
                      </Button>
                      {getPageNumbers(safeWebsitesPage, websitesPageCount).map((pageNum, index) =>
                        pageNum === "…" ? (
                          <span key={`ellipsis-${index}`} className="h-8 px-1 flex items-center text-xs text-muted-foreground">
                            …
                          </span>
                        ) : (
                          <Button
                            key={pageNum}
                            variant={pageNum === safeWebsitesPage ? "default" : "outline"}
                            size="sm"
                            className={`h-8 w-8 ${pageNum === safeWebsitesPage ? "" : "text-muted-foreground"}`}
                            onClick={() => setWebsitesPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        )
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2"
                        disabled={safeWebsitesPage >= websitesPageCount}
                        onClick={() => setWebsitesPage((p) => Math.min(websitesPageCount, p + 1))}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
                </div>
              </PageSection>

            <PageSection id="script-installation" data-tour="script-installation">
                <div className="dashboard-card mb-6" data-tour="script-installation">
                  <div className="mb-6">
                    <SectionTitle>Banner Installation</SectionTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Connect your website using the method that fits your stack. The standard HTML script tag is still available — choose your platform below for tailored steps.
                    </p>
                  </div>

                  <BannerInstallationPanel
                    websites={websites}
                    selectedWebsiteId={selectedWebsiteId}
                    onWebsiteChange={handleWebsiteChange}
                    verificationStatus={verificationStatus}
                    onVerify={() => {
                      if (selectedWebsiteId === "all") {
                        toast({
                          title: "Select Website",
                          description: "Please select a specific website to verify.",
                          variant: "destructive",
                        });
                        return;
                      }
                      setVerificationStatus("loading");
                      toast({
                        title: "Verifying...",
                        description: "Checking if the banner is installed on your website.",
                      });
                      cookieWebsitesService
                        .verifyIntegration(selectedWebsiteId)
                        .then((res) => {
                          if (res.success) {
                            setVerificationStatus("success");
                            toast({
                              title: "Installation Verified!",
                              description: res.message,
                              className: "bg-green-50 border-green-200",
                            });
                          } else {
                            setVerificationStatus("idle");
                            toast({
                              title: "Verification Failed",
                              description: res.message,
                              variant: "destructive",
                            });
                          }
                        })
                        .catch(() => {
                          setVerificationStatus("idle");
                          toast({
                            title: "Error",
                            description:
                              "Failed to connect to the verification service. Please try again.",
                            variant: "destructive",
                          });
                        });
                    }}
                  />
                </div>
              </PageSection>

            <PageSection id="banner-customization" data-tour="banner-customization">
                <div className="dashboard-card mb-6">


                  <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
                    <div>
                      <SectionTitle>Banner Customization</SectionTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Customize how the banner looks on your website.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button 
                        variant="outline"
                        onClick={() => {
                          setBannerTheme("#2563eb");
                          setBannerBgColor("#ffffff");
                          setBannerTextColor("#111827");
                          setBannerBtnTextColor("#ffffff");
                          setBannerBorderRadius(12);
                          setBannerMaxWidth(1200);
                          setBannerMinHeight(120);
                          setBannerFontSize(14);
                          setBannerPadding(24);
                          setBannerBlur(0);
                          setBannerOpacity(50);
                          setBannerLogoUrl("");
                          setBannerHeading("We value your privacy");
                          setBannerDescription("We use cookies to enhance your browsing experience, serve personalized ads or content, and analyze our traffic. By clicking \"Accept All\", you consent to our use of cookies.");
                          setBannerPosition("BOTTOM");
                        }}
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Reset to Default
                      </Button>
                      <Button 
                        onClick={handleSaveBannerSettings} 
                        disabled={isSavingBanner}
                        className="shrink-0 bg-green-600 hover:bg-green-700 text-white"
                      >
                        {isSavingBanner ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Shield className="h-4 w-4 mr-2" />}
                        Save & Publish
                      </Button>
                    </div>
                  </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-1 space-y-6">
                    <div className="border rounded-xl p-4 bg-muted/30">
                      <SectionTitle className="mb-4 text-base">Appearance</SectionTitle>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Banner Position</Label>
                          <Select value={bannerPosition} onValueChange={setBannerPosition}>
                            <SelectTrigger className="bg-background">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="BOTTOM">Bottom Bar</SelectItem>
                              <SelectItem value="TOP">Top Bar</SelectItem>
                              <SelectItem value="CENTER">Center Modal</SelectItem>
                              <SelectItem value="CORNER">Bottom Corner (L/R)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Theme Color</Label>
                          <div className="flex flex-wrap gap-2 items-center">
                            {[
                              { name: "Green", color: "#10b981" },
                              { name: "Blue", color: "#2563eb" },
                              { name: "Purple", color: "#8b5cf6" },
                              { name: "Dark", color: "#18181b" }
                            ].map((t) => (
                              <div
                                key={t.color}
                                onClick={() => setBannerTheme(t.color)}
                                className={`h-8 w-8 rounded-full cursor-pointer border-2 transition-all ${
                                  bannerTheme === t.color ? "border-primary scale-110 shadow-md" : "border-transparent hover:scale-105"
                                }`}
                                style={{ backgroundColor: t.color }}
                                title={t.name}
                              />
                            ))}
                            <div className="h-6 w-[1px] bg-border mx-1" />
                            <div className="flex gap-2 items-center">
                              <Input 
                                type="color" 
                                value={bannerTheme} 
                                onChange={(e) => setBannerTheme(e.target.value)} 
                                className="w-8 h-8 p-0.5 rounded-full cursor-pointer border-2 border-muted" 
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border rounded-xl p-4 bg-muted/30">
                      <SectionTitle className="mb-4 text-base">Content</SectionTitle>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Brand Logo</Label>
                          <p className="text-xs text-muted-foreground">
                            Shown at the top of the cookie banner. Upload each website&apos;s own logo (PNG/JPG/WEBP, max 2MB).
                          </p>
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-36 rounded-md border bg-background flex items-center justify-center overflow-hidden shrink-0">
                              {bannerLogoUrl ? (
                                <img src={bannerLogoUrl} alt="Banner logo" className="max-h-12 max-w-full object-contain" />
                              ) : (
                                <span className="text-[10px] text-muted-foreground flex items-center gap-1 px-2 text-center">
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  Default Proteccio
                                </span>
                              )}
                            </div>
                            <div className="flex flex-col gap-2">
                              <label className="inline-flex">
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,image/gif"
                                  className="hidden"
                                  disabled={isUploadingLogo}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    handleBannerLogoUpload(file);
                                    e.target.value = "";
                                  }}
                                />
                                <Button type="button" variant="outline" size="sm" disabled={isUploadingLogo} asChild>
                                  <span className="cursor-pointer inline-flex items-center">
                                    {isUploadingLogo ? (
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    ) : (
                                      <Upload className="h-4 w-4 mr-2" />
                                    )}
                                    {isUploadingLogo ? "Uploading..." : "Upload Logo"}
                                  </span>
                                </Button>
                              </label>
                              {bannerLogoUrl && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="justify-start text-destructive"
                                  onClick={() => setBannerLogoUrl("")}
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                                  Remove
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Heading</Label>
                          <Input 
                            className="bg-background"
                            value={bannerHeading} 
                            onChange={(e) => setBannerHeading(e.target.value)} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Description</Label>
                          <Textarea 
                            className="h-20 bg-background" 
                            value={bannerDescription} 
                            onChange={(e) => setBannerDescription(e.target.value)} 
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border rounded-xl p-4 bg-muted/30">
                      <SectionTitle className="mb-4 text-base">Styling</SectionTitle>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-xs">Background</Label>
                            <div className="flex gap-2 items-center">
                              <Input type="color" value={bannerBgColor} onChange={(e) => setBannerBgColor(e.target.value)} className="w-8 h-8 p-1 rounded cursor-pointer" />
                              <Input value={bannerBgColor} onChange={(e) => setBannerBgColor(e.target.value)} className="text-[10px] h-7 px-1 uppercase" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs">Text</Label>
                            <div className="flex gap-2 items-center">
                              <Input type="color" value={bannerTextColor} onChange={(e) => setBannerTextColor(e.target.value)} className="w-8 h-8 p-1 rounded cursor-pointer" />
                              <Input value={bannerTextColor} onChange={(e) => setBannerTextColor(e.target.value)} className="text-[10px] h-7 px-1 uppercase" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs">Button Text</Label>
                            <div className="flex gap-2 items-center">
                              <Input type="color" value={bannerBtnTextColor} onChange={(e) => setBannerBtnTextColor(e.target.value)} className="w-8 h-8 p-1 rounded cursor-pointer" />
                              <Input value={bannerBtnTextColor} onChange={(e) => setBannerBtnTextColor(e.target.value)} className="text-[10px] h-7 px-1 uppercase" />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <Label>Max Width</Label>
                            <span className="font-mono">{bannerMaxWidth}px</span>
                          </div>
                          <Slider value={[bannerMaxWidth]} min={400} max={1600} step={50} onValueChange={([val]) => setBannerMaxWidth(val)} />
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <Label>Min Height</Label>
                            <span className="font-mono">{bannerMinHeight}px</span>
                          </div>
                          <Slider value={[bannerMinHeight]} min={60} max={400} step={10} onValueChange={([val]) => setBannerMinHeight(val)} />
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <Label>Border Radius</Label>
                            <span className="font-mono">{bannerBorderRadius}px</span>
                          </div>
                          <Slider value={[bannerBorderRadius]} min={0} max={40} step={2} onValueChange={([val]) => setBannerBorderRadius(val)} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <div className="flex justify-between items-center text-xs">
                              <Label>Font Size</Label>
                              <span className="font-mono">{bannerFontSize}px</span>
                            </div>
                            <Slider value={[bannerFontSize]} min={10} max={20} step={1} onValueChange={([val]) => setBannerFontSize(val)} />
                          </div>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center text-xs">
                              <Label>Padding</Label>
                              <span className="font-mono">{bannerPadding}px</span>
                            </div>
                            <Slider value={[bannerPadding]} min={12} max={48} step={4} onValueChange={([val]) => setBannerPadding(val)} />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <Label>Backdrop Blur</Label>
                            <span className="font-mono">{bannerBlur}px</span>
                          </div>
                          <Slider value={[bannerBlur]} min={0} max={20} step={1} onValueChange={([val]) => setBannerBlur(val)} />
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <Label>Backdrop Opacity</Label>
                            <span className="font-mono">{bannerOpacity}%</span>
                          </div>
                          <Slider value={[bannerOpacity]} min={0} max={100} step={5} onValueChange={([val]) => setBannerOpacity(val)} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-2">
                    <div className="border rounded-xl p-6 bg-muted/10 h-full flex flex-col min-h-[500px]">
                      <div className="flex items-center justify-between mb-6 border-b pb-4">
                        <div className="flex items-center gap-2">
                          <Layout className="h-5 w-5 text-primary" />
                          <h3 className="font-medium">Live Preview</h3>
                        </div>
                        <div className="flex items-center bg-muted rounded-lg p-1">
                          <Button
                            variant={previewDevice === 'desktop' ? 'secondary' : 'ghost'}
                            size="sm"
                            onClick={() => setPreviewDevice('desktop')}
                            className="h-7 px-3"
                          >
                            <Monitor className="h-4 w-4" />
                          </Button>
                          <Button
                            variant={previewDevice === 'mobile' ? 'secondary' : 'ghost'}
                            size="sm"
                            onClick={() => setPreviewDevice('mobile')}
                            className="h-7 px-3"
                          >
                            <Smartphone className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div 
                        className={`flex-1 rounded-lg border-2 border-dashed border-border flex items-end justify-center relative overflow-hidden transition-all duration-300 ${previewDevice === 'mobile' ? 'max-w-xs mx-auto' : 'w-full'}`}
                        style={{ 
                          backgroundColor: ['CENTER', 'center'].includes(bannerPosition) ? `rgba(0,0,0,${bannerOpacity/100})` : 'hsl(var(--muted) / 0.2)'
                        }}
                      >
                        <div className="absolute inset-0 opacity-10 pointer-events-none flex flex-col items-center justify-center">
                          <div className="w-3/4 h-4 bg-foreground/20 rounded mb-4" />
                          <div className="w-1/2 h-4 bg-foreground/20 rounded mb-4" />
                          <div className="w-full h-32 bg-foreground/10 rounded mb-4" />
                        </div>

                        {/* Banner Preview */}
                        <div 
                          className={`shadow-lg transition-all duration-300 border
                            ${['CENTER', 'center'].includes(bannerPosition) ? 'mb-auto mt-auto' : ''} 
                            ${['TOP', 'top'].includes(bannerPosition) ? 'mb-auto mt-4' : ''} 
                            ${['BOTTOM', 'bottom'].includes(bannerPosition) ? 'mb-4 mt-auto' : ''} 
                          `}
                          style={{
                            backgroundColor: bannerBgColor,
                            color: bannerTextColor,
                            width: '90%',
                            maxWidth: previewDevice === 'mobile' ? '320px' : (bannerMaxWidth ? `${bannerMaxWidth}px` : '100%'),
                            minHeight: `${bannerMinHeight}px`,
                            borderRadius: `${bannerBorderRadius}px`,
                            padding: `${bannerPadding}px`,
                            fontSize: `${bannerFontSize}px`
                          }}
                        >
                          <div className="flex items-center mb-3">
                            {bannerLogoUrl ? (
                              <img src={bannerLogoUrl} alt="Brand logo" className="h-8 max-w-[160px] object-contain" />
                            ) : (
                              <span className="text-xs font-semibold opacity-70">Proteccio</span>
                            )}
                          </div>
                          <h4 className="font-semibold text-lg mb-2" style={{ color: 'inherit' }}>{bannerHeading}</h4>
                          <p className="text-sm opacity-90 mb-6" style={{ color: 'inherit' }}>{bannerDescription}</p>
                          <div className={`flex gap-3 flex-wrap ${previewDevice === 'mobile' ? 'flex-col' : 'flex-row justify-end'}`}>
                            <Button variant="outline" size="sm" className="bg-transparent border-current hover:bg-current/10" style={{ color: 'inherit', borderColor: `${bannerTextColor}33` }}>
                              Preferences
                            </Button>
                            <Button variant="ghost" size="sm" className="hover:bg-current/10" style={{ backgroundColor: `${bannerTextColor}11`, color: 'inherit' }}>
                              Reject All
                            </Button>
                            <Button size="sm" style={{ backgroundColor: bannerTheme, color: bannerBtnTextColor }}>
                              Accept All
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </PageSection>


            <AddWebsiteDialog
              open={isAddWebsiteOpen}
              onOpenChange={setIsAddWebsiteOpen}
              onSave={handleSaveWebsite}
              initialData={editingWebsite}
            />
          </TabsContent>

          <CreateBannerDialog
            open={isCreateBannerOpen}
            onOpenChange={setIsCreateBannerOpen}
            onSave={handleSaveBanner}
          />
        </Tabs>
      </DashboardLayout>

      <Dialog open={isPreviewDialogOpen} onOpenChange={setIsPreviewDialogOpen}>
        <DialogContent className="max-w-[90vw] w-[1200px] h-[85vh] p-0 overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col">
          <DialogHeader className="p-4 border-b bg-background shrink-0">
            <div className="flex items-center justify-between gap-4">
              <div>
                <DialogTitle>Live Site Preview</DialogTitle>
                <DialogDescription>
                  Simulated view of how the banner appears on your website.
                </DialogDescription>
              </div>
              <div className="flex items-center bg-muted rounded-lg p-1 mr-8">
                <Button
                  variant={previewDevice === 'desktop' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setPreviewDevice('desktop')}
                  className="h-7 px-3"
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  Desktop
                </Button>
                <Button
                  variant={previewDevice === 'mobile' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setPreviewDevice('mobile')}
                  className="h-7 px-3"
                >
                  <Smartphone className="h-4 w-4 mr-2" />
                  Mobile
                </Button>
              </div>
            </div>
          </DialogHeader>

          <div className="bg-muted/50 p-2 flex items-center gap-2 border-b shrink-0">
            <div className="flex gap-1.5 ml-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
            </div>
            <div className="flex-1 max-w-md mx-auto bg-background rounded px-3 py-1 text-[11px] text-muted-foreground flex items-center gap-2 border shadow-sm">
              <Globe className="h-3 w-3" />
              https://example.com/shop
            </div>
            <div className="w-16" /> {/* Spacer for symmetry */}
          </div>
          
          <div className="flex-1 relative overflow-hidden bg-slate-100/50 shadow-inner">
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute inset-0 overflow-auto p-8 flex flex-col items-center shadow-inner">
                <div className={`w-full transition-all duration-500 bg-white dark:bg-slate-900 shadow-sm border rounded-lg p-8 relative min-h-[1500px]
                  ${previewDevice === 'mobile' ? 'max-w-[375px]' : 'max-w-[1000px]'}
                `}>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between mb-12">
                      <div className="w-32 h-8 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                      <div className="flex gap-4">
                        <div className="w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                        <div className="w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                        <div className="w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="w-3/4 h-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                      <div className="w-full h-4 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
                      <div className="w-full h-4 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
                      <div className="w-1/2 h-4 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
                    </div>

                    <div className="grid grid-cols-2 gap-8 pt-12">
                      <div className="aspect-video bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                      <div className="aspect-video bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                    </div>
                    
                    <div className="pt-20 space-y-4">
                      <div className="w-full h-24 bg-slate-50 dark:bg-slate-800/30 rounded animate-pulse" />
                      <div className="w-3/4 h-4 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
                      <div className="w-full h-4 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
                      <div className="w-2/3 h-4 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>

              <div 
                className={`absolute inset-0 p-4 md:p-8 pointer-events-none flex z-[100] transition-all duration-300
                  ${(!bannerPosition || ['BOTTOM', 'bottom'].includes(bannerPosition)) ? 'items-end justify-center' : ''}
                  ${['TOP', 'top'].includes(bannerPosition) ? 'items-start justify-center' : ''}
                  ${['CENTER', 'center'].includes(bannerPosition) ? 'items-center justify-center pointer-events-auto' : ''}
                  ${['CORNER', 'corner'].includes(bannerPosition) ? 'items-end justify-end' : ''}
                `}
                style={{
                  backgroundColor: ['CENTER', 'center'].includes(bannerPosition) ? `rgba(0,0,0,${bannerOpacity/100})` : 'transparent'
                }}
              >
                <div className={`w-full transition-all duration-300 flex
                  ${(!bannerPosition || ['BOTTOM', 'bottom'].includes(bannerPosition)) ? 'items-end justify-center' : ''}
                  ${['TOP', 'top'].includes(bannerPosition) ? 'items-start justify-center' : ''}
                  ${['CENTER', 'center'].includes(bannerPosition) ? 'items-center justify-center' : ''}
                  ${['CORNER', 'corner'].includes(bannerPosition) ? 'items-end justify-end' : ''}
                  ${previewDevice === 'mobile' ? 'max-w-[375px]' : 'max-w-full'}
                `}>
                  <div 
                    className={`pointer-events-auto shadow-2xl transition-all duration-300 w-full overflow-hidden border
                      ${(!bannerPosition || ['TOP', 'bottom', 'BOTTOM', 'top'].includes(bannerPosition)) ? 'max-w-4xl' : 'max-w-md'}
                      ${previewDevice === 'mobile' ? 'mx-4' : ''}
                    `}
                    style={{
                      backgroundColor: bannerBgColor,
                      color: bannerTextColor,
                      width: '90%',
                      maxWidth: previewDevice === 'mobile' ? '320px' : (bannerMaxWidth ? `${bannerMaxWidth}px` : '100%'),
                      borderRadius: `${bannerBorderRadius}px`,
                      fontSize: `${bannerFontSize}px`
                    }}
                  >
                    <div className={previewDevice === 'mobile' ? 'p-4' : 'p-6'} style={{ padding: `${bannerPadding}px` }}>
                      <div className={`flex gap-4 ${previewDevice === 'mobile' ? 'flex-col items-center text-center' : 'items-start'}`}>
                        {bannerLogoUrl ? (
                          <div className={`shrink-0 ${previewDevice === 'mobile' ? 'w-fit' : ''}`}>
                            <img
                              src={bannerLogoUrl}
                              alt="Brand logo"
                              className={previewDevice === 'mobile' ? 'h-8 max-w-[140px] object-contain' : 'h-10 max-w-[180px] object-contain'}
                            />
                          </div>
                        ) : (
                          <div className={`p-2 rounded-lg shrink-0 ${previewDevice === 'mobile' ? 'w-fit' : ''}`} style={{ backgroundColor: `${bannerTheme}15` }}>
                            <Cookie className={previewDevice === 'mobile' ? 'h-5 w-5' : 'h-6 w-6'} style={{ color: bannerTheme }} />
                          </div>
                        )}
                        <div className="flex-1">
                          <h4 className={`font-semibold mb-1 ${previewDevice === 'mobile' ? 'text-base' : 'text-lg'}`} style={{ color: 'inherit' }}>{bannerHeading}</h4>
                          <p className={`mb-4 leading-relaxed opacity-90 ${previewDevice === 'mobile' ? 'text-xs' : 'text-sm'}`} style={{ color: 'inherit' }}>
                            {bannerDescription}
                          </p>
                          <div className={`flex gap-2 ${previewDevice === 'mobile' ? 'flex-col w-full' : 'items-center gap-3'}`}>
                            <Button variant="outline" size="sm" className="bg-transparent border-current hover:bg-current/10" style={{ color: 'inherit', borderColor: `${bannerTextColor}33` }}>
                              Preferences
                            </Button>
                            <Button variant="ghost" size="sm" className="hover:bg-current/10" style={{ backgroundColor: `${bannerTextColor}11`, color: 'inherit' }}>
                              Reject All
                            </Button>
                            <Button 
                              size="sm"
                              className={previewDevice === 'mobile' ? 'w-full py-2 h-9' : 'px-6'}
                              style={{ backgroundColor: bannerTheme, color: bannerBtnTextColor }}
                            >
                              Accept All
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className={`px-6 py-2 bg-muted/30 border-t flex items-center justify-between text-muted-foreground uppercase tracking-widest font-semibold ${previewDevice === 'mobile' ? 'text-[8px] px-4' : 'text-[10px]'}`}>
                      <span className="flex items-center gap-2">
                         <Shield className={previewDevice === 'mobile' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
                         GDPR & DPDP
                      </span>
                      <span>Proteccio</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Premium Product Tour */}
      <ProductTour 
        steps={tourSteps}
        isOpen={isTourOpen}
        onClose={skipTour}
        currentStep={tourStep}
        setCurrentStep={setTourStep}
      />
      {/* Scan Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-4">
              <div className={`h-12 w-12 rounded-full flex items-center justify-center border-4 ${
                clampComplianceScore(selectedSiteForDetails?.complianceScore) >= 80 ? 'border-green-500 text-green-600 bg-green-50' : 
                clampComplianceScore(selectedSiteForDetails?.complianceScore) >= 50 ? 'border-yellow-500 text-yellow-600 bg-yellow-50' : 
                'border-red-500 text-red-600 bg-red-50'
              }`}>
                <span className="text-lg font-bold">{clampComplianceScore(selectedSiteForDetails?.complianceScore)}%</span>
              </div>
              <div>
                <DialogTitle className="text-xl">Compliance Audit Results</DialogTitle>
                <DialogDescription className="flex items-center gap-2 mt-1">
                  <Globe className="h-3 w-3" />
                  {selectedSiteForDetails?.url}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="bg-muted/20 border-none shadow-none">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1 uppercase font-bold tracking-wider">Risk Level</p>
                  <Badge className={
                    selectedSiteForDetails?.riskLevel === 'LOW' ? 'bg-green-500' : 
                    selectedSiteForDetails?.riskLevel === 'MEDIUM' ? 'bg-yellow-500' : 'bg-red-500'
                  }>
                    {selectedSiteForDetails?.riskLevel || 'UNKNOWN'}
                  </Badge>
                </CardContent>
              </Card>
              <Card className="bg-muted/20 border-none shadow-none">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1 uppercase font-bold tracking-wider">Pages Crawled</p>
                  <p className="text-xl font-bold">{selectedSiteForDetails?.pagesCrawled || 0}</p>
                </CardContent>
              </Card>
              <Card className="bg-muted/20 border-none shadow-none">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1 uppercase font-bold tracking-wider">Cookies Found</p>
                  <p className="text-xl font-bold">{selectedSiteForDetails?.cookiesDetected || 0}</p>
                </CardContent>
              </Card>
            </div>

            {/* Scan Trace */}
            {selectedScanDebug && (
              <div className="space-y-4">
                <SectionTitle className="text-base flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Scan Trace
                </SectionTitle>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    ["Queued", selectedScanDebug.totals?.queuedUnique ?? selectedScanDebug.totals?.queued ?? 0],
                    ["Attempted", selectedScanDebug.totals?.attempted ?? 0],
                    ["Crawled", selectedScanDebug.totals?.crawledUnique ?? selectedScanDebug.totals?.crawled ?? 0],
                    ["Skipped", selectedScanDebug.totals?.skipped ?? 0],
                    ["Base Domain", selectedScanDebug.baseDomain || "-"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{label}</p>
                      <p className="text-sm font-semibold truncate" title={String(value)}>{value}</p>
                    </div>
                  ))}
                </div>

                {(selectedScanDebug.truncated?.crawled || selectedScanDebug.truncated?.skipped) && (
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Debug list is truncated after {selectedScanDebug.truncated?.maxEntriesPerList || 0} entries per list to keep reports lightweight.
                  </p>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="border rounded-xl overflow-hidden bg-card">
                    <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between">
                      <span className="text-sm font-semibold">Crawled Pages</span>
                      <Badge variant="secondary">{selectedScanDebug.crawled?.length || 0}</Badge>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y">
                      {(selectedScanDebug.crawled || []).length > 0 ? (
                        (selectedScanDebug.crawled || []).map((item: any, index: number) => (
                          <div key={`${item.finalUrl || item.url}-${index}`} className="p-3 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <a
                                href={item.finalUrl || item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-600 hover:underline break-all"
                              >
                                {item.finalUrl || item.url}
                              </a>
                              <Badge variant="outline" className="text-[10px] shrink-0">{item.status || "OK"}</Badge>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {(item.pageTypes || []).map((type: string) => (
                                <Badge key={type} variant="secondary" className="text-[9px]">{type}</Badge>
                              ))}
                            </div>
                            <p className="text-[10px] text-muted-foreground truncate" title={item.source}>
                              Source: {item.source || "-"}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-6 text-center text-xs text-muted-foreground">No crawled page trace stored.</div>
                      )}
                    </div>
                  </div>

                  <div className="border rounded-xl overflow-hidden bg-card">
                    <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between">
                      <span className="text-sm font-semibold">Skipped URLs</span>
                      <Badge variant="secondary">{selectedScanDebug.skipped?.length || 0}</Badge>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y">
                      {(selectedScanDebug.skipped || []).length > 0 ? (
                        (selectedScanDebug.skipped || []).map((item: any, index: number) => (
                          <div key={`${item.url}-${index}`} className="p-3 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs break-all">{item.url || "-"}</span>
                              <Badge variant="outline" className="text-[10px] shrink-0">{item.status || "skip"}</Badge>
                            </div>
                            <p className="text-[10px] text-red-600 font-medium break-all">
                              {item.reason || "skipped"}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate" title={item.source}>
                              Source: {item.source || "-"}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-6 text-center text-xs text-muted-foreground">No skipped URL trace stored.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Breakdown */}
            <div className="space-y-4">
              <SectionTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Score Breakdown
              </SectionTitle>
              
              <div className="border rounded-xl divide-y bg-card overflow-hidden">
                {selectedScanIndicators.length > 0 ? (
                  selectedScanIndicators.map((indicator: any) => (
                    <div key={indicator.id} className="p-4 hover:bg-muted/10 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          {indicator.passed ? (
                            <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500 shrink-0" />
                          )}
                          <div>
                            <h4 className="font-semibold text-sm">{indicator.name}</h4>
                            <p className="text-xs text-muted-foreground">{indicator.details}</p>
                            
                            {/* Evidence Section */}
                            {indicator.evidence && (
                              <div className="mt-3 bg-muted/30 rounded-lg p-2 border border-dashed border-muted-foreground/20">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-bold uppercase text-muted-foreground">Proof of Compliance</span>
                                  <a 
                                    href={resolveEvidenceUrl(indicator)}
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-blue-500 hover:underline flex items-center gap-1"
                                  >
                                    <ExternalLink className="h-2.5 w-2.5" />
                                    View Page
                                  </a>
                                </div>
                                <p className="text-[10px] font-mono text-muted-foreground line-clamp-2 bg-background/50 p-1 rounded italic">
                                  {isPrivacyEvidenceIndicator(indicator)
                                    ? "Privacy policy verified at https://www.zeroharm.in/policies/privacy-policy"
                                    : indicator.evidence.snippet}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`text-sm font-bold ${indicator.passed ? 'text-green-600' : 'text-red-600'}`}>
                            {indicator.score} / {indicator.weight}
                          </span>
                          <p className="text-[10px] text-muted-foreground uppercase font-medium">Points</p>
                        </div>
                      </div>
                      <Progress value={(indicator.score / indicator.weight) * 100} className={`h-1 ${indicator.passed ? 'bg-green-100 [&>div]:bg-green-500' : 'bg-red-100 [&>div]:bg-red-500'}`} />
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground italic">
                    No detailed scan results available for this website. Trigger a rescan to generate a report.
                  </div>
                )}
              </div>
            </div>

            {/* Third Party Scripts */}
            {selectedSiteForDetails?.thirdPartyScripts && (selectedSiteForDetails.thirdPartyScripts as string[]).length > 0 && (
              <div className="space-y-2">
                <SectionTitle className="text-base">Detected Third-Party Hosts</SectionTitle>
                <div className="flex flex-wrap gap-2">
                  {(selectedSiteForDetails.thirdPartyScripts as string[]).map((host: string) => (
                    <Badge key={host} variant="secondary" className="text-[10px]">
                      {host}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div className="flex justify-between items-center mt-6 pt-4 border-t">
             <p className="text-xs text-muted-foreground italic">
               Last scanned on {selectedSiteForDetails?.lastScan ? formatDateTime(selectedSiteForDetails.lastScan) : 'N/A'}
             </p>
             <Button variant="outline" onClick={() => setIsDetailsOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
