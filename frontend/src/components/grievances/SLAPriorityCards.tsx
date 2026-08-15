import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SlaPriorityData, PRIORITY_INFO } from "./types";
import { cn } from "@/lib/utils";
import { AlertCircle, ShieldCheck, Zap } from "lucide-react";

interface SLAPriorityCardsProps {
  data: SlaPriorityData[];
  className?: string;
}

export function SLAPriorityCards({ data, className }: SLAPriorityCardsProps) {
  // Ensure we have entries for CRITICAL, URGENT, NORMAL
  const priorities: ("CRITICAL" | "URGENT" | "NORMAL")[] = ["CRITICAL", "URGENT", "NORMAL"];

  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-3 gap-4", className)}>
      {priorities.map((pri) => {
        const item = data.find((d) => d.priority.toUpperCase() === pri) || {
          priority: pri,
          total: 0,
          breached: 0,
          onTrackPct: 100,
        };
        const info = PRIORITY_INFO[pri];

        const getIcon = () => {
          switch (pri) {
            case "CRITICAL":
              return <AlertCircle className="h-5 w-5 text-red-500" />;
            case "URGENT":
              return <Zap className="h-5 w-5 text-amber-500" />;
            case "NORMAL":
              return <ShieldCheck className="h-5 w-5 text-gray-400" />;
          }
        };

        const getComplianceColor = (pct: number) => {
          if (pct >= 90) return "text-green-600 dark:text-green-400";
          if (pct >= 75) return "text-amber-500 dark:text-amber-400";
          return "text-red-500 dark:text-red-400";
        };

        return (
          <Card key={pri} className="hover:shadow-md transition-shadow relative overflow-hidden">
            <div
              className="absolute left-0 top-0 bottom-0 w-1"
              style={{ backgroundColor: info.color }}
            />
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                {getIcon()}
                {info.label} Priority
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black">{item.total} Cases</span>
                <span className={cn("text-lg font-bold", getComplianceColor(item.onTrackPct))}>
                  {item.onTrackPct.toFixed(0)}% On-Track
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Breached: {item.breached}</span>
                  <span>On-Track: {item.total - item.breached}</span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.onTrackPct}%`,
                      backgroundColor: info.color,
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
