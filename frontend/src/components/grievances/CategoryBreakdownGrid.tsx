import { Card, CardContent } from "@/components/ui/card";
import { CATEGORY_INFO, GrievanceCategory } from "./types";
import { cn } from "@/lib/utils";
import * as LucideIcons from "lucide-react";

interface CategoryBreakdownGridProps {
  data: Record<string, number>;
  className?: string;
}

export function CategoryBreakdownGrid({ data, className }: CategoryBreakdownGridProps) {
  const categories = Object.keys(CATEGORY_INFO) as GrievanceCategory[];

  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4", className)}>
      {categories.map((catKey) => {
        const info = CATEGORY_INFO[catKey];
        const count = data[catKey] || data[catKey.toLowerCase()] || 0;

        // Dynamically grab the Lucide icon from imports
        const IconComponent = (LucideIcons as any)[info.icon] || LucideIcons.FileText;

        return (
          <Card key={catKey} className="hover:shadow-md transition-shadow relative overflow-hidden group">
            <div
              className="absolute top-0 bottom-0 left-0 w-1 transition-all group-hover:w-2"
              style={{ backgroundColor: info.color }}
            />
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground uppercase font-black tracking-wider leading-none">
                  {info.label}
                </p>
                <p className="text-2xl font-black text-foreground">
                  {count}
                </p>
              </div>
              <div
                className="p-2.5 rounded-lg"
                style={{ backgroundColor: info.color?.replace("hsl(", "hsla(").replace(")", ", 0.15)") }}
              >
                <IconComponent className="h-5 w-5" style={{ color: info.color }} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
