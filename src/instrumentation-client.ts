import { startNavigation } from "@/lib/pending-navigation";

/** Next.js calls this whenever an in-site navigation starts, from a link or from code. */
export const onRouterTransitionStart = startNavigation;
