import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RightsRequest } from "./types";
import { rightsService } from "@/services/rightsService";
import { usersService } from "@/services/userSetupService";
import { handleApiError } from "@/lib/errorHandler";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

interface RightsInboxActionsProps {
  request: RightsRequest | null;
  action: "assign" | "note" | "escalate" | "archive" | null;
  onClose: () => void;
  onComplete: () => void;
}

export function RightsInboxActions({
  request,
  action,
  onClose,
  onComplete,
}: RightsInboxActionsProps) {
  const { toast } = useToast();
  const [assignee, setAssignee] = useState("");
  const [note, setNote] = useState("");
  const [escalationReason, setEscalationReason] = useState("");
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (action === "assign") {
      usersService.getAll().then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setUsers(list);
      }).catch(() => setUsers([]));
    }
  }, [action]);

  if (!request || !action) return null;

  const handleAssign = async () => {
    try {
      setLoading(true);
      await rightsService.assign(request.id, { assignedTo: assignee });
      toast({ title: "Assigned", description: `Request assigned to ${assignee}` });
      onComplete();
      onClose();
    } catch (err) {
      handleApiError(err, "Assigning request");
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    try {
      setLoading(true);
      await rightsService.addNote(request.id, { type: "NOTE_INTERNAL", content: note });
      toast({ title: "Note added" });
      onComplete();
      onClose();
    } catch (err) {
      handleApiError(err, "Adding note");
    } finally {
      setLoading(false);
    }
  };

  const handleEscalate = async () => {
    try {
      setLoading(true);
      await rightsService.escalate(request.id, {
        escalationReason: escalationReason || "Escalated from inbox",
        targetRole: "Manager",
      });
      toast({ title: "Escalated", description: "Request has been escalated" });
      onComplete();
      onClose();
    } catch (err) {
      handleApiError(err, "Escalating request");
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async () => {
    try {
      setLoading(true);
      await rightsService.archive(request.id);
      toast({ title: "Archived", description: "Request moved to archive" });
      onComplete();
      onClose();
    } catch (err) {
      handleApiError(err, "Archiving request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={!!action} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {action === "assign" && "Assign Request"}
            {action === "note" && "Add Note"}
            {action === "escalate" && "Escalate Request"}
            {action === "archive" && "Archive Request"}
          </DialogTitle>
          <DialogDescription>
            Case {request.caseNumber} — {request.requesterName}
          </DialogDescription>
        </DialogHeader>

        {action === "assign" && (
          <div className="space-y-2 py-2">
            <Label>Assignee</Label>
            {users.length > 0 ? (
              <Select value={assignee} onValueChange={setAssignee}>
                <SelectTrigger>
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.name}>
                      {u.name} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Textarea
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Enter assignee name"
                rows={1}
                className="min-h-[40px]"
              />
            )}
          </div>
        )}

        {action === "note" && (
          <div className="space-y-2 py-2">
            <Label>Internal Note</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} />
          </div>
        )}

        {action === "escalate" && (
          <div className="space-y-2 py-2">
            <Label>Escalation Reason</Label>
            <Textarea
              value={escalationReason}
              onChange={(e) => setEscalationReason(e.target.value)}
              placeholder="Why is this being escalated?"
              rows={3}
            />
          </div>
        )}

        {action === "archive" && (
          <p className="text-sm text-muted-foreground py-2">
            This will move the request to archive. It remains available for reference.
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            disabled={loading || (action === "assign" && !assignee.trim()) || (action === "note" && !note.trim())}
            onClick={() => {
              if (action === "assign") handleAssign();
              if (action === "note") handleAddNote();
              if (action === "escalate") handleEscalate();
              if (action === "archive") handleArchive();
            }}
          >
            {loading ? "Saving..." : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
