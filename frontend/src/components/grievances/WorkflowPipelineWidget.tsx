import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_INFO, PipelineStage } from "./types";
import { cn } from "@/lib/utils";

interface WorkflowPipelineWidgetProps {
  stages: PipelineStage[];
  className?: string;
}

export function WorkflowPipelineWidget({ stages, className }: WorkflowPipelineWidgetProps) {
  // Order stages by STATUS_INFO order
  const orderedStages = [...stages].sort((a, b) => {
    const orderA = STATUS_INFO[a.stage as keyof typeof STATUS_INFO]?.order ?? 99;
    const orderB = STATUS_INFO[b.stage as keyof typeof STATUS_INFO]?.order ?? 99;
    return orderA - orderB;
  });

  const maxCount = Math.max(...stages.map((s) => s.count), 1);

  return (
    <Card className={cn("flex flex-col h-full", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">Workflow Pipeline Stages</CardTitle>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-between space-y-4 pt-2">
        <div className="space-y-3">
          {orderedStages.map((stageItem) => {
            const info = STATUS_INFO[stageItem.stage as keyof typeof STATUS_INFO] || {
              label: stageItem.stage,
              color: "hsl(var(--primary))",
              dotColor: "bg-primary",
            };
            const percentage = (stageItem.count / maxCount) * 100;

            return (
              <div key={stageItem.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-medium">
                    <span className={cn("h-2 w-2 rounded-full", info.dotColor)} />
                    <span className="text-foreground">{info.label}</span>
                  </div>
                  <span className="font-bold text-muted-foreground">{stageItem.count}</span>
                </div>
                <div className="h-2 w-full bg-muted/40 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: info.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
