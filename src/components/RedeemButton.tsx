"use client";

import { useState } from "react";
import { RedeemDialog } from "./RedeemDialog";

export function RedeemButton({ available }: { available: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        Redeem points
      </button>
      {open ? <RedeemDialog available={available} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
