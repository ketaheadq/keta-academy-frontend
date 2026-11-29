"use client";

import { AlertTriangle, Settings, Shield } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface PermissionWarningProps {
	contentType: string;
	endpoint?: string;
}

export default function PermissionWarning({
	contentType,
	endpoint,
}: Readonly<PermissionWarningProps>) {
	return (
		<div className="mx-auto max-w-2xl">
			<Alert className="border-destructive/30 bg-destructive/5">
				<AlertTriangle className="text-destructive h-4 w-4" />
				<AlertTitle className="text-destructive">İçerik yüklenemedi</AlertTitle>
				<AlertDescription className="text-muted-foreground space-y-3">
					<p>
						<strong>{contentType}</strong> içeriği yüklenemiyor. Bu sorun genellikle Strapi yönetim
						panelinde gerekli izinlerin ayarlanmamış olmasından kaynaklanır.
					</p>

					<div className="border-border bg-card rounded-xl border p-4">
						<h4 className="mb-2 flex items-center font-semibold">
							<Settings className="mr-2 h-4 w-4" />
							Çözüm Adımları:
						</h4>
						<ol className="list-inside list-decimal space-y-1 text-sm">
							<li>Strapi yönetim paneline giriş yapın</li>
							<li>
								<Badge variant="outline">Settings → Roles → Public</Badge> bölümüne gidin
							</li>
							<li>
								<strong>{contentType}</strong> koleksiyonu için <Badge>find</Badge> iznini
								etkinleştirin
							</li>
							<li>Değişiklikleri kaydedin ve sayfayı yeniden yükleyin</li>
						</ol>
					</div>

					{endpoint && (
						<div className="bg-secondary text-muted-foreground rounded-lg p-3 font-mono text-xs">
							<strong>Endpoint:</strong> <code className="bg-card rounded px-1">{endpoint}</code>
						</div>
					)}

					<p className="text-sm">
						<Shield className="mr-1 inline h-4 w-4" />
						Bu mesaj yalnızca geliştirme aşamasında görüntülenir.
					</p>
				</AlertDescription>
			</Alert>
		</div>
	);
}
