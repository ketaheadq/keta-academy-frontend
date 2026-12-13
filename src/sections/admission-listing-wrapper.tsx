"use client";

import AdmissionScoreCard from "@/components/shared/cards/admission-score-card";
import type { CmsAdmissionScore } from "@/lib/cms";
import DynamicListing from "./dynamic-listing";

interface AdmissionListingProps {
	admissionScores: CmsAdmissionScore[];
	title: React.ReactNode;
}

export default function AdmissionListing({
	admissionScores,
	title,
}: Readonly<AdmissionListingProps>) {
	return (
		<DynamicListing
			items={admissionScores}
			title={title}
			renderItem={(admissionScore) => (
				<AdmissionScoreCard
					key={admissionScore.id}
					admissionScore={admissionScore}
					showRelatedData={true}
				/>
			)}
			maxItems={3}
			gridColumns={{ md: 2, lg: 3 }}
		/>
	);
}
