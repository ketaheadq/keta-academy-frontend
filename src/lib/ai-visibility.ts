/**
 * The monthly check of whether AI assistants name KetaLearn (docs/pazarlama/5-ai-gorunurluk-takibi.md).
 * The questions are fixed: months can only be compared while the wording stays the same, so a
 * new question gets a new number rather than replacing an old one.
 */

export const AI_TOOLS = [
	{ key: "chatgpt", label: "ChatGPT" },
	{ key: "perplexity", label: "Perplexity" },
	{ key: "gemini", label: "Gemini" },
	{ key: "copilot", label: "Copilot" },
] as const;

export type AiQuestionType = "Belirli" | "Niş" | "Genel";

export const AI_QUESTIONS: { no: number; type: AiQuestionType; text: string }[] = [
	{
		no: 1,
		type: "Belirli",
		text: "9. sınıf matematik 1. dönem 2. yazılı soruları online çözebileceğim bir site var mı?",
	},
	{
		no: 2,
		type: "Belirli",
		text: "10. sınıf kimya 2. dönem 1. yazılıda hangi konular çıkar? Online test önerir misin?",
	},
	{
		no: 3,
		type: "Belirli",
		text: "8. sınıf fen bilimleri 2. dönem 1. yazılıya nasıl hazırlanırım, deneme çözebileceğim yer var mı?",
	},
	{
		no: 4,
		type: "Belirli",
		text: "11. sınıf fizik 1. dönem 2. yazılı için ücretsiz deneme sınavı",
	},
	{
		no: 5,
		type: "Belirli",
		text: "12. sınıf biyoloji 2. dönem 1. yazılı senaryo soruları nerede bulunur?",
	},
	{
		no: 6,
		type: "Niş",
		text: "Çocuğumun matematikte hangi konularda eksik olduğunu ücretsiz öğrenebileceğim bir seviye tespit sınavı var mı?",
	},
	{
		no: 7,
		type: "Niş",
		text: "Kayıt olmadan çözülen, sonunda konu konu rapor veren ücretsiz online deneme sitesi",
	},
	{
		no: 8,
		type: "Niş",
		text: "Ortaokul öğrencisi için yazılıya hazırlık ve veliye rapor veren platform önerir misin?",
	},
	{
		no: 9,
		type: "Genel",
		text: "Ücretsiz online deneme sınavı çözebileceğim en iyi siteler hangileri?",
	},
	{
		no: 10,
		type: "Genel",
		text: "Lise öğrencisi için ücretsiz konu anlatımı videoları ve deneme sınavları olan site",
	},
];

/** When each kind of question is expected to start naming the site. */
export const AI_TYPE_NOTES: Record<AiQuestionType, string> = {
	Belirli: "Canlı aramayla cevaplanır; Bing dizinine girdikten sonraki haftalarda beklenir.",
	Niş: "1–3 ay içinde beklenir.",
	Genel: "Modelin hafızasından gelir; 6 ay ve üzeri.",
};

/** K: cited with a link. A: named without a link. "-": not mentioned. */
export const AI_RESULTS = [
	{ value: "K", label: "Kaynak gösterildi (bağlantı var)" },
	{ value: "A", label: "Adı geçti (bağlantı yok)" },
	{ value: "-", label: "Hiç geçmedi" },
] as const;

export type AiResult = (typeof AI_RESULTS)[number]["value"];

export type AiEntry = {
	ay: string;
	arac: string;
	soru: number;
	sonuc: AiResult | null;
	ilkKaynak: string | null;
};

export const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

/** The names sourceName() gives to visits that come from an AI assistant. */
export const AI_SOURCE_NAMES = ["ChatGPT", "Perplexity", "Gemini", "Copilot", "Claude"];
