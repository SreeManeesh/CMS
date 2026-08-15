import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";
import { User, Users, Building, Baby, Shield, Info, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ConsentTemplate, UserCategory } from "../types";

interface WizardStepDataPrincipalProps {
  data: Partial<ConsentTemplate>;
  onChange: (updates: Partial<ConsentTemplate>) => void;
}

const initialUserCategories: { value: UserCategory; label: string; icon: React.ReactNode; description: string }[] = [
  { value: "customer", label: "Customer", icon: <User className="h-4 w-4" />, description: "End users of your service" },
  { value: "employee", label: "Employee", icon: <Building className="h-4 w-4" />, description: "Staff and contractors" },
  { value: "vendor", label: "Vendor", icon: <Users className="h-4 w-4" />, description: "Third-party suppliers" },
  { value: "minor", label: "Minor", icon: <Baby className="h-4 w-4" />, description: "Users under age threshold" },
  { value: "guardian", label: "Guardian", icon: <Shield className="h-4 w-4" />, description: "Parents or legal guardians" },
];

function hasMinorCategory(categories?: UserCategory[]) {
  return categories?.some((c) => c.toLowerCase() === "minor") ?? false;
}

export function WizardStepDataPrincipal({ data, onChange }: WizardStepDataPrincipalProps) {
  const [availableCategories, setAvailableCategories] = useState(() => {
    const categories = [...initialUserCategories];
    if (data.targetUserCategory) {
      data.targetUserCategory.forEach(catValue => {
        if (!categories.some(c => c.value.toLowerCase() === catValue.toLowerCase())) {
          categories.push({
            value: catValue,
            label: catValue.charAt(0).toUpperCase() + catValue.slice(1).replace(/-/g, ' '),
            icon: <Users className="h-4 w-4" />,
            description: "Saved user category"
          });
        }
      });
    }
    return categories;
  });
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");

  const minorSelected = hasMinorCategory(data.targetUserCategory);
  const ageThreshold = data.ageThreshold || 18;

  // Sync consent provider when minor category changes
  useEffect(() => {
    if (!minorSelected && data.consentGivenBy === "guardian") {
      onChange({ consentGivenBy: "self" });
    }
  }, [minorSelected, data.consentGivenBy]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleUserCategory = (category: UserCategory) => {
    const current = data.targetUserCategory || [];
    const isIncluded = current.some(c => c.toLowerCase() === category.toLowerCase());
    const updated = isIncluded
      ? current.filter((c) => c.toLowerCase() !== category.toLowerCase())
      : [...current, category];

    const updates: Partial<ConsentTemplate> = { targetUserCategory: updated };

    const nowMinor = hasMinorCategory(updated);
    if (nowMinor && !isIncluded && category.toLowerCase() === "minor") {
      updates.consentGivenBy = "guardian";
    } else if (!nowMinor && data.consentGivenBy === "guardian") {
      updates.consentGivenBy = "self";
    }

    onChange(updates);
  };

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;

    const newCategory = {
      value: newCategoryName.toLowerCase().replace(/\s+/g, "-") as UserCategory,
      label: newCategoryName,
      icon: <Users className="h-4 w-4" />,
      description: newCategoryDesc || "Custom user category"
    };

    setAvailableCategories([...availableCategories, newCategory]);
    toggleUserCategory(newCategory.value);

    setNewCategoryName("");
    setNewCategoryDesc("");
    setIsAddCategoryOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Target User Categories */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-sm font-medium">
              Target User Category <span className="text-destructive">*</span>
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Select all user types this consent applies to
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setIsAddCategoryOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add User Category
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {availableCategories.map((category) => {
            const isChecked = data.targetUserCategory?.some(
              (c) => c.toLowerCase() === category.value.toLowerCase()
            );
            return (
              <Label
                key={category.value}
                className={cn(
                  "flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                  isChecked
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={() => toggleUserCategory(category.value)}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-muted">{category.icon}</div>
                    <span className="font-medium">{category.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {category.description}
                  </p>
                </div>
              </Label>
            );
          })}
        </div>
      </div>

      {/* Add User Category Sheet */}
      <Sheet open={isAddCategoryOpen} onOpenChange={setIsAddCategoryOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Add User Category</SheetTitle>
            <SheetDescription>
              Create a new target user category for this consent template.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 py-6">
            <div className="space-y-2">
              <Label htmlFor="catName">
                Name of the User Category <span className="text-destructive">*</span>
              </Label>
              <Input
                id="catName"
                placeholder="e.g. Partner, Affiliate"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="catDesc">
                Short Description of the User Category <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="catDesc"
                placeholder="Briefly describe who falls into this category"
                value={newCategoryDesc}
                onChange={(e) => setNewCategoryDesc(e.target.value)}
              />
            </div>
          </div>

          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">Close</Button>
            </SheetClose>
            <Button onClick={handleAddCategory} disabled={!newCategoryName || !newCategoryDesc}>
              Save
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Age Threshold */}
      <div className="space-y-4">
        <div>
          <Label className="text-sm font-medium">Age Threshold for Minors</Label>
          <p className="text-xs text-muted-foreground mt-1">
            Users below {ageThreshold} years are considered minors and may require guardian consent
          </p>
        </div>
        <div className="max-w-md space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Configured threshold:</span>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              {ageThreshold} years
            </Badge>
          </div>
          <Slider
            value={[ageThreshold]}
            onValueChange={([value]) => onChange({ ageThreshold: value })}
            min={13}
            max={21}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>13 years</span>
            <span>21 years</span>
          </div>
        </div>

        <div className={cn(
          "p-3 rounded-lg border",
          minorSelected
            ? "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
            : "bg-muted/50 border-border"
        )}>
          <div className="flex items-start gap-2">
            <Info className={cn("h-4 w-4 mt-0.5", minorSelected ? "text-amber-600" : "text-muted-foreground")} />
            <div className="text-xs">
              {minorSelected ? (
                <>
                  <strong>Guardian consent required:</strong> Because &quot;Minor&quot; is selected, users under{" "}
                  <strong>{ageThreshold}</strong> must have consent provided by a parent or legal guardian.
                  The Guardian option is enabled below.
                </>
              ) : (
                <>
                  <strong>Self consent applies:</strong> Without &quot;Minor&quot; in the target categories, users provide
                  their own consent. Guardian consent is disabled unless minors are included in scope.
                </>
              )}
            </div>
          </div>
        </div>

        {data.regulations?.includes("DPDP") && (
          <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-orange-600 dark:text-orange-400 mt-0.5" />
              <div className="text-xs text-orange-800 dark:text-orange-300">
                <strong>DPDP Act Requirement:</strong> For children, consent must be obtained from a verifiable parent or legal guardian.
              </div>
            </div>
          </div>
        )}

        {data.regulations?.includes("GDPR") && (
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div className="text-xs text-blue-800 dark:text-blue-300">
                <strong>GDPR Requirement:</strong> Parental consent required for children under 16 (or 13-16 depending on member state).
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Consent Given By */}
      <div className="space-y-4">
        <div>
          <Label className="text-sm font-medium">
            Consent Given By <span className="text-destructive">*</span>
          </Label>
          <p className="text-xs text-muted-foreground mt-1">
            Who provides the consent on behalf of the data principal
          </p>
        </div>
        <RadioGroup
          value={data.consentGivenBy || ""}
          onValueChange={(value) => onChange({ consentGivenBy: value as ConsentTemplate["consentGivenBy"] })}
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <Label
            className={cn(
              "flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
              data.consentGivenBy === "self"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <RadioGroupItem value="self" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="font-medium">Self</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Data principal provides their own consent
              </p>
            </div>
          </Label>

          <Label
            className={cn(
              "flex items-start gap-3 p-4 rounded-lg border-2 transition-all",
              data.consentGivenBy === "guardian"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50",
              !minorSelected && "opacity-50 cursor-not-allowed"
            )}
          >
            <RadioGroupItem value="guardian" disabled={!minorSelected} />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <span className="font-medium">Guardian</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {minorSelected
                  ? `Required for users under ${ageThreshold}`
                  : "Only available when Minor is a target category"}
              </p>
            </div>
          </Label>

          <Label
            className={cn(
              "flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
              data.consentGivenBy === "representative"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <RadioGroupItem value="representative" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="font-medium">Authorized Rep</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Legally authorized representative
              </p>
            </div>
          </Label>
        </RadioGroup>
      </div>
    </div>
  );
}
