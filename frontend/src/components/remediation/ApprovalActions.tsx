import { useState } from 'react'
import { CheckCircle, XCircle, MessageSquare, AlertTriangle } from 'lucide-react'
import { Button } from '../../components/ui'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Badge } from '../../components/ui'

interface ApprovalActionsProps {
  remediationId: string
  currentStatus: 'AWAITING_HUMAN' | 'APPROVED' | 'REJECTED' | 'BLOCKED'
  validationStatus: string
  onApprove: (remediationId: string, comment: string) => Promise<void>
  onReject: (remediationId: string, comment: string) => Promise<void>
  disabled?: boolean
}

export function ApprovalActions({
  remediationId,
  currentStatus,
  validationStatus,
  onApprove,
  onReject,
  disabled = false,
}: ApprovalActionsProps) {
  const [showApproveDialog, setShowApproveDialog] = useState(false)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [approveComment, setApproveComment] = useState('')
  const [rejectComment, setRejectComment] = useState('')
  const [approving, setApproving] = useState(false)
  const [rejecting, setRejecting] = useState(false)

  const isBlocked = validationStatus === 'BLOCKED_DESTRUCTIVE'

  const handleApprove = async () => {
    setApproving(true)
    try {
      await onApprove(remediationId, approveComment)
      setShowApproveDialog(false)
      setApproveComment('')
    } catch (error) {
      console.error('Approve failed:', error)
    } finally {
      setApproving(false)
    }
  }

  const handleReject = async () => {
    setRejecting(true)
    try {
      await onReject(remediationId, rejectComment)
      setShowRejectDialog(false)
      setRejectComment('')
    } catch (error) {
      console.error('Reject failed:', error)
    } finally {
      setRejecting(false)
    }
  }

  if (currentStatus === 'APPROVED') {
    return (
      <div className="flex items-center gap-3">
        <Badge variant="success" className="gap-1.5">
          <CheckCircle className="w-3.5 h-3.5" />
          Approved
        </Badge>
      </div>
    )
  }

  if (currentStatus === 'REJECTED') {
    return (
      <div className="flex items-center gap-3">
        <Badge variant="danger" className="gap-1.5">
          <XCircle className="w-3.5 h-3.5" />
          Rejected
        </Badge>
      </div>
    )
  }

  if (currentStatus === 'BLOCKED') {
    return (
      <div className="flex flex-col gap-2">
        <Badge variant="warning" className="gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" />
          Blocked by Guardrails
        </Badge>
        <p className="text-xs text-surface-400">
          This remediation was blocked by the stateful anti-destruction guardrails.
          Approval is not permitted for destructive changes.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Badge variant="warning" className="gap-1.5 flex-1">
          <MessageSquare className="w-3.5 h-3.5" />
          Awaiting Human Approval
        </Badge>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowRejectDialog(true)}
          disabled={disabled}
          leftIcon={<XCircle className="w-3.5 h-3.5" />}
        >
          Reject
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowApproveDialog(true)}
          disabled={disabled || isBlocked}
          leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
        >
          Approve
        </Button>
      </div>

      {isBlocked && (
        <p className="text-xs text-amber-400 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          Approval disabled: destructive change blocked by guardrails
        </p>
      )}

      {/* Approve Dialog */}
      <ConfirmDialog
        isOpen={showApproveDialog}
        onClose={() => setShowApproveDialog(false)}
        onConfirm={handleApprove}
        title="Approve Remediation"
        message="Are you sure you want to approve this remediation? This will mark the patch as approved for deployment."
        confirmText="Approve"
        cancelText="Cancel"
        variant="primary"
        loading={approving}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-surface-200 mb-1">
              Approval Comment (required)
            </label>
            <textarea
              value={approveComment}
              onChange={(e) => setApproveComment(e.target.value)}
              placeholder="Enter your approval rationale..."
              className="input min-h-[80px]"
              required
            />
          </div>
        </div>
      </ConfirmDialog>

      {/* Reject Dialog */}
      <ConfirmDialog
        isOpen={showRejectDialog}
        onClose={() => setShowRejectDialog(false)}
        onConfirm={handleReject}
        title="Reject Remediation"
        message="Are you sure you want to reject this remediation? The patch will be marked as rejected and will not be deployed."
        confirmText="Reject"
        cancelText="Cancel"
        variant="danger"
        loading={rejecting}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-surface-200 mb-1">
              Rejection Comment (required)
            </label>
            <textarea
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              placeholder="Enter rejection rationale..."
              className="input min-h-[80px]"
              required
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}