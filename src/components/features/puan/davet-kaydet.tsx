"use client";

import { useEffect } from "react";
import { saveDavet } from "@/lib/davet";

/** Keeps the invitation's code in this browser until sign-up. */
export function DavetKaydet({ kod }: Readonly<{ kod: string }>) {
	useEffect(() => saveDavet(kod), [kod]);
	return null;
}
