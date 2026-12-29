"use client";

import { useSyncExternalStore } from "react";
import {
	getPendingNavigation,
	getServerPendingNavigation,
	subscribeNavigation,
} from "@/lib/pending-navigation";

/** The navigation being waited for, or null while nothing is (or it has only just started). */
export const usePendingNavigation = () =>
	useSyncExternalStore(subscribeNavigation, getPendingNavigation, getServerPendingNavigation);
