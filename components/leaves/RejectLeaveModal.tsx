"use client";

import { LEAVE_TYPE_META, LeaveRequest } from "@/types/leaves.types";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";

interface RejectLeaveModalProps {
  leave: LeaveRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (comment?: string) => void | Promise<void>;
  isRejecting?: boolean;
}

export function RejectLeaveModal({
  leave,
  open,
  onOpenChange,
  onConfirm,
  isRejecting,
}: RejectLeaveModalProps) {
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (open) setComment("");
  }, [open, leave?.leaveRequestId]);

  const handleConfirm = async () => {
    await onConfirm(comment.trim() || undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rechazar ausencia aprobada</DialogTitle>
          <DialogDescription>
            {leave && (
              <>
                {LEAVE_TYPE_META[leave.type].label} ·{" "}
                {new Date(leave.startDate).toLocaleDateString("es-CO", {
                  day: "numeric",
                  month: "short",
                })}{" "}
                –{" "}
                {new Date(leave.endDate).toLocaleDateString("es-CO", {
                  day: "numeric",
                  month: "short",
                })}
              </>
            )}
            <br />
            Pasará a estado <strong>Rechazado</strong>. El colaborador verá el
            motivo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label htmlFor="reject-comment" className="text-sm font-medium">
            Motivo del rechazo (opcional)
          </label>
          <Textarea
            id="reject-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Explica brevemente por qué se rechaza..."
            maxLength={500}
            rows={3}
            disabled={isRejecting}
          />
          <p className="text-xs text-muted-foreground text-rigth">
            {comment.length}/500
          </p>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isRejecting}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isRejecting}
          >
            {isRejecting ? "Rechazando..." : "Rechazar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
