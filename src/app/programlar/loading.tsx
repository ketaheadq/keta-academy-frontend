import { ListingLoadingSkeleton } from "@/components/shared/loading-skeletons";

export default function Loading() {
	return <ListingLoadingSkeleton count={6} gridClassName="md:grid-cols-2 xl:grid-cols-3" />;
}
