"use client";

import { createContext, useContext, useState, useCallback } from "react";
import { ClaimSuccessModal } from "./ClaimSuccessModal";

export interface ClaimSuccessData {
  amount: string;
  asset: string;
  protocol: string;
  address: string;
  txHash?: `0x${string}`;
}

interface ClaimSuccessContextType {
  showSuccess: (data: ClaimSuccessData) => void;
}

const ClaimSuccessContext = createContext<ClaimSuccessContextType>({
  showSuccess: () => {},
});

export function ClaimSuccessProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<ClaimSuccessData | null>(null);

  const showSuccess = useCallback((d: ClaimSuccessData) => setData(d), []);
  const handleClose = useCallback(() => setData(null), []);

  return (
    <ClaimSuccessContext.Provider value={{ showSuccess }}>
      {children}
      {data && <ClaimSuccessModal data={data} onClose={handleClose} />}
    </ClaimSuccessContext.Provider>
  );
}

export const useClaimSuccess = () => useContext(ClaimSuccessContext);
