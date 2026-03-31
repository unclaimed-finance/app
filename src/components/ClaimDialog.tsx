"use client";

import { useState, useEffect, useCallback } from "react";
import { getAddress } from "viem";
import { useSendTransaction, useWaitForTransactionReceipt, useAccount, useReadContract } from "wagmi";
import { type ClaimTx } from "@/config/claim-routes";
import { ERC20_ABI } from "@/lib/abis";
import { ActionButton } from "./ActionButton";

// ─── StepAction ──────────────────────────────────────────

interface StepActionProps {
  tx: ClaimTx;
  stepIndex: number;
  totalSteps: number;
  chainId: number;
  onComplete: () => void;
  isActive: boolean;
}

function StepAction({ tx, stepIndex, totalSteps, chainId, onComplete, isActive }: StepActionProps) {
  const { sendTransaction, data: txHash, isPending, error, reset } = useSendTransaction();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash: txHash });
  const { address: userAddress } = useAccount();

  // Check allowance for approve steps (auto-skip if sufficient)
  const hasApproveCheck = !!tx.approveCheck;
  const { data: allowance } = useReadContract({
    address: hasApproveCheck ? getAddress(tx.approveCheck!.token) : undefined,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: hasApproveCheck && userAddress ? [userAddress, getAddress(tx.approveCheck!.spender)] : undefined,
    query: { enabled: hasApproveCheck && isActive && !!userAddress },
  });

  // Auto-skip if allowance already sufficient
  useEffect(() => {
    if (hasApproveCheck && isActive && allowance !== undefined && tx.approveCheck) {
      if (allowance >= tx.approveCheck.amount) {
        const t = setTimeout(onComplete, 300);
        return () => clearTimeout(t);
      }
    }
  }, [hasApproveCheck, isActive, allowance, tx.approveCheck, onComplete]);

  const errorMessage = error
    ? "shortMessage" in error
      ? String((error as { shortMessage: unknown }).shortMessage)
      : "message" in error
        ? String((error as { message: unknown }).message)
        : "Transaction failed"
    : null;

  useEffect(() => {
    if (isConfirmed) {
      const t = setTimeout(onComplete, 600);
      return () => clearTimeout(t);
    }
  }, [isConfirmed, onComplete]);

  useEffect(() => {
    return reset;
  }, [reset]);

  const handleClick = () => {
    if (!isActive) return;
    sendTransaction({
      chainId,
      to: getAddress(tx.to),
      data: tx.data,
      value: tx.value,
    });
  };

  const isCheckingAllowance = hasApproveCheck && isActive && allowance === undefined;

  return (
    <div className="px-4 py-3">
      {totalSteps > 1 && (
        <p className="mb-2 text-xs text-uf-muted">
          Step {stepIndex + 1} of {totalSteps}: {tx.label}
        </p>
      )}
      <ActionButton
        onClick={handleClick}
        label={isCheckingAllowance ? "Checking approval..." : tx.label}
        confirmedLabel={tx.confirmedLabel}
        isPending={isPending || isCheckingAllowance}
        isConfirming={isConfirming}
        isConfirmed={isConfirmed}
        error={errorMessage ? { message: errorMessage } : null}
        txHash={txHash}
        variant={stepIndex < totalSteps - 1 ? "primary" : "success"}
      />
    </div>
  );
}

// ─── ClaimDialog ──────────────────────────────────────────

interface ClaimDialogProps {
  isOpen: boolean;
  onClose: () => void;
  protocolName: string;
  txs: ClaimTx[];
  chainId: number;
}

export function ClaimDialog({ isOpen, onClose, protocolName, txs, chainId }: ClaimDialogProps) {
  if (!isOpen) return null;

  // Render inner component — remounts on each open, resetting state
  return (
    <ClaimDialogInner
      onClose={onClose}
      protocolName={protocolName}
      txs={txs}
      chainId={chainId}
    />
  );
}

function ClaimDialogInner({ onClose, protocolName, txs, chainId }: Omit<ClaimDialogProps, "isOpen">) {
  const [currentStep, setCurrentStep] = useState(0);
  const advance = useCallback(() => setCurrentStep((s) => s + 1), []);
  const handleClose = onClose;

  const allDone = currentStep >= txs.length;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={handleClose} />

      {/* Dialog */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
        <div
          className="mx-4 rounded-2xl border border-uf-border bg-uf-surface shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-uf-border px-4 py-3">
            <h3 className="text-sm font-semibold text-uf-text">Claim from {protocolName}</h3>
            <button onClick={handleClose} className="text-uf-muted hover:text-uf-text transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Steps */}
          <div className="divide-y divide-uf-border">
            {!allDone ? (
              txs.map((tx, i) => {
                const isCompleted = i < currentStep;
                const isActive = i === currentStep;

                if (isCompleted) {
                  return (
                    <div key={i} className="flex items-center gap-2 px-4 py-2.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-uf-success/20">
                        <svg className="w-3 h-3 text-uf-success" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </span>
                      <span className="text-sm text-uf-success">{tx.confirmedLabel}</span>
                    </div>
                  );
                }

                if (isActive) {
                  return (
                    <StepAction
                      key={i}
                      tx={tx}
                      stepIndex={i}
                      totalSteps={txs.length}
                      chainId={chainId}
                      onComplete={advance}
                      isActive={true}
                    />
                  );
                }

                return (
                  <div key={i} className="flex items-center gap-2 px-4 py-2.5 opacity-40">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-uf-border">
                      <span className="text-xs text-uf-muted">{i + 1}</span>
                    </span>
                    <span className="text-sm text-uf-muted">{tx.label}</span>
                  </div>
                );
              })
            ) : (
              <div className="px-4 py-6 text-center space-y-4">
                <div className="flex justify-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-uf-success/20">
                    <svg className="w-8 h-8 text-uf-success" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                </div>
                <div>
                  <p className="text-lg font-bold text-uf-success mb-1">Congratulations!</p>
                  <p className="text-sm text-uf-muted">Your funds will arrive shortly</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
