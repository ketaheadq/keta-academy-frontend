import { SignJWT } from "jose";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/** What the mailer was asked to send: the address and the six-digit code in the text. */
const outbox: { to: string; code: string }[] = [];
vi.mock("@/server/mail", () => ({
	mailMember: vi.fn(async (to: string, message: { text: string; html: string }) => {
		const code = message.text.split("\n").find((line) => /^\d{6}$/.test(line));
		if (!code || !message.html.includes(`>${code}<`)) throw new Error("A version has no code");
		outbox.push({ to, code });
	}),
}));
vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: vi.fn() }));
vi.mock("@/server/deneme/notify", () => ({ notifyTeam: vi.fn() }));

/** Runs only against a database on this computer: `TEST_DATABASE_URL`, with schema.sql loaded. */
const url = process.env.TEST_DATABASE_URL;
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url as string).hostname);
if (url && !local) throw new Error("TEST_DATABASE_URL must be a database on this computer");

describe.skipIf(!local)("e-mail verification codes", () => {
	const mark = `test-kod-${Date.now()}`;
	const secret = "test-secret";
	let sql: ReturnType<typeof import("@/server/db").db>;
	let codes: typeof import("./eposta-kodu");
	let members: typeof import("./members");
	let http: typeof import("./http");
	const memberIds: number[] = [];

	const join = async (password: string | null = "parola123") => {
		const name = `${mark}-${memberIds.length}`;
		const member = await members.createMember({
			username: name,
			email: `${name}@example.com`,
			password,
			provider: "local",
		});
		memberIds.push(member.id);
		return member;
	};
	const row = async (id: number) => (await sql`select * from users where id = ${id}`)[0];
	const lastCode = () => outbox[outbox.length - 1].code;
	const other = (code: string) => (code === "000000" ? "000001" : "000000");
	/** Lets the member ask for another code without waiting a minute. */
	const age = (id: number) =>
		sql`update eposta_kodlari set created_at = created_at - interval '2 minutes' where kullanici_id = ${id}`;

	beforeAll(async () => {
		vi.stubEnv("DATABASE_URL", url);
		vi.stubEnv("JWT_SECRET", secret);
		sql = (await import("@/server/db")).db();
		codes = await import("./eposta-kodu");
		members = await import("./members");
		http = await import("./http");
	});

	afterAll(async () => {
		for (const id of memberIds) await members.deleteMember(id);
		await sql.end();
		vi.unstubAllEnvs();
	});

	it("verifies the account's address with the code that was sent", async () => {
		const member = await join();
		expect(member.epostaDogrulandi).toBe(false);
		expect(await codes.sendCode(member, member.email, null)).toBeNull();
		expect(outbox[outbox.length - 1].to).toBe(member.email);

		expect(await codes.confirmCode(member, other(lastCode()))).toMatchObject({ status: 400 });
		expect(await codes.confirmCode(member, lastCode())).toEqual({ email: member.email });
		expect(http.toMember(await row(member.id)).epostaDogrulandi).toBe(true);
		// A used code is spent.
		expect(await codes.confirmCode(member, lastCode())).toMatchObject({ status: 400 });
	});

	it("keeps only a keyed hash of the code", async () => {
		const member = await join();
		await codes.sendCode(member, member.email, "203.0.113.7");
		const [stored] = await sql`select * from eposta_kodlari where kullanici_id = ${member.id}`;
		expect(stored.kod_ozeti).toMatch(/^[0-9a-f]{64}$/);
		expect(stored.kod_ozeti).not.toContain(lastCode());
		expect(stored.ip_ozeti).toMatch(/^[0-9a-f]{64}$/);
	});

	it("makes a member wait between codes and stops after five in an hour", async () => {
		const member = await join();
		expect(await codes.sendCode(member, member.email, null)).toBeNull();
		expect(await codes.sendCode(member, member.email, null)).toMatchObject({ status: 429 });
		for (let sent = 1; sent < 5; sent++) {
			await age(member.id);
			expect(await codes.sendCode(member, member.email, null)).toBeNull();
		}
		await age(member.id);
		expect(await codes.sendCode(member, member.email, null)).toMatchObject({ status: 429 });
	});

	it("refuses a code after five tries, the right one too", async () => {
		const member = await join();
		await codes.sendCode(member, member.email, null);
		const right = lastCode();
		for (let tries = 0; tries < 5; tries++)
			expect(await codes.confirmCode(member, other(right))).toMatchObject({ status: 400 });
		expect(await codes.confirmCode(member, right)).toMatchObject({ status: 429 });
		expect(http.toMember(await row(member.id)).epostaDogrulandi).toBe(false);
	});

	it("moves the account to a new address only once its code is confirmed", async () => {
		const member = await join();
		const target = `${mark}-yeni@example.com`;
		expect(await codes.sendCode(member, target, null)).toBeNull();
		expect(outbox[outbox.length - 1].to).toBe(target);
		expect((await row(member.id)).email).toBe(member.email);

		expect(await codes.confirmCode(member, lastCode())).toEqual({ email: target });
		const moved = http.toMember(await row(member.id));
		expect(moved.email).toBe(target);
		expect(moved.epostaDogrulandi).toBe(true);
	});

	it("does not move the account to an address someone took in the meantime", async () => {
		const member = await join();
		const target = `${mark}-kapildi@example.com`;
		await codes.sendCode(member, target, null);
		const rival = await join();
		await sql`update users set email = ${target} where id = ${rival.id}`;
		expect(await codes.confirmCode(member, lastCode())).toMatchObject({ status: 409 });
		expect((await row(member.id)).email).toBe(member.email);
	});

	it("takes the password and the open sessions away when Google proves the address", async () => {
		const member = await join();
		const token = (issuedSecondsAgo: number) =>
			new SignJWT({ id: member.id })
				.setProtectedHeader({ alg: "HS256", typ: "JWT" })
				.setIssuedAt(Math.floor(Date.now() / 1000) - issuedSecondsAgo)
				.setExpirationTime("1d")
				.sign(new TextEncoder().encode(secret));
		const signedIn = async (jwt: string) =>
			http.currentMember(
				new Request("http://localhost/", { headers: { authorization: `Bearer ${jwt}` } }),
			);
		const before = await token(60);
		expect(await signedIn(before)).not.toBeNull();

		const proven = await members.provenByGoogle(member.id);
		expect(proven).toMatchObject({ epostaDogrulandi: true, provider: "google" });
		expect((await row(member.id)).password).toBeNull();
		expect(await signedIn(before)).toBeNull();
		expect(await signedIn(await http.issueJwt(member.id))).not.toBeNull();
		// Already verified: nothing more to take.
		expect(await members.provenByGoogle(member.id)).toBeNull();
	});

	it("leaves a verified account's password alone", async () => {
		const member = await join();
		await codes.sendCode(member, member.email, null);
		await codes.confirmCode(member, lastCode());
		expect(await members.provenByGoogle(member.id)).toBeNull();
		expect((await row(member.id)).password).not.toBeNull();
	});

	it("replaces a forgotten password with the code, and closes the open sessions", async () => {
		const member = await join();
		const email = member.email.toLowerCase();
		const old = await new SignJWT({ id: member.id })
			.setProtectedHeader({ alg: "HS256", typ: "JWT" })
			.setIssuedAt(Math.floor(Date.now() / 1000) - 60)
			.setExpirationTime("1d")
			.sign(new TextEncoder().encode(secret));
		const signedIn = (jwt: string) =>
			http.currentMember(
				new Request("http://localhost/", { headers: { authorization: `Bearer ${jwt}` } }),
			);

		expect(await codes.sendCode(member, email, null, "sifre")).toBeNull();
		expect(await codes.resetPassword(email, other(lastCode()), "yeni-parola")).toMatchObject({
			status: 400,
		});
		expect(await members.checkPassword("parola123", (await row(member.id)).password)).toBe(true);

		const saved = await codes.resetPassword(email, lastCode(), "yeni-parola");
		expect(saved.id).toBe(member.id);
		const after = await row(member.id);
		expect(await members.checkPassword("yeni-parola", after.password)).toBe(true);
		expect(after.eposta_dogrulandi_at).not.toBeNull();
		expect(await signedIn(old)).toBeNull();
		expect(await signedIn(await http.issueJwt(member.id))).not.toBeNull();
		// The code is used up.
		expect(await codes.resetPassword(email, lastCode(), "baska-parola")).toMatchObject({
			status: 400,
		});
	});

	it("lets a code do only what it was sent for", async () => {
		const member = await join();
		const email = member.email.toLowerCase();
		// A verification code does not set a password.
		await codes.sendCode(member, email, null);
		expect(await codes.resetPassword(email, lastCode(), "yeni-parola")).toMatchObject({
			status: 400,
		});
		// A password code does not verify the address.
		await age(member.id);
		await codes.sendCode(member, email, null, "sifre");
		const reset = lastCode();
		await sql`update eposta_kodlari set gecerlilik = now() - interval '1 minute'
			where kullanici_id = ${member.id} and amac = 'dogrulama'`;
		expect(await codes.confirmCode(member, reset)).toMatchObject({ status: 400 });
		expect((await row(member.id)).eposta_dogrulandi_at).toBeNull();
		expect(await members.checkPassword("parola123", (await row(member.id)).password)).toBe(true);
	});

	it("answers an unknown address like a wrong code", async () => {
		expect(await codes.resetPassword(`${mark}-yok@example.com`, "123456", "yeni-parola")).toEqual({
			status: 400,
			message: "Kod hatalı.",
		});
	});
});
