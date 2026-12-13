import { redirect } from "next/navigation";
import { isAdmin } from "@/server/admin/session";
import { SignInForm } from "./sign-in-form";

export const dynamic = "force-dynamic";

export default async function AdminSignInPage({
	searchParams,
}: Readonly<{
	searchParams: Promise<{ next?: string }>;
}>) {
	if (await isAdmin()) redirect("/admin");
	const { next } = await searchParams;
	const configured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 8);
	return (
		<div className="flex min-h-full items-center justify-center p-4">
			<div className="bg-card w-full max-w-sm space-y-4 rounded-2xl border p-6 shadow-sm">
				<div>
					<p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
						KetaLearn
					</p>
					<h1 className="text-2xl font-semibold">Yönetim paneli</h1>
				</div>
				{configured ? (
					<SignInForm next={next ?? "/admin"} />
				) : (
					<p className="text-destructive text-sm">
						Panel kapalı: sunucuda ADMIN_PASSWORD (en az 8 karakter) tanımlı değil.
					</p>
				)}
			</div>
		</div>
	);
}
