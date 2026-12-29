import { LoadingRegion, SignInSkeleton } from "@/components/shared/loading-skeletons";

export default function Loading() {
	return (
		<LoadingRegion label="Giriş formu yükleniyor" className="py-2 sm:py-4 lg:py-6">
			<SignInSkeleton />
		</LoadingRegion>
	);
}
