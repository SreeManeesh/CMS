import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { consentService } from "@/services/consentService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatTemplateDate } from "@/lib/utils";
import { RotateCcw, Trash2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TRASH_RETENTION_DAYS = 30;

function daysUntilPurge(deletedAt?: string) {
  if (!deletedAt) return TRASH_RETENTION_DAYS;
  const deleted = new Date(deletedAt).getTime();
  const purgeAt = deleted + TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((purgeAt - Date.now()) / (24 * 60 * 60 * 1000)));
}

export function ConsentTrashList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["consent-templates-trash", search],
    queryFn: () => consentService.getTrashTemplates({ search }),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => consentService.restoreTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["consent-templates-trash"] });
      queryClient.invalidateQueries({ queryKey: ["consent-templates"] });
      toast({ title: "Template restored" });
    },
  });

  const purgeMutation = useMutation({
    mutationFn: (id: string) => consentService.purgeTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["consent-templates-trash"] });
      toast({ title: "Template permanently deleted" });
    },
  });

  const templates = data?.data || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-10"
            placeholder="Search trash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="dashboard-card p-0 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Template</TableHead>
              <TableHead>Deleted On</TableHead>
              <TableHead>Retention</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  Loading trash...
                </TableCell>
              </TableRow>
            ) : templates.length > 0 ? (
              templates.map((template) => (
                <TableRow key={template.id}>
                  <TableCell>
                    <p className="font-medium">{template.name}</p>
                    <p className="text-xs text-muted-foreground">{template.description}</p>
                  </TableCell>
                  <TableCell>{formatTemplateDate((template as any).deletedAt || template.updatedAt)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      Auto-delete in {daysUntilPurge((template as any).deletedAt || template.updatedAt)} days
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button size="sm" variant="outline" onClick={() => restoreMutation.mutate(template.id!)}>
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => purgeMutation.mutate(template.id!)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete Permanently
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  Trash is empty.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
