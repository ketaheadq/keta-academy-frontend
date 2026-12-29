import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: vi.fn() }));
vi.mock("@/server/deneme/notify", () => ({ notifyTeam: vi.fn() }));

/** Runs only against a database on this computer: `TEST_DATABASE_URL`, with schema.sql loaded. */
const url = process.env.TEST_DATABASE_URL;
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url as string).hostname);
if (url && !local) throw new Error("TEST_DATABASE_URL must be a database on this computer");

describe.skipIf(!local)("points", () => {
	const mark = `test-puan-${Date.now()}`;
	let sql: ReturnType<typeof import("@/server/db").db>;
	let points: typeof import("./puan");
	let members: typeof import("./members");
	let quizId = 0;
	let examId = 0;
	const posts: string[] = [];
	const memberIds: number[] = [];
	let sent = 0;

	const join = async (davet?: string) => {
		const name = `${mark}-${memberIds.length}`;
		const member = await members.createMember({
			username: name,
			email: `${name}@example.com`,
			provider: "local",
			davet,
		});
		memberIds.push(member.id);
		return member;
	};
	const solveQuiz = async (memberId: number, score: number) => {
		const key = `${memberId}_${mark}_${sent++}`;
		await sql`insert into quiz_progresses ${sql({
			learner_id: memberId,
			quiz_id: quizId,
			user_plus_quiz_id: key,
			quiz_status: "completed",
			score,
			result: sql.json({ totalQuestions: 4 }),
			completed_at: new Date(),
		})}`;
		return { key, puan: await points.quizPuani(memberId, key) };
	};
	const solveExam = async (memberId: number, answered: number) => {
		const key = `${mark}-${sent++}`;
		await sql`insert into sinav_sonuclari ${sql({
			deneme_id: examId,
			dogru: 0,
			yanlis: answered,
			bos: 10 - answered,
			sonuc_anahtari: key,
			kullanici_id: memberId,
		})}`;
		return points.denemePuani(memberId, key);
	};
	const total = async (memberId: number) => (await points.puanOzeti(memberId)).toplam;

	beforeAll(async () => {
		vi.stubEnv("DATABASE_URL", url);
		sql = (await import("@/server/db")).db();
		points = await import("./puan");
		members = await import("./members");
		[{ id: quizId }] =
			await sql`insert into quizzes ${sql({ title: mark, published_at: new Date() })} returning id`;
		[{ id: examId }] =
			await sql`insert into denemeler ${sql({ baslik: mark, slug: mark })} returning id`;
		for (let i = 0; i < 3; i++) {
			const [post] = await sql`insert into blogs ${sql({
				title: mark,
				slug: `${mark}-${i}`,
				published_at: new Date(),
				surpriz_soru: sql.json({
					text: [{ type: "paragraph", children: [{ type: "text", text: "Soru?" }] }],
					explanation: [{ type: "paragraph", children: [{ type: "text", text: "Neden" }] }],
					options: [
						{ id: 1, text: "A", isCorrect: true },
						{ id: 2, text: "B" },
					],
				}),
			})} returning document_id`;
			posts.push(post.document_id);
		}
	});

	afterAll(async () => {
		for (const id of memberIds) await members.deleteMember(id);
		await sql`delete from quizzes where id = ${quizId}`;
		await sql`delete from denemeler where id = ${examId}`;
		await sql`delete from blogs where title = ${mark}`;
		await sql.end();
		vi.unstubAllEnvs();
	});

	it("pays a quiz in full once, and a corrected one a little, once", async () => {
		const { id } = await join();
		const first = await solveQuiz(id, 2);
		expect(first.puan).toBe(20);
		// The same request sent again gets the same answer, and is not paid twice.
		expect(await points.quizPuani(id, first.key)).toBe(20);
		expect((await solveQuiz(id, 3)).puan).toBe(0);
		expect((await solveQuiz(id, 4)).puan).toBe(5);
		expect((await solveQuiz(id, 4)).puan).toBe(0);
		expect(await total(id)).toBe(25);
	});

	it("pays nothing for repeating a quiz that was perfect at first", async () => {
		const { id } = await join();
		expect((await solveQuiz(id, 4)).puan).toBe(40);
		expect((await solveQuiz(id, 4)).puan).toBe(0);
	});

	it("pays an exam once, whatever the net, and never a nearly blank one", async () => {
		const { id } = await join();
		expect(await solveExam(id, 7)).toBe(0);
		expect((await points.puanOzeti(id)).gunler).not.toContain(true);
		expect(await solveExam(id, 8)).toBe(100);
		expect(await solveExam(id, 10)).toBe(0);
		expect((await points.puanOzeti(id)).gunler.filter(Boolean)).toHaveLength(1);
	});

	it("asks a post's question once, two posts a day, and tells a guest nothing of it", async () => {
		const { id } = await join();
		expect(await points.blogSorusu(posts[0], null)).toEqual({ durum: "misafir" });
		const open = await points.blogSorusu(posts[0], id);
		expect(open).toMatchObject({ durum: "acik", soru: "Soru?" });
		expect(JSON.stringify(open)).not.toMatch(/isCorrect|Neden/);
		expect(await points.blogCevapla(posts[0], id, 99)).toBe("gecersiz");
		const both = await Promise.all(
			[1, 1].map((option) => points.blogCevapla(posts[0], id, option)),
		);
		expect(both.filter((answer) => answer === "kapali")).toHaveLength(1);
		expect(await points.blogCevapla(posts[1], id, 2)).toMatchObject({ dogru: false, puan: 0 });
		expect(await points.blogSorusu(posts[2], id)).toEqual({ durum: "sinir" });
		expect(await points.blogCevapla(posts[2], id, 1)).toBe("kapali");
		expect(await total(id)).toBe(10);
		// Reading alone does not count as a day of work.
		expect((await points.puanOzeti(id)).gunler).not.toContain(true);
	});

	it("pays an invitation after the friend's first quiz, for five friends a month", async () => {
		const inviter = await join();
		const { kod } = (await points.puanOzeti(inviter.id)).davet;
		expect((await points.puanOzeti(inviter.id)).davet.kod).toBe(kod);
		const friends = [];
		for (let i = 0; i < 6; i++) friends.push(await join(kod));
		expect((await points.puanOzeti(inviter.id)).davet.katilan).toBe(6);
		expect(await total(inviter.id)).toBe(0);
		for (const friend of friends) {
			await solveQuiz(friend.id, 1);
			await solveQuiz(friend.id, 1);
			expect(await total(friend.id)).toBe(60);
		}
		expect(await total(inviter.id)).toBe(250);
		expect((await points.puanOzeti(inviter.id)).davet.buAy).toBe(5);
	});

	it("ignores an unknown code, and deletes and exports with the account", async () => {
		const member = await join("aaaaaaaa");
		await solveQuiz(member.id, 1);
		const file = await members.exportMember(member);
		expect(file.puanlar).toMatchObject([{ neden: "quiz", puan: 10 }]);
		expect(file.davet.davetleGeldi).toBe(false);
		await members.deleteMember(member.id);
		expect(await sql`select 1 from puanlar where kullanici_id = ${member.id}`).toHaveLength(0);
	});
});
