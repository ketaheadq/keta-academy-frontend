import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/** Work the routes leave for after the response; `finish` runs it. */
const later: (() => unknown)[] = [];
const writeComment = vi.hoisted(() => vi.fn());
vi.mock("next/server", async (original) => ({
	...(await original<object>()),
	after: (work: () => unknown) => later.push(work),
}));
vi.mock("./ai", () => ({ writeComment }));
vi.mock("./notify", () => ({ notifyTeam: vi.fn() }));

/** Runs only against a database on this computer: `TEST_DATABASE_URL`, with schema.sql loaded. */
const url = process.env.TEST_DATABASE_URL;
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url as string).hostname);
if (url && !local) throw new Error("TEST_DATABASE_URL must be a database on this computer");

describe.skipIf(!local)("exam → report", () => {
	const slug = `test-rapor-${Date.now()}`;
	let sql: ReturnType<typeof import("@/server/db").db>;
	let service: typeof import("./service");
	let examId = 0;

	const finish = async () => {
		for (const work of later.splice(0)) await work();
	};
	const solve = async (answered: number, oturumId: string) => {
		const { POST } = await import("@/app/api/denemeler/[slug]/sonuc/route");
		const cevaplar = Object.fromEntries(Array.from({ length: answered }, (_, i) => [i, "B"]));
		const response = await POST(
			new Request("http://localhost/", {
				method: "POST",
				body: JSON.stringify({ cevaplar, oturumId, kaynak: "test" }),
			}),
			{ params: Promise.resolve({ slug }) },
		);
		expect(response.status).toBe(200);
		return (await response.json()).data;
	};
	const openPdf = async (key: string) => {
		const { GET } = await import("@/app/api/raporlar/[key]/pdf/route");
		return GET(new Request("http://localhost/"), { params: Promise.resolve({ key }) });
	};

	beforeAll(async () => {
		vi.stubEnv("DATABASE_URL", url);
		sql = (await import("@/server/db")).db();
		service = await import("./service");
		const sorular = Array.from({ length: 6 }, (_, i) => ({
			id: i + 1,
			metin: [{ type: "paragraph", children: [{ type: "text", text: `Soru ${i + 1}` }] }],
			secenekler: ["1", "2", "3", "4"].map((metin) => ({ metin })),
			dogruSecenek: "A",
			cozum: [{ type: "paragraph", children: [{ type: "text", text: "Çözüm" }] }],
		}));
		const [exam] = await sql`insert into denemeler ${sql({
			baslik: "Test denemesi",
			slug,
			sorular: sql.json(sorular),
			published_at: new Date(),
		})} returning id`;
		examId = exam.id;
	});
	beforeEach(() => {
		later.length = 0;
		writeComment.mockReset().mockRejectedValue(new Error("no AI in tests"));
	});
	afterAll(async () => {
		if (!sql) return;
		await sql`delete from rapor_talepleri where sinav_sonucu_id in
			(select id from sinav_sonuclari where deneme_id = ${examId})`;
		await sql`delete from sinav_sonuclari where deneme_id = ${examId}`;
		await sql`delete from denemeler where id = ${examId}`;
		await sql.end();
	});

	it("opens the report without a phone number", async () => {
		const result = await solve(6, "bir");
		expect(result).toMatchObject({ yanlis: 6, net: -2 });
		expect(result.cozumler).toHaveLength(6);
		expect((await openPdf(result.sonucAnahtari)).status).toBe(409);

		await finish();
		const pdf = await openPdf(result.sonucAnahtari);
		expect(pdf.status).toBe(200);
		expect(
			Buffer.from(await pdf.arrayBuffer())
				.subarray(0, 5)
				.toString(),
		).toBe("%PDF-");
		const [{ n }] = await sql`select count(*)::int as n from rapor_talepleri t
			join sinav_sonuclari s on s.id = t.sinav_sonucu_id where s.deneme_id = ${examId}`;
		expect(n).toBe(0);
	});

	it("opens without comments when the report was never prepared", async () => {
		const { sonucAnahtari } = await solve(6, "iki");
		later.length = 0;
		await sql`update sinav_sonuclari set created_at = now() - interval '3 minutes'
			where sonuc_anahtari = ${sonucAnahtari}`;
		expect((await openPdf(sonucAnahtari)).status).toBe(200);
	});

	it("asks for an AI comment within the limits only", async () => {
		await solve(4, "az-cevap");
		await finish();
		expect(writeComment).not.toHaveBeenCalled();

		writeComment.mockResolvedValue({ yorum: {}, provider: "test", model: "test" });
		for (let i = 0; i < 6; i++) {
			// Each sitting differs, or it counts as the same exam sent twice.
			await solve(6, "cok-deneme");
			await sql`update sinav_sonuclari set oturum_id = 'cok-deneme', cevaplar = '{}'
				where deneme_id = ${examId} and oturum_id = 'cok-deneme'`;
			await finish();
		}
		expect(writeComment).toHaveBeenCalledTimes(5);
	});

	it("takes a parent's number alone, and only with the privacy notice read", async () => {
		const { sonucAnahtari } = await solve(6, "veli");
		await finish();
		const { POST } = await import("@/app/api/raporlar/[key]/veli/route");
		const send = (input: object) =>
			POST(new Request("http://localhost/", { method: "POST", body: JSON.stringify(input) }), {
				params: Promise.resolve({ key: sonucAnahtari }),
			});
		const telefon = `0532${String(Date.now()).slice(-7)}`;
		expect((await send({ telefon, aramaIzni: true })).status).toBe(400);
		expect((await send({ telefon, aramaIzni: true, raporIzni: true })).status).toBe(200);
		const [talep] = await sql`select t.* from rapor_talepleri t
			join sinav_sonuclari s on s.id = t.sinav_sonucu_id
			where s.sonuc_anahtari = ${sonucAnahtari}`;
		expect(talep).toMatchObject({
			ad_soyad: null,
			yakinlik: "Veli",
			durum: "Aranacak",
			pazarlama_izni: false,
		});
		// Both links open the same report.
		expect((await openPdf(talep.rapor_anahtari)).status).toBe(200);
		expect(await service.findReport("yok")).toBeNull();
	});
});
