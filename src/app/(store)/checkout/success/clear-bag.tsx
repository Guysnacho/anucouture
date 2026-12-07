"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart-store";

export function ClearBag() {
  useEffect(() => clearCart(), []);
  return null;
}
