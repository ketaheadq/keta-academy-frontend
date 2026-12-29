import { LoadingRegion, ParentReportSkeleton } from "@/components/shared/loading-skeletons";

export default function Loading() {
	return (
		<LoadingRegion label="Rapor yükleniyor">
			<ParentReportSkeleton />
		</LoadingRegion>
	);
}
