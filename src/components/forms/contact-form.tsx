"use client";

import { CheckCircle, Send } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
	ContactApiError,
	ILETISIM_KATEGORILERI,
	type IletisimKategori,
	sendContactMessage,
	trackContactMessage,
} from "@/lib/contact";
import { getTrafficSource } from "@/lib/deneme-tracking";
import { useJWT } from "@/stores/auth-store";

type FormState = {
	kategori: IletisimKategori;
	adSoyad: string;
	eposta: string;
	telefon: string;
	konu: string;
	mesaj: string;
};

const EMPTY_FORM: FormState = {
	kategori: "genel",
	adSoyad: "",
	eposta: "",
	telefon: "",
	konu: "",
	mesaj: "",
};

export default function ContactForm() {
	const jwt = useJWT();
	const [formData, setFormData] = useState<FormState>(EMPTY_FORM);
	const [kvkkOnayi, setKvkkOnayi] = useState(false);
	const [website, setWebsite] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isSubmitted, setIsSubmitted] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const categoryId = useId();
	const nameId = useId();
	const emailId = useId();
	const phoneId = useId();
	const subjectId = useId();
	const messageId = useId();
	const websiteId = useId();

	const handleInputChange = (
		e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
	) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handleSubmit = async (e: React.SubmitEvent) => {
		e.preventDefault();
		setIsSubmitting(true);
		setError(null);
		try {
			await sendContactMessage(
				{ ...formData, kvkkOnayi, website, kaynak: getTrafficSource().kaynak },
				jwt,
			);
			trackContactMessage(formData.kategori);
			setIsSubmitted(true);
			setFormData(EMPTY_FORM);
			setKvkkOnayi(false);
		} catch (err) {
			setError(
				err instanceof ContactApiError ? err.message : "Bağlantı sorunu, lütfen tekrar deneyin.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Card className="bg-card border">
			<CardHeader className="pb-6">
				<CardTitle className="text-foreground text-2xl">Bize Mesaj Gönderin</CardTitle>
				<CardDescription className="text-base">
					Formu doldurarak bizimle iletişime geçebilirsiniz. En kısa sürede size dönüş yapacağız.
				</CardDescription>
			</CardHeader>
			<CardContent>
				{isSubmitted ? (
					<div className="py-12 text-center">
						<div className="bg-primary/10 mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full">
							<CheckCircle className="text-primary h-10 w-10" />
						</div>
						<h3 className="text-foreground mb-2 text-2xl font-semibold">Mesajınız Gönderildi!</h3>
						<p className="text-muted-foreground mb-4">
							Teşekkür ederiz. En kısa sürede size dönüş yapacağız.
						</p>
						<Badge variant="secondary" className="bg-primary/10 text-primary">
							24 saat içinde yanıt vereceğiz
						</Badge>
						<div className="mt-6">
							<Button variant="outline" onClick={() => setIsSubmitted(false)}>
								Yeni mesaj yaz
							</Button>
						</div>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="relative space-y-6">
						{/* Category Selection */}
						<div>
							<label
								htmlFor={categoryId}
								className="text-muted-foreground mb-2 block text-sm font-medium"
							>
								Konu Kategorisi
							</label>
							<select
								id={categoryId}
								name="kategori"
								value={formData.kategori}
								onChange={handleInputChange}
								className="border-input bg-card focus:ring-ring/50 h-11 w-full rounded-lg border px-3.5 transition-all focus:ring-[3px] focus:outline-none"
								required
							>
								{ILETISIM_KATEGORILERI.map((kategori) => (
									<option key={kategori.value} value={kategori.value}>
										{kategori.label}
									</option>
								))}
							</select>
						</div>

						<div className="grid gap-6 md:grid-cols-2">
							{/* Name */}
							<div>
								<label
									htmlFor={nameId}
									className="text-muted-foreground mb-2 block text-sm font-medium"
								>
									Ad Soyad *
								</label>
								<Input
									id={nameId}
									type="text"
									name="adSoyad"
									value={formData.adSoyad}
									autoComplete="name"
									maxLength={100}
									onChange={handleInputChange}
									placeholder="Adınızı ve soyadınızı girin"
									className="h-12"
									required
								/>
							</div>

							{/* Email */}
							<div>
								<label
									htmlFor={emailId}
									className="text-muted-foreground mb-2 block text-sm font-medium"
								>
									E-posta *
								</label>
								<Input
									id={emailId}
									type="email"
									name="eposta"
									value={formData.eposta}
									autoComplete="email"
									onChange={handleInputChange}
									placeholder="E-posta adresinizi girin"
									className="h-12"
									required
								/>
							</div>
						</div>

						<div className="grid gap-6 md:grid-cols-2">
							{/* Phone */}
							<div>
								<label
									htmlFor={phoneId}
									className="text-muted-foreground mb-2 block text-sm font-medium"
								>
									Telefon
								</label>
								<Input
									id={phoneId}
									type="tel"
									name="telefon"
									value={formData.telefon}
									autoComplete="tel"
									onChange={handleInputChange}
									placeholder="Telefon numaranızı girin"
									className="h-12"
								/>
							</div>

							{/* Subject */}
							<div>
								<label
									htmlFor={subjectId}
									className="text-muted-foreground mb-2 block text-sm font-medium"
								>
									Konu *
								</label>
								<Input
									id={subjectId}
									type="text"
									name="konu"
									value={formData.konu}
									maxLength={150}
									onChange={handleInputChange}
									placeholder="Mesajınızın konusunu girin"
									className="h-12"
									required
								/>
							</div>
						</div>

						{/* Message */}
						<div>
							<label
								htmlFor={messageId}
								className="text-muted-foreground mb-2 block text-sm font-medium"
							>
								Mesaj *
							</label>
							<Textarea
								id={messageId}
								name="mesaj"
								value={formData.mesaj}
								minLength={10}
								maxLength={5000}
								onChange={handleInputChange}
								placeholder="Mesajınızı detaylı olarak yazın..."
								rows={6}
								className="resize-none"
								required
							/>
						</div>

						{/* Honeypot: hidden from people, filled in by form bots. */}
						<div aria-hidden="true" className="absolute -left-[9999px] size-0 overflow-hidden">
							<label htmlFor={websiteId}>Web siteniz</label>
							<input
								id={websiteId}
								name="website"
								type="text"
								tabIndex={-1}
								autoComplete="off"
								value={website}
								onChange={(e) => setWebsite(e.target.value)}
							/>
						</div>

						<label className="flex items-start gap-2 text-sm">
							<input
								type="checkbox"
								required
								checked={kvkkOnayi}
								onChange={(e) => setKvkkOnayi(e.target.checked)}
								className="accent-primary mt-1 size-4 shrink-0"
							/>
							<span>
								Mesajım için paylaştığım bilgilerin işlenmesine ilişkin{" "}
								<Link
									href="/gizlilik-politikasi"
									target="_blank"
									className="text-primary underline"
								>
									KVKK aydınlatma metnini
								</Link>{" "}
								okudum ve anladım.
							</span>
						</label>

						{error && (
							<p role="alert" className="text-destructive text-sm">
								{error}
							</p>
						)}

						{/* Submit Button */}
						<div className="pt-2">
							<Button type="submit" disabled={isSubmitting} className="h-12 w-full text-base">
								{isSubmitting ? (
									<div className="flex items-center gap-2">
										<div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
										<span>Gönderiliyor...</span>
									</div>
								) : (
									<div className="flex items-center gap-2">
										<Send className="h-5 w-5" />
										<span>Mesajı Gönder</span>
									</div>
								)}
							</Button>
						</div>
					</form>
				)}
			</CardContent>
		</Card>
	);
}
