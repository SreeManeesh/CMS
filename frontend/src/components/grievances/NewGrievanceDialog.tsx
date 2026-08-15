import { useState } from "react";
import { grievancesService } from "@/services/grievancesService";
import { handleApiError } from "@/lib/errorHandler";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  User,
  Mail,
  Phone,
  Globe,
  FileText,
  Shield,
  Building,
  AlertCircle,
  Fingerprint,
  Check,
} from "lucide-react";
import { CATEGORY_INFO, REGULATION_INFO, GrievanceCategory, Regulation } from "./types";

interface NewGrievanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (data: any) => void;
  title?: string;
  description?: string;
}

export function NewGrievanceDialog({
  open,
  onOpenChange,
  onSubmit,
  title = "Log New Grievance",
  description = "Manually intake a grievance received via email, phone, web, or referral.",
}: NewGrievanceDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTab, setCurrentTab] = useState("requester");
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    userId: "USR-" + Math.floor(100000 + Math.random() * 900000),
    userName: "",
    userEmail: "",
    userPhone: "",
    country: "india",
    locale: "en-IN",
    category: "GENERAL_DATA_PRIVACY" as GrievanceCategory,
    regulation: "DPDP" as Regulation,
    submissionChannel: "GRV_EMAIL",
    priority: "NORMAL",
    desiredOutcome: "",
    relatedDsar: "",
    relatedIncident: "",
    validityCheck: "VALIDITY_PENDING",
    vexatiousFlag: "CLEAR",
    identityVerified: "ID_PENDING",
    initialAssessment: "",
    repeatComplainant: false,
    statutoryRightInvoked: "",
    regulatoryAuthority: "",
    priorRegulatoryContact: false,
    regulatoryReferenceNumber: "",
  });

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const res = await grievancesService.create(formData);
      onSubmit?.(res);
      onOpenChange(false);
      // Reset form
      setFormData({
        subject: "",
        description: "",
        userId: "USR-" + Math.floor(100000 + Math.random() * 900000),
        userName: "",
        userEmail: "",
        userPhone: "",
        country: "india",
        locale: "en-IN",
        category: "GENERAL_DATA_PRIVACY",
        regulation: "DPDP",
        submissionChannel: "GRV_EMAIL",
        priority: "NORMAL",
        desiredOutcome: "",
        relatedDsar: "",
        relatedIncident: "",
        validityCheck: "VALIDITY_PENDING",
        vexatiousFlag: "CLEAR",
        identityVerified: "ID_PENDING",
        initialAssessment: "",
        repeatComplainant: false,
        statutoryRightInvoked: "",
        regulatoryAuthority: "",
        priorRegulatoryContact: false,
        regulatoryReferenceNumber: "",
      });
      setCurrentTab("requester");
    } catch (error) {
      handleApiError(error, "Intake Grievance");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStepValid = (step: string) => {
    switch (step) {
      case "requester":
        return formData.userName && formData.userEmail && formData.userId;
      case "grievance":
        return formData.subject && formData.category && formData.regulation;
      case "assessment":
        return formData.description;
      default:
        return true;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <Tabs value={currentTab} onValueChange={setCurrentTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="requester" className="flex items-center gap-2">
              <User className="h-4 w-4" /> Complainant
            </TabsTrigger>
            <TabsTrigger value="grievance" className="flex items-center gap-2">
              <FileText className="h-4 w-4" /> Grievance Case
            </TabsTrigger>
            <TabsTrigger value="assessment" className="flex items-center gap-2">
              <Shield className="h-4 w-4" /> Intake Assessment
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: COMPLAINANT */}
          <TabsContent value="requester" className="space-y-4 mt-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="userName">Complainant Full Name *</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="userName"
                    placeholder="Full name"
                    className="pl-10"
                    value={formData.userName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, userName: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="userEmail">Email Address *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="userEmail"
                    type="email"
                    placeholder="email@domain.com"
                    className="pl-10"
                    value={formData.userEmail}
                    onChange={(e) => setFormData((prev) => ({ ...prev, userEmail: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="userPhone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="userPhone"
                    placeholder="Contact number"
                    className="pl-10"
                    value={formData.userPhone}
                    onChange={(e) => setFormData((prev) => ({ ...prev, userPhone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="userId">User / Customer ID *</Label>
                <Input
                  id="userId"
                  placeholder="e.g. USR-10024"
                  value={formData.userId}
                  onChange={(e) => setFormData((prev) => ({ ...prev, userId: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  placeholder="india"
                  value={formData.country}
                  onChange={(e) => setFormData((prev) => ({ ...prev, country: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="repeat"
                checked={formData.repeatComplainant}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, repeatComplainant: !!checked }))
                }
              />
              <Label htmlFor="repeat">Flag complainant as repeating history (multiple filings)</Label>
            </div>
          </TabsContent>

          {/* TAB 2: GRIEVANCE */}
          <TabsContent value="grievance" className="space-y-4 mt-4 text-xs">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject Title *</Label>
              <Input
                id="subject"
                placeholder="Brief summary of grievance subject..."
                value={formData.subject}
                onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Grievance Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, category: val as GrievanceCategory }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                      <SelectItem key={key} value={key}>
                        {info.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Regulation Context *</Label>
                <Select
                  value={formData.regulation}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, regulation: val as Regulation }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(REGULATION_INFO).map(([key, info]) => (
                      <SelectItem key={key} value={key}>
                        {info.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Channel Received</Label>
                <Select
                  value={formData.submissionChannel}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, submissionChannel: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GRV_WEB_PORTAL">Web Portal</SelectItem>
                    <SelectItem value="GRV_EMAIL">Email</SelectItem>
                    <SelectItem value="GRV_PHONE">Phone Call</SelectItem>
                    <SelectItem value="GRV_POST">Physical Mail</SelectItem>
                    <SelectItem value="GRV_REGULATORY_REFERRAL">Regulatory Referral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, priority: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NORMAL">Normal</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="statRight">Statutory Right Invoked</Label>
                <Input
                  id="statRight"
                  placeholder="e.g. Right to erasure"
                  value={formData.statutoryRightInvoked}
                  onChange={(e) => setFormData((prev) => ({ ...prev, statutoryRightInvoked: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dsar">Linked DSAR Code</Label>
                <Input
                  id="dsar"
                  placeholder="e.g. RR-2026-00012"
                  value={formData.relatedDsar}
                  onChange={(e) => setFormData((prev) => ({ ...prev, relatedDsar: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="incident">Linked Incident ID</Label>
                <Input
                  id="incident"
                  placeholder="Security incident ID..."
                  value={formData.relatedIncident}
                  onChange={(e) => setFormData((prev) => ({ ...prev, relatedIncident: e.target.value }))}
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 3: INTAKE ASSESSMENT */}
          <TabsContent value="assessment" className="space-y-4 mt-4 text-xs">
            <div className="space-y-2">
              <Label htmlFor="desc">Grievance Description *</Label>
              <Textarea
                id="desc"
                placeholder="Detailed description of the complainant's claims..."
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="outcome">Desired Outcome Remediations</Label>
              <Input
                id="outcome"
                placeholder="What action is the complainant requesting to resolve this?"
                value={formData.desiredOutcome}
                onChange={(e) => setFormData((prev) => ({ ...prev, desiredOutcome: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Intake Validity</Label>
                <Select
                  value={formData.validityCheck}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, validityCheck: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VALIDITY_PENDING">Pending Check</SelectItem>
                    <SelectItem value="VALID">Valid Case</SelectItem>
                    <SelectItem value="INVALID">Invalid Case</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Vexatious Flag</Label>
                <Select
                  value={formData.vexatiousFlag}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, vexatiousFlag: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLEAR">Clear</SelectItem>
                    <SelectItem value="FLAGGED">Flagged Vexatious</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Identity Status</Label>
                <Select
                  value={formData.identityVerified}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, identityVerified: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ID_PENDING">ID Pending</SelectItem>
                    <SelectItem value="ID_YES">ID Verified</SelectItem>
                    <SelectItem value="ID_NO">ID Unverified</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="initial">Initial Assessment Remarks</Label>
              <Textarea
                id="initial"
                placeholder="Initial assessment commentary..."
                rows={2}
                value={formData.initialAssessment}
                onChange={(e) => setFormData((prev) => ({ ...prev, initialAssessment: e.target.value }))}
              />
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex justify-between mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <div className="flex gap-2">
            {currentTab !== "requester" && (
              <Button
                variant="outline"
                onClick={() => setCurrentTab(currentTab === "assessment" ? "grievance" : "requester")}
              >
                Previous
              </Button>
            )}
            {currentTab !== "assessment" ? (
              <Button
                onClick={() => setCurrentTab(currentTab === "requester" ? "grievance" : "assessment")}
                disabled={!isStepValid(currentTab)}
              >
                Next
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={!isStepValid("assessment") || isSubmitting}>
                {isSubmitting ? "Logging..." : "Log Case"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
