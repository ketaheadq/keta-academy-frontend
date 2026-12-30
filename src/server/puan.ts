import "server-only";
import { randomInt } from "node:crypto";
import type postgres from "postgres";
import { blockText } from "@/lib/blog";
import type { CmsBlock } from "@/lib/cms";
import { davetKodu } from "@/lib/davet";
import {
	AYLIK_DAVET_SINIRI,
	type BlogCevabi,
	type BlogSorusu,
	denemeSayilir,
	GUNLUK_BLOG_SINIRI,
	haftaDurumu,
	PUAN,
	type PuanOzeti,
	type PuanTuru,
} from "@/lib/puan";
import { db } from "@/server/db";
import { reportError } from "@/server/error-report";

/**
 * Members' points (table `puanlar`). One row per thing that earned them, unique on member, `tur`
 * and `kaynak`, so repeating a quiz, an exam or a request never pays twice. A row may be worth 0:
 * it still says "this one is used up". Days and months are Turkish ones.
 */

type Tx = postgres.TransactionSql;

/** One change at a time per member, so the daily and monthly limits hold. */
const lock = (tx: Tx, memberId: number) => {
	const key = `puan_${memberId}`;
	return tx`select pg_advisory_xact_lock(hashtext(${key}))`;
};

/** Stores the points; returns what this `olay` earned, also when it is sent a second time. */
async function add(
	tx: Tx,
	memberId: number,
	row: { tur: PuanTuru; kaynak: string; puan: number; olay?: string },
): Promise<number> {
	const olay = row.olay ?? null;
	const [added] = await tx`insert into puanlar ${tx({ ...row, olay, kullanici_id: memberId })}
		on conflict (kullanici_id, tur, kaynak) do nothing returning puan`;
	if (added) return added.puan;
	const [same] = await tx`select puan from puanlar where kullanici_id = ${memberId}
		and tur = ${row.tur} and kaynak = ${row.kaynak} and olay = ${olay}`;
	return same?.puan ?? 0;
}

/**
 * The first quiz or exam an invited member finishes pays both sides: a sign-up alone would pay
 * for made-up accounts, since e-mail addresses are not confirmed. The inviter is paid for at
 * most AYLIK_DAVET_SINIRI friends a month; the friend always gets theirs.
 */
async function payInvitation(tx: Tx, memberId: number) {
	const [friend] = await tx`select davet_eden_id from users where id = ${memberId}
		and davet_eden_id is not null and not exists
			(select 1 from puanlar where kullanici_id = ${memberId} and tur = 'davetli')`;
	if (!friend) return;
	const inviterId = friend.davet_eden_id as number;
	await add(tx, memberId, { tur: "davetli", kaynak: "davet", puan: PUAN.davet });
	await lock(tx, inviterId);
	if ((await invitedThisMonth(tx, inviterId)) >= AYLIK_DAVET_SINIRI) return;
	await add(tx, inviterId, { tur: "davet", kaynak: String(memberId), puan: PUAN.davet });
}

async function invitedThisMonth(sql: Tx | postgres.Sql, memberId: number): Promise<number> {
	const [row] = await sql`select count(*)::int as n from puanlar
		where kullanici_id = ${memberId} and tur = 'davet'
			and date_trunc('month', created_at at time zone 'Europe/Istanbul')
				= date_trunc('month', now() at time zone 'Europe/Istanbul')`;
	return row.n;
}

/** Points must never cost a member their quiz or exam result: a failure is reported, not thrown. */
async function safely(work: () => Promise<number>): Promise<number | null> {
	try {
		return await work();
	} catch (cause) {
		console.error("[puan]", cause);
		await reportError({ source: "sunucu", error: cause, where: "puan" });
		return null;
	}
}

/** Points for a stored quiz attempt (`user_plus_quiz_id`). */
export function quizPuani(memberId: number, attemptKey: string) {
	return safely(() =>
		db().begin(async (tx) => {
			await lock(tx, memberId);
			const [attempt] = await tx`select p.id, p.quiz_id, p.score, q.document_id,
					(p.result->>'totalQuestions')::int as total
				from quiz_progresses p join quizzes q on q.id = p.quiz_id
				where p.user_plus_quiz_id = ${attemptKey} and p.learner_id = ${memberId}`;
			if (!attempt) return 0;
			const [before] = await tx`select max(score) as best from quiz_progresses
				where learner_id = ${memberId} and quiz_id = ${attempt.quiz_id} and id < ${attempt.id}
					and quiz_status = 'completed'`;
			const kaynak = attempt.document_id as string;
			const olay = String(attempt.id);
			let earned = 0;
			if (before.best === null) {
				const puan = attempt.score * PUAN.quizDogru;
				earned = await add(tx, memberId, { tur: "quiz", kaynak, puan, olay });
			} else if (attempt.score === attempt.total && before.best < attempt.total) {
				const puan = PUAN.quizDuzeltme;
				earned = await add(tx, memberId, { tur: "quiz-duzeltme", kaynak, puan, olay });
			}
			await payInvitation(tx, memberId);
			return earned;
		}),
	);
}

/** Points for a stored exam result: for finishing it, whatever the net. */
export function denemePuani(memberId: number, sonucAnahtari: string) {
	return safely(() =>
		db().begin(async (tx) => {
			await lock(tx, memberId);
			const [sonuc] = await tx`select id, deneme_id, dogru + yanlis as cevaplanan,
					dogru + yanlis + bos as toplam
				from sinav_sonuclari
				where sonuc_anahtari = ${sonucAnahtari} and kullanici_id = ${memberId}`;
			if (!sonuc || !denemeSayilir(sonuc.cevaplanan, sonuc.toplam)) return 0;
			const earned = await add(tx, memberId, {
				tur: "deneme",
				kaynak: String(sonuc.deneme_id),
				puan: PUAN.deneme,
				olay: String(sonuc.id),
			});
			await payInvitation(tx, memberId);
			return earned;
		}),
	);
}

// ─── The surprise question of a blog post ────────────────────────────────────

type StoredQuestion = {
	text?: CmsBlock[];
	explanation?: CmsBlock[];
	options?: { id: number; text: string; isCorrect?: boolean }[];
};

const plain = (blocks: CmsBlock[] | undefined) => (blocks ?? []).map(blockText).join("\n").trim();

/** The post's question, or null when it has none that can be asked. */
async function storedQuestion(documentId: string) {
	const [row] = await db()`select surpriz_soru from blogs
		where document_id = ${documentId} and published_at is not null`;
	const question = row?.surpriz_soru as StoredQuestion | null | undefined;
	const options = question?.options ?? [];
	const correct = options.find((option) => option.isCorrect);
	const text = plain(question?.text);
	return text && correct && options.length > 1
		? { text, options, correct, explanation: plain(question?.explanation) }
		: null;
}

async function blogState(sql: Tx | postgres.Sql, memberId: number, documentId: string) {
	const [row] = await sql`select
			(select puan from puanlar where kullanici_id = ${memberId} and tur = 'blog'
				and kaynak = ${documentId}) as puan,
			(select count(*)::int from puanlar where kullanici_id = ${memberId} and tur = 'blog'
				and (created_at at time zone 'Europe/Istanbul')::date
					= (now() at time zone 'Europe/Istanbul')::date) as bugun`;
	return { answered: row.puan as number | null, full: row.bugun >= GUNLUK_BLOG_SINIRI };
}

/** What the end of a post shows; null when the post has no question. Guests don't get its text. */
export async function blogSorusu(
	documentId: string,
	memberId: number | null,
): Promise<BlogSorusu | null> {
	const question = await storedQuestion(documentId);
	if (!question) return null;
	if (memberId === null) return { durum: "misafir" };
	const { answered, full } = await blogState(db(), memberId, documentId);
	if (answered !== null) return { durum: "cevaplandi", puan: answered };
	if (full) return { durum: "sinir" };
	return {
		durum: "acik",
		soru: question.text,
		secenekler: question.options.map(({ id, text }) => ({ id, metin: text })),
	};
}

/** Scores the one answer a member has per post. A string says why it was refused. */
export async function blogCevapla(
	documentId: string,
	memberId: number,
	secenek: unknown,
): Promise<BlogCevabi | "yok" | "gecersiz" | "kapali"> {
	const question = await storedQuestion(documentId);
	if (!question) return "yok";
	if (!question.options.some((option) => option.id === secenek)) return "gecersiz";
	const dogru = question.correct.id === secenek;
	return db().begin(async (tx) => {
		await lock(tx, memberId);
		const { answered, full } = await blogState(tx, memberId, documentId);
		if (answered !== null || full) return "kapali" as const;
		const puan = dogru ? PUAN.blog : 0;
		await add(tx, memberId, { tur: "blog", kaynak: documentId, puan });
		return {
			dogru,
			dogruSecenek: question.correct.id,
			aciklama: question.explanation,
			puan,
		};
	});
}

// ─── Invitations ─────────────────────────────────────────────────────────────

/** Without letters and digits that look alike; `davetKodu` checks the same shape. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () =>
	Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** The member's own code, made the first time it is asked for. */
async function inviteCode(memberId: number): Promise<string> {
	const sql = db();
	const [row] = await sql`update users set davet_kodu = coalesce(davet_kodu, ${newCode()})
		where id = ${memberId} returning davet_kodu`;
	return row.davet_kodu;
}

/** The member behind an invitation code, or null. */
export async function davetEden(kod: unknown): Promise<number | null> {
	const code = davetKodu(kod);
	if (!code) return null;
	const [row] = await db()`select id from users where davet_kodu = ${code} and blocked is not true`;
	return row?.id ?? null;
}

// ─── The member's own summary ────────────────────────────────────────────────

/** The days with a finished quiz, or an exam with enough answers. */
async function activeDays(memberId: number): Promise<string[]> {
	const sql = db();
	const [quizzes, exams] = await Promise.all([
		sql`select distinct to_char(completed_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD') as gun
			from quiz_progresses where learner_id = ${memberId} and quiz_status = 'completed'
				and completed_at is not null`,
		sql`select to_char(created_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD') as gun,
				dogru + yanlis as cevaplanan, dogru + yanlis + bos as toplam
			from sinav_sonuclari where kullanici_id = ${memberId}`,
	]);
	const counted = exams.filter((row) => denemeSayilir(row.cevaplanan, row.toplam));
	return [...quizzes, ...counted].map((row) => row.gun as string);
}

export async function puanOzeti(memberId: number): Promise<PuanOzeti> {
	const sql = db();
	const [[toplam], son, gunler, [bugun], kod, [katilan], buAy] = await Promise.all([
		sql`select coalesce(sum(puan), 0)::int as n from puanlar where kullanici_id = ${memberId}`,
		sql`select tur, puan, created_at from puanlar where kullanici_id = ${memberId} and puan > 0
			order by id desc limit 5`,
		activeDays(memberId),
		sql`select to_char(now() at time zone 'Europe/Istanbul', 'YYYY-MM-DD') as gun`,
		inviteCode(memberId),
		sql`select count(*)::int as n from users where davet_eden_id = ${memberId}`,
		invitedThisMonth(sql, memberId),
	]);
	return {
		...haftaDurumu(gunler, bugun.gun),
		toplam: toplam.n,
		son: son.map((row) => ({
			tur: row.tur,
			puan: row.puan,
			tarih: new Date(row.created_at).toISOString(),
		})),
		davet: { kod, katilan: katilan.n, buAy },
	};
}
