# KetaLearn tasks

What the site needs next, in the order to do it. Work from the top. Tick a task when it is finished, with the date.

The goal until the summer: LGS students take the free exam, and their parents get the report. A task is on this list only if it serves that goal, has a date that will pass, or keeps the site safe to run. Rewritten on 2026-12-29 from the feature list of the same day and checked against the code; older lists are in git history. The app has its own list in [`../expo/README.md`](../expo/README.md#roadmap).

**Who:** 👤 the owner or the teacher · 💻 code · ✍️ content. Effort is a rough guess.

## At a glance

| # | Task | Who | Effort | When |
| --- | --- | --- | --- | --- |
| 1 | Check and publish the second LGS maths exam | 👤 | hours | this week |
| 2 | Send the legal questions to the lawyer | 👤 | hours | this week |
| 3 | Watch five people take the exam | 👤 | days | early January |
| 4 | Give shared exam links a picture | 💻 | hours | January |
| 5 | Open the topic report without a form | 💻 | days | January |
| 6 | Bring back the 2nd-term written exams | 👤 | hours | **by 31 January** |
| 7 | See errors on the live site | 💻 | days | January |
| 8 | Small fixes: FAQ data, large photos, funnel | 💻 | a day | January |
| 9 | Printed exam with its answer key | 💻 | days | early February |
| 10 | Practice exam for the bursluluk sınavı | ✍️ 👤 | weeks | **by 28 February** |
| 11 | LGS dates page with a countdown | ✍️ 💻 | days | March |
| 12 | Third and fourth LGS maths exams, then one a month | ✍️ 👤 | weeks each | March onwards |
| 13 | Solve your wrong answers again | 💻 | weeks | after 12 has started |
| 14 | 12-question short test | ✍️ 💻 | weeks | after 13 |
| 15 | Regular summary for the parent | 💻 | weeks | after 2, 5 and 12 |

If time runs short, 6 and 10 go first: their dates do not move.

## 🟢 Now (January)

- [ ] **1. Check and publish the second LGS maths exam.** It is a draft in the panel (factors and multiples, exponents, square roots). The teacher solves it once, corrects it and publishes it.
  - _Why first:_ the work is done except for the check, and LGS students have only two exams on the site today.
- [ ] **2. Send the legal questions to the lawyer,** all in one message; they are [below](#️-legal-questions). Tasks 10 and 15 and any phone call depend on the answers, and answers take time.
- [ ] **3. Watch five people take the exam:** 8th-grade students, two or three of them with a parent.
  - Say nothing while they use it. Count who stops at the phone form.
  - Ask each what they think the site is for, to test the sentence in `src/lib/lgs.ts`.
- [ ] **4. Give shared exam links a picture.** An exam page or `/hesaplama` sent on WhatsApp shows no picture (checked on the live site, 2026-12-29). These pages set their own `openGraph` without an image, so the site's share card is left out.
  - Use the site's share card on every page that has no picture of its own.
  - A card made for each exam, with its name and number of questions, can come later.
- [ ] **5. Open the topic report without a form.** Today the answers show at once, but the solutions, topic analysis and study plan wait behind a name and phone number.
  - The report opens when the exam ends; sharing it on WhatsApp asks for nothing.
  - A number is asked only from someone who wants to keep the report or be called: one field, what it is for beside it, "Sonra" as the way out. The promotion consent stays a separate, unticked box.
  - Put a new limit in place of today's limit per phone number, because every report costs an AI call.
  - Write the first automated tests with it: the net calculation, and exam → report without a phone number.
  - Then change the texts that promise only the net, on the site and in the app, and check the privacy text.
- [ ] **6. Bring back the 2nd-term written exams.** They are hidden on purpose until the term starts. The 1st written exam of the 2nd term must be back **by 31 January** so Google finds it before the exams in March; the 2nd **by early May**. The teacher checks them first. Nine advert landing pages depend on them.
- [ ] **7. See errors on the live site.** Failures are only written to the server log, so nobody notices when an exam or a report breaks.
  - Add `global-error.tsx`; `error.tsx` cannot catch an error in the root layout.
  - Send errors to a tracking service or by e-mail, without names, phone numbers or answers in them.
- [ ] **8. Small fixes,** together in about a day:
  - add `FAQPage` data to `/sikca-sorulan-sorular`, which has none;
  - let photos in exam questions be resized instead of loading at full size (SVG figures stay as they are);
  - tell a trial run apart from a real visitor in the panel's conversion funnel.

## 🟡 Next (February to April)

- [ ] **9. Printed exam with its answer key.** The PDF exists, but only members can download it and it has no key.
  - Add the key on its own page at the back, and let anyone download it without an account.
  - Say "cevap anahtarlı PDF" on the exam page. Own questions only.
- [ ] **10. Practice exam for the bursluluk sınavı,** live **by 28 February** (the exam is on 25 April 2027; check the official page again before starting).
  - On the same page, answer what parents ask: how to apply, when and where, whether wrong answers cost points.
  - Say nothing about the chance of winning.
- [ ] **11. LGS dates page with a countdown.** One page for parents:
  - days left until LGS, and the year's official dates;
  - the nationwide mock exams: organiser, date, how to take part, link;
  - how the LGS score is worked out and how to read a net;
  - links to the Ministry's own past booklets (links only, never the questions).
  - Every date comes from an official page and shows the day it was checked. Add one image of the dates that a parent can forward to the class group.
- [ ] **12. Third and fourth LGS maths exams, then a new LGS exam every month.** Always open, never tied to one date. Own questions; the `deneme-yazari` skill drafts them and the teacher checks them.
  - _Why:_ a student comes back only if there is a new exam. Tasks 13 and 15 are worth little without them.

## 🔵 Then (when the exams are there)

- [ ] **13. Solve your wrong answers again.** At the end of the report, offer the questions the student missed once more. Kept on the device unless signed in.
- [ ] **14. 12-question short test** before the long exam: about 10 minutes, no form. It says which topics to start with, then offers the full exam. No promised score.
- [ ] **15. Regular summary for the parent:** exams solved, nets, and topics to work on.
  - Only for a parent who asks: a separate, unticked box, and a way to stop in every message. A number given for a report is never used for it. No promotion inside.
  - Needs first: the lawyer's answer (2), the open report (5), at least four LGS exams (12), and a decision on the channel.

## ⚖️ Legal questions

For task 2. Not technical, and not legal advice.

- [ ] **Calls and messages:** does the parent summary need İYS registration, and is its consent text right? Until then the call consent is used for nothing beyond the report.
- [ ] **Practice exams:** does the rule on mass practice exams reach a free web exam that everyone solves alone, at any time? Until then no exam has a fixed date, and none is held in a school.
- [ ] **"Öğretmenlerimizin hazırladığı"** on the written-exam pages: may it stay? Do not use it in new pages or adverts until then.
- [ ] **YouTube player cookies:** is consent needed before a lesson video loads?
- [ ] **Private lessons:** does the listing need a permit? It also needs a clause in the terms and a written agreement with the listed teachers.

## 📏 Rules that stay

- Promise only the net at once until task 5 is live.
- No student rankings, public results, chat, forums or duels: the users are minors.
- No payment, price page or paid package while the permit question is open.
- Tutor ratings stay off until each one can be tied to a bought lesson.
- No pop-ups, and no phone or e-mail box outside the report form and the summary in task 15.

## ⏸️ Not now

Left out on purpose. Each line says what would bring it back.

| Idea | Why not now | Bring it back when |
| --- | --- | --- |
| Photo of a question, solution back | Weeks of work, a cost per question, and photos sent by children | tasks 1 to 12 are done and the cost and privacy are worked out |
| Exams offline, in the app | Months of work, and the app is in no store | most visitors come by phone |
| Weekly coach, teacher's note, asking about a wrong answer | Paid extras, or they take the teacher's hours | the permit question is settled |
| Progress across exams | Means nothing with two exams | a student can solve four LGS exams |
| Distance to a target school | The school tool at `/hesaplama/lgs-lise-tahmini` covers the basic need | users ask for it in the report |
| Average of everyone who solved the exam | Too few people so far; the number would mislead | an exam has enough results |
| Teacher's class view | Months of work, and no school has asked | a school asks |
| Time per question in the report | Useful, but exams come first | task 13 is done |
| A page for every question's solution | The report already gives the solutions | the exam pages bring visitors from search |
| Topic tests, build your own test | Need a large bank of own questions | the bank exists |
| Reading a photographed answer sheet | Months of work, little demand seen | the printed exam (9) is used a lot |
| Score range estimate | The calculators already give an estimate | results show how far off it is |
| Search Console, Analytics and advert cost in the panel | Their own sites show the same numbers | checking them by hand takes too long |

Already there, so not on the list: the "Bu soruda hata var" button, solving an exam again, the one-week study plan in the report, sending the report to a parent, the calculators, structured data, and hourly page caching.
