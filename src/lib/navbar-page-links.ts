interface Ipages {
	id: string;
	href: string;
	displayName: string;
}

export const pages: Ipages[] = [
	{
		displayName: "Dersler",
		href: "/kurslar",
		id: "dersler",
	},
	{
		displayName: "Denemeler",
		href: "/deneme-sinavlari",
		id: "denemeler",
	},
	{
		displayName: "Grup Dersleri",
		href: "/programlar",
		id: "programlar",
	},
	{
		displayName: "Özel Ders",
		href: "/ozel-ders",
		id: "ozel-ders",
	},
];
