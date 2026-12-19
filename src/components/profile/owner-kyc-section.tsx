"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createVerification,
  getMyVerification,
  requestVerificationUploadUrls,
  verificationAction,
  type CreateVerificationInput,
  type UploadFileRequest,
  type UserMe,
} from "@/lib/api";
import { friendlyMessage, isApiError } from "@/lib/api/errors";
import { formatDate, formatDocType } from "@/lib/api/format";
import { useAuth } from "@/lib/auth/auth-provider";
import { StatusChip } from "@/components/handbill/status-chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RiErrorWarningLine, RiShieldCheckLine } from "@remixicon/react";

type DocType = CreateVerificationInput["docType"];
type AllowedDocMime = UploadFileRequest["contentType"];
type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

const MAX_KYC_FILE_BYTES = 5 * 1024 * 1024;
const DOC_MIMES: AllowedDocMime[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const SELFIE_MIMES: AllowedImageMime[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function normalizeMime(file: File): AllowedDocMime | null {
  if (DOC_MIMES.includes(file.type as AllowedDocMime)) {
    return file.type as AllowedDocMime;
  }
  const name = file.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".pdf")) return "application/pdf";
  return null;
}

export interface OwnerKycSectionProps {
  me: UserMe;
  variant?: "profile-row" | "banner";
}

export function OwnerKycSection({
  me,
  variant = "profile-row",
}: OwnerKycSectionProps) {
  const queryClient = useQueryClient();
  const { refreshMe } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [docType, setDocType] = useState<DocType>("aadhaar_masked");
  const [legalName, setLegalName] = useState(me.displayName || "");
  const [docLast4, setDocLast4] = useState("");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: latestRequest } = useQuery({
    queryKey: ["verification", "me"],
    queryFn: async () => {
      try {
        return await getMyVerification();
      } catch (err) {
        if (isApiError(err) && err.status === 404) {
          return null;
        }
        throw err;
      }
    },
    enabled: me.role === "owner",
    retry: false,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => verificationAction(id, "cancel"),
    onSuccess: async (res) => {
      if (res.refreshToken) {
        await refreshMe();
      }
      await queryClient.invalidateQueries({ queryKey: ["verification", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["users", "me"] });
      toast.success("Verification request cancelled");
    },
    onError: (err) => {
      toast.error(friendlyMessage(err));
    },
  });

  const effectiveStatus =
    me.kycStatus === "approved"
      ? "approved"
      : latestRequest?.status || me.kycStatus || "none";

  const canStartOrResubmit =
    effectiveStatus === "none" ||
    effectiveStatus === "draft" ||
    effectiveStatus === "rejected" ||
    effectiveStatus === "cancelled";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = legalName.trim();
    const trimmedLast4 = docLast4.trim();

    if (trimmedName.length < 2) {
      setFormError("Enter your full legal name as printed on the ID.");
      return;
    }

    if (docType === "aadhaar_masked" && !/^\d{4}$/.test(trimmedLast4)) {
      setFormError("Enter the last 4 digits of your masked Aadhaar.");
      return;
    }
    if (trimmedLast4.length !== 4) {
      setFormError("Enter the last 4 characters of your document number.");
      return;
    }

    if (!frontFile || !selfieFile) {
      setFormError("Upload both the front of your ID and a clear selfie.");
      return;
    }

    const frontMime = normalizeMime(frontFile);
    const selfieMime = normalizeMime(selfieFile);
    const backMime = backFile ? normalizeMime(backFile) : null;

    if (!frontMime) {
      setFormError("Front document must be JPEG, PNG, WebP, or PDF.");
      return;
    }
    if (!selfieMime || !SELFIE_MIMES.includes(selfieMime as AllowedImageMime)) {
      setFormError("Selfie must be an image file (JPEG, PNG, or WebP).");
      return;
    }
    if (backFile && !backMime) {
      setFormError("Back document must be JPEG, PNG, WebP, or PDF.");
      return;
    }

    for (const file of [frontFile, backFile, selfieFile].filter(
      Boolean
    ) as File[]) {
      if (file.size > MAX_KYC_FILE_BYTES) {
        setFormError(`${file.name} exceeds the 5 MB file limit.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await createVerification({
        docType,
        legalName: trimmedName,
        docNumberLast4: trimmedLast4,
      });

      const uploadDescriptors: UploadFileRequest[] = [
          {
            kind: "front",
            contentType: frontMime,
            sizeBytes: frontFile.size,
          },
          {
            kind: "selfie",
            contentType: selfieMime as AllowedImageMime,
            sizeBytes: selfieFile.size,
          },
        ];

      if (backFile && backMime) {
        uploadDescriptors.push({
          kind: "back",
          contentType: backMime,
          sizeBytes: backFile.size,
        });
      }

      const { uploads } = await requestVerificationUploadUrls(created.id, {
        files: uploadDescriptors,
      });

      const fileByKind: Record<string, File> = {
        front: frontFile,
        selfie: selfieFile,
        ...(backFile ? { back: backFile } : {}),
      };

      await Promise.all(
        uploads.map(async (slot) => {
          const targetFile = fileByKind[slot.kind];
          if (!targetFile) return;
          const res = await fetch(slot.uploadUrl, {
            method: slot.method,
            headers: slot.headers,
            body: targetFile,
          });
          if (!res.ok) {
            throw new Error(`Upload failed for ${slot.kind} (${res.status}).`);
          }
        })
      );

      const actionRes = await verificationAction(created.id, "submit");
      if (actionRes.refreshToken) {
        await refreshMe();
      }
      await queryClient.invalidateQueries({ queryKey: ["verification", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["users", "me"] });
      toast.success("KYC documents submitted for review");
      setDialogOpen(false);
    } catch (err) {
      setFormError(friendlyMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const renderStatusChip = () => {
    if (effectiveStatus === "approved") {
      return <StatusChip status="approved" label="Approved" />;
    }
    if (effectiveStatus === "submitted" || effectiveStatus === "pending") {
      return <StatusChip status="pending" label="In review" />;
    }
    if (effectiveStatus === "rejected") {
      return <StatusChip status="rejected" label="Rejected" />;
    }
    if (effectiveStatus === "draft") {
      return <StatusChip status="draft" label="Draft" />;
    }
    return <StatusChip status="pending" tone="marigold" label="Not started" />;
  };

  const kycDialog = (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-lead">
            Owner identity verification (KYC)
          </DialogTitle>
          <DialogDescription>
            Required before creating or publishing property listings. Masked
            Aadhaar only — full Aadhaar numbers are never accepted.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-caption text-ink"
            >
              <RiErrorWarningLine
                className="size-4 text-destructive shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="kyc-doc-type" className="text-caption font-medium text-ink">
              Document type
            </Label>
            <select
              id="kyc-doc-type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocType)}
              className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
            >
              <option value="aadhaar_masked">Masked Aadhaar (UIDAI)</option>
              <option value="pan">PAN card</option>
              <option value="passport">Passport</option>
              <option value="driving_licence">Driving licence</option>
              <option value="voter_id">Voter ID</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="kyc-legal-name" className="text-caption font-medium text-ink">
                Full legal name (as on ID)
              </Label>
              <Input
                id="kyc-legal-name"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                required
                placeholder="Ramesh Kumar Sharma"
                className="border-control-border text-caption"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="kyc-last4" className="text-caption font-medium text-ink">
                Last 4 characters
              </Label>
              <Input
                id="kyc-last4"
                value={docLast4}
                onChange={(e) => setDocLast4(e.target.value.slice(0, 4))}
                maxLength={4}
                required
                placeholder="4321"
                className="border-control-border text-caption"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kyc-front" className="text-caption font-medium text-ink">
              ID front (JPEG, PNG, WebP, or PDF, max 5 MB)
            </Label>
            <Input
              id="kyc-front"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              required
              onChange={(e) => setFrontFile(e.target.files?.[0] ?? null)}
              className="border-control-border text-caption"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kyc-back" className="text-caption font-medium text-ink">
              ID back (optional, max 5 MB)
            </Label>
            <Input
              id="kyc-back"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setBackFile(e.target.files?.[0] ?? null)}
              className="border-control-border text-caption"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kyc-selfie" className="text-caption font-medium text-ink">
              Selfie photo (JPEG, PNG, or WebP, max 5 MB)
            </Label>
            <Input
              id="kyc-selfie"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => setSelfieFile(e.target.files?.[0] ?? null)}
              className="border-control-border text-caption"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Uploading & submitting..." : "Submit for verification"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  if (variant === "banner") {
    if (effectiveStatus === "approved") {
      return null;
    }

    return (
      <>
        <div
          role="region"
          aria-label="Owner verification status"
          className="rounded-sm border border-[var(--marigold-border)] bg-marigold p-4 sm:p-5 text-[var(--marigold-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <RiShieldCheckLine className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-body">
                  {effectiveStatus === "submitted" || effectiveStatus === "pending"
                    ? "Your owner KYC verification is under review"
                    : effectiveStatus === "rejected"
                      ? "Owner KYC verification needs attention"
                      : "Verify your owner identity to publish rooms"}
                </p>
                {renderStatusChip()}
              </div>
              <p className="text-caption opacity-95">
                {effectiveStatus === "submitted" || effectiveStatus === "pending"
                  ? "We are reviewing your uploaded documents. Listing creation unlocks automatically once approved."
                  : effectiveStatus === "rejected" && latestRequest?.rejectionNote
                    ? `Feedback: ${latestRequest.rejectionNote}`
                    : "Submit a masked Aadhaar, PAN, or passport plus a quick selfie to list properties."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canStartOrResubmit && (
              <Button
                type="button"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="bg-ballpoint text-ballpoint-foreground hover:opacity-95"
              >
                {effectiveStatus === "rejected"
                  ? "Resubmit KYC"
                  : effectiveStatus === "draft"
                    ? "Complete KYC"
                    : "Verify identity"}
              </Button>
            )}
            {(effectiveStatus === "submitted" || effectiveStatus === "draft") &&
              latestRequest?.id && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate(latestRequest.id)}
                  className="border-current/40 text-inherit bg-transparent hover:bg-current/10"
                >
                  Withdraw
                </Button>
              )}
          </div>
        </div>
        {kycDialog}
      </>
    );
  }

  return (
    <>
      <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-body font-medium text-ink">Owner KYC</p>
          <p className="text-caption text-muted-ink">
            Identity proof required to create and submit room listings.
          </p>
          {latestRequest && effectiveStatus !== "approved" && (
            <p className="text-xs text-muted-ink">
              Latest submission: {formatDocType(latestRequest.docType)} ending in{" "}
              {latestRequest.docNumberLast4}
              {latestRequest.submittedAt
                ? ` · Submitted ${formatDate(latestRequest.submittedAt)}`
                : ""}
              {latestRequest.rejectionNote
                ? ` · Note: ${latestRequest.rejectionNote}`
                : ""}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {renderStatusChip()}
          {canStartOrResubmit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDialogOpen(true)}
            >
              {effectiveStatus === "rejected"
                ? "Resubmit KYC"
                : effectiveStatus === "draft"
                  ? "Continue KYC"
                  : "Verify KYC"}
            </Button>
          )}
          {(effectiveStatus === "submitted" || effectiveStatus === "draft") &&
            latestRequest?.id && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(latestRequest.id)}
              >
                {cancelMutation.isPending ? "Withdrawing..." : "Withdraw"}
              </Button>
            )}
        </div>
      </div>
      {kycDialog}
    </>
  );
}
