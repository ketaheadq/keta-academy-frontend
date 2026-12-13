"use client";

import { Calculator } from "lucide-react";
import AdmissionScoreCard from "@/components/shared/cards/admission-score-card";
import DynamicGrid from "@/components/shared/grids/dynamic-grid";
import type { CmsAdmissionScore } from "@/lib/cms";

interface AdmissionGridProps {
	items: CmsAdmissionScore[];
	title?: string;
	showRelatedData?: boolean;
	itemsPerPage?: number;
	enablePagination?: boolean;
}

export default function AdmissionGrid({
	items,
	title = "Taban Puanlar",
	showRelatedData = false,
	itemsPerPage = 9,
	enablePagination,
}: Readonly<AdmissionGridProps>) {
	return (
		<DynamicGrid
			items={items}
			searchFields={["title"]}
			filterConfigs={[]}
			renderItem={(admissionScore: CmsAdmissionScore) => (
				<AdmissionScoreCard
					key={admissionScore.id}
					admissionScore={admissionScore}
					showRelatedData={showRelatedData}
				/>
			)}
			title={title}
			itemsPerPage={itemsPerPage}
			enablePagination={enablePagination}
			emptyStateConfig={{
				icon: <Calculator className="text-muted-foreground mx-auto mb-4 h-12 w-12" />,
				title: "Taban puan bulunamadı",
				description: "Filtreleri değiştirerek taban puanları bulabilirsiniz.",
			}}
		/>
	);
}
