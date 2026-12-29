import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

// ─── newsletter issues: generated from src/content/newsletter/issues.json, do not edit here ───
const NEWSLETTER_ISSUE_DATA: any[] = [
  {
    "number": 1,
    "slug": "issue-01",
    "publishedAt": "2026-12-13",
    "title": "The number on the listing is not the number in your bank",
    "dek": "Gross, net and \"up to\", explained in two minutes. Plus five roles paying what they say they pay.",
    "subject": "The number on the listing is not the number in your bank",
    "preheader": "Five roles this week, and two minutes on reading a salary properly.",
    "opening": [
      {
        "type": "p",
        "text": "This is the first issue, so here is what this is: every Sunday, one short letter with the roles worth your time this week and one thing about this market that nobody explains to you."
      },
      {
        "type": "p",
        "text": "Today's thing is money. Look at the pay line on any call centre listing in Egypt and you meet three different languages: \"up to 20,000\", \"12,000 plus commission\", \"18,000 gross\". They look like the same kind of number. They are not. One is a ceiling you may never reach, one is a base that grows with your sales, and one is a figure your deductions come out of."
      },
      {
        "type": "p",
        "text": "Compare them as written and you are picking the loudest number, not the best job. So: five roles below, with the pay copied exactly as the employer gave it. Then two minutes on how to read it."
      }
    ],
    "rolesIntro": "Open on the site this week. The pay line is the employer's own wording. Where they did not say net or gross, we did not guess.",
    "roles": [
      {
        "title": "Customer care representative, Dutch (bilingual)",
        "employer": "Top BPO Multinational",
        "location": "Cairo, Maadi",
        "pay": "EGP 63,394 per month, gross",
        "note": "The highest pay on the site right now. Dutch speakers are rare in Cairo, and the number says so.",
        "offerSlug": "customer-care-representative-dutch-bilingual"
      },
      {
        "title": "Customer care representative, German (bilingual)",
        "employer": "Top BPO Multinational",
        "location": "Cairo, Maadi",
        "pay": "EGP 48,500 per month, gross",
        "note": "German, same city, about 15,000 less than the Dutch role. Languages are priced by how many people have them.",
        "offerSlug": "customer-care-representative-german-bilingual"
      },
      {
        "title": "Customer care representative, English",
        "employer": "Global Outsourcing Leader",
        "location": "Cairo, Maadi",
        "pay": "EGP 16,000 per month, net",
        "note": "Net, not gross. Do not compare it with the two above until you have read the next section.",
        "offerSlug": "customer-care-representative-english-3"
      },
      {
        "title": "Back office representative, English (chat, email and outbound calls)",
        "employer": "Confidential Company",
        "location": "Cairo, Heliopolis",
        "pay": "EGP 15,200 per month, net",
        "note": "Mostly typing, not talking. If your written English is better than your spoken English, this is the door to walk through.",
        "offerSlug": "back-office-representative-english-chat-email-and-outbound-calls"
      },
      {
        "title": "Telesales agent, English (US accounts)",
        "employer": "Confidential Company",
        "location": "Cairo, Nasr City",
        "pay": "EGP 12,000 per month, plus commission",
        "note": "The smallest base here, and the commission is the real job. Ask what the average commission was for the last three months.",
        "offerSlug": "telesales-agent-english-us-accounts"
      }
    ],
    "useful": {
      "heading": "Gross, net, and the question that settles it",
      "blocks": [
        {
          "type": "p",
          "text": "Gross (إجمالي) is the number before anything is taken out. Net (صافي) is the number that reaches your bank account. The gap between them is income tax and your share of social insurance. It is not a trick, and it is not small."
        },
        {
          "type": "p",
          "text": "So a 20,000 gross offer and a 16,000 net offer can be much closer than they look, and sometimes the net one is the better offer. You cannot know until both numbers are in the same language."
        },
        {
          "type": "h3",
          "text": "Three questions for the first call"
        },
        {
          "type": "ul",
          "items": [
            "\"Is that figure gross or net?\" Ask early. A recruiter who cannot answer is telling you something too.",
            "\"What is the expected net for a full month, with no overtime and no commission?\" That is the number you budget with, not the headline.",
            "\"Is the shift allowance inside that figure or on top of it?\" Accounts that run nights and weekends often pay an allowance for it. Inside and on top are different offers."
          ]
        },
        {
          "type": "p",
          "text": "\"Up to\" is the fourth language. It means the top of a band, and new hires usually start below the top. Ask where in the band you would start, and what moves you up."
        },
        {
          "type": "callout",
          "text": "One rule to keep: never compare a gross number with a net number. Convert first, then decide. If an employer will not say which one they quoted, treat it as gross."
        }
      ]
    },
    "closing": [
      {
        "type": "p",
        "text": "Next Sunday: how to spot a fake recruiter in under a minute, and the three requests that should end the conversation."
      },
      {
        "type": "p",
        "text": "One thing before you go. Apply to one role today rather than five on Thursday. The person listening to your voice note can hear the difference between someone who wants this job and someone who wants any job."
      }
    ]
  }
];
// ─── end newsletter issues ───

// ─── job hubs: generated from src/content/job-hubs.json, do not edit here ───
const JOB_HUBS: any[] = [
  {"slug":"call-center-jobs","match":{"titleAny":["customer service","customer care","call center","call centre","call agent","technical support","back office"]},"ar":{"title":"وظائف كول سنتر وخدمة عملاء في مصر | QuickHire","description":"وظائف كول سنتر وخدمة عملاء مفتوحة دلوقتي في القاهرة، بالمرتب والمكان والشيفت قبل ما تقدم. التقديم مجاني والشركة بتسمع فويس نوتك بنفسها.","h1":"وظائف كول سنتر وخدمة عملاء شغالة دلوقتي","intro":"الوظائف اللي تحت مفتوحة فعلاً ومحتاجة ناس دلوقتي، مش إعلانات قديمة متجمعة. كل وظيفة مكتوب فيها المرتب والمكان والشيفت قبل ما تقدم، والشركة هي اللي بتسمع الفويس نوت بتاعك.","sections":[{"h2":"المرتب في الكول سنتر بيتحدد إزاي","paragraphs":["الرقم في الإعلان بيتغير حسب اللغة اللي الحساب بيتكلمها. حسابات الإنجليزي هي الأكبر عدد في السوق وبتدفع أقل من الفرنساوي والأسباني، لأن عدد اللي بيتكلموهم أقل. ده مش تقليل من شغلك، ده سوق: الشركة بتدفع للي صعب تلاقيه.","الرقم اللي مكتوب في كل إعلان فوق هو اللي الشركة كتبته، وإحنا مش بنعدله ولا بنحسب متوسطات. لو الرقم إجمالي، هتلاقي مكتوب إجمالي، ولو صافي هتلاقي صافي."],"bullets":["الرقم ده إجمالي ولا صافي؟ اسأل قبل الإنترفيو مش بعده.","بدل الشيفت جوه الرقم ده ولا فوقه؟","الكوميشن مش راتب. اسأل متوسطه الحقيقي آخر ٣ شهور."]},{"h2":"الشيفتات اللي هتلاقيها","paragraphs":["الحسابات الأوروبية والأمريكية بتشتغل غالبًا بشيفتات متغيرة، وفيه وظائف ليل ثابتة ببدل. لو الليل مش مناسب ليك، فيه وظائف صباحية ومسائية على نفس الصفحة، والشيفت مكتوب في كل إعلان."]},{"h2":"الوظائف المفتوحة دلوقتي","roles":true},{"h2":"قبل ما تبعت","bullets":["جهّز الـ CV في PDF، بصيغة واضحة ومكتوب فيها لغاتك ومستواك.","سجّل فويس نوت ٦٠ ثانية بلغة الوظيفة نفسها، من غير ما تقرا من ورقة.","اقرا سطر المرتب صح قبل ما تقول رقمك في الإنترفيو."]}]},"en":{"title":"Call centre and customer service jobs in Egypt | QuickHire","description":"Open call centre and customer service roles in Cairo, with the pay, the location and the shift written on every listing. Free to apply; the employer hears your voice note.","h1":"Call centre and customer service jobs open now","intro":"Every role below is open and hiring today, not an old advert kept alive to fill a board. The pay, the location and the shift are written on each listing, and the employer listens to your voice note themselves.","sections":[{"h2":"How pay is set in this market","paragraphs":["The number on the listing moves with the language the account runs in. English accounts are the largest group in Egypt and pay the least of the languages, because English speakers are the easiest to find. That is supply and demand, not a judgement about the work.","The figure on each listing is the employer's own wording and we do not adjust it. Where they said gross, it says gross. Where they said net, it says net. Where they said nothing, we do not guess."],"bullets":["Ask whether the figure is gross or net before the interview, not after.","Ask whether the shift allowance sits inside the number or on top of it.","Commission is not salary. Ask what it actually averaged over the last three months."]},{"h2":"The shifts you will meet","paragraphs":["European and US accounts mostly run rotating shifts, and some roles are fixed nights with an allowance for it. Every listing names its shift, so you can rule a role out before you spend an evening on an interview."]},{"h2":"Roles open now","roles":true},{"h2":"Before you apply","bullets":["Put your CV in a PDF and write your languages and your real level on it.","Record the 60-second voice note in the language the role runs in, without reading from a page.","Read the pay line properly before you name a number in the interview."]}]}},
  {"slug":"call-center-english","match":{"languages":["English"],"titleAny":["customer service","customer care","call center","call centre","call agent","technical support","back office"]},"ar":{"title":"وظائف كول سنتر إنجليزي في القاهرة | QuickHire","description":"وظائف كول سنتر وخدمة عملاء بالإنجليزي في القاهرة، بالمرتب والمكان والشيفت. مطلوب B2 وأعلى، والتقديم مجاني والشركة بتسمع فويس نوتك.","h1":"وظائف كول سنتر بالإنجليزي","intro":"لو إنجليزيتك B2 أو أعلى، دي أكتر وظائف متاحة في مصر دلوقتي. الحسابات هنا بتتكلم مع عملاء في بريطانيا وأمريكا وأوروبا، والشغل كله بالإنجليزي، والمرتب مكتوب في كل إعلان.","sections":[{"h2":"إنجليزيتك هتتقاس إزاي","paragraphs":["الشركة مش بتدور على لكنة أمريكية. بتدور على حد يقدر يكمّل جملة من غير ما يتوه، ويفهم العميل من أول مرة، ويعتذر ويشرح من غير ما يتهته. ده اللي الفويس نوت بيبينه في ٦٠ ثانية.","بعض الشركات بتعمل اختبار كلام آلي قبل الإنترفيو. الاختبار بيقيس الطلاقة والاستيعاب والنطق، مش القواعد. سماعة ومكان هادي بيغيروا الدرجة أكتر من أي حاجة تانية."],"bullets":["لو مستواك B1، قدّم برضه على الوظائف اللي كاتبة B1، وفيه منها.","اكتب مستواك الحقيقي في الـ CV. الإنترفيو هيكتشفه على أي حال.","الفويس نوت بلغة الوظيفة: متسجلوش بالعربي وتقول هتتعلم."]},{"h2":"المرتب في الحسابات الإنجليزية","paragraphs":["الحسابات الإنجليزية بتدفع أقل من الفرنساوي والأسباني في نفس الشركة، لأن عدد المتقدمين أكبر. المقابل إن عدد الوظائف أكبر بكتير، والفرصة إنك تبدأ من غير خبرة أعلى."]},{"h2":"وظائف إنجليزي مفتوحة دلوقتي","roles":true},{"h2":"بعد ما تبعت","bullets":["الشركة بتسمع الفويس نوت وبتتواصل معاك على واتساب غالبًا.","لو مقابلة على المكان، اسأل عن المواصلات قبل ما تروح.","تابع حالة طلبك من صفحة التتبع في أي وقت."]}]},"en":{"title":"English-speaking call centre jobs in Cairo | QuickHire","description":"English call centre and customer service roles open in Cairo, with pay, location and shift on every listing. B2 and above; free to apply; the employer hears your voice note.","h1":"English-speaking call centre jobs","intro":"If your English is B2 or above, this is the largest group of open roles in Egypt right now. The accounts here talk to customers in the UK, the US and Europe, the work is entirely in English, and the pay is written on every listing.","sections":[{"h2":"How your English gets measured","paragraphs":["Nobody is listening for an American accent. They are listening for someone who finishes a sentence without getting lost, understands the customer the first time, and can apologise and explain without freezing. A 60-second voice note shows all of that.","Some employers run an automated spoken test before a human hears you. It scores fluency, comprehension and pronunciation, not grammar rules. A headset and a quiet room move that score more than anything you can memorise."],"bullets":["If you are B1, apply to the roles that ask for B1. Some of them do.","Write your real level on your CV. The interview finds out either way.","Record the voice note in the role's language, not in Arabic with a promise to learn."]},{"h2":"What English accounts pay","paragraphs":["Inside the same company, English accounts pay less than French or Spanish ones, because more people can do them. The trade is volume: there are far more English roles open, and more of them take you with no experience."]},{"h2":"English roles open now","roles":true},{"h2":"After you apply","bullets":["The employer listens to the voice note and usually reaches you on WhatsApp.","If the interview is on site, ask about transport before you travel.","You can follow the state of your application from the track page at any time."]}]}},
  {"slug":"call-center-languages","match":{"notLanguages":["English"],"titleAny":["customer service","customer care","call center","call centre","technical support","back office"]},"ar":{"title":"وظائف كول سنتر بالفرنساوي والأسباني والألماني | QuickHire","description":"وظائف كول سنتر بلغات غير الإنجليزي في القاهرة: فرنساوي وأسباني وألماني وهولندي وإيطالي وبرتغالي. المرتب أعلى، والوظائف مكتوب فيها الشيفت والمكان.","h1":"وظائف كول سنتر باللغات","intro":"الحسابات اللي بتتكلم فرنساوي أو أسباني أو ألماني بتدفع أكتر من الإنجليزي، لأن عدد اللي بيتكلموا اللغة دي في مصر أقل بكتير من احتياج الشركات. الوظائف اللي تحت كلها مفتوحة، والمرتب مكتوب زي ما الشركة كتبته.","sections":[{"h2":"ليه المرتب أعلى في اللغات","paragraphs":["شركة واحدة ممكن يكون عندها ٢٠ حساب إنجليزي وحساب أسباني واحد. الحساب الواحد محتاج عدد محدود من الناس، وعدد اللي بيتكلموا أسباني في مصر قليل، فالشركة بتدفع أكتر عشان تحافظ عليهم.","ده معناه إن اللغة هي أقوى ورقة في إيدك. لو بتتكلم فرنساوي أو ألماني بمستوى B2، انت في سوق تاني خالص."],"bullets":["اكتب مستوى اللغة بالمسمّى اللي الشركات بتفهمه: A2، B1، B2، C1.","لو لغتك التانية أضعف من الإنجليزي، قدّم على الحسابات اللي بتطلب مستواها بالظبط.","الفويس نوت لازم يكون بلغة الحساب نفسه."]},{"h2":"لغات مفيش عليها وظائف دلوقتي","paragraphs":["الألماني والهولندي والإيطالي والبرتغالي بيدفعوا أعلى من الكل، لكن مفيش حسابات مفتوحة عليهم في الوقت الحالي. الصفحات دي بتتفتح لوحدها أول ما وظيفة بلغة منهم تتنشر، ومش بنعمل صفحة فاضية."]},{"h2":"وظائف باللغات مفتوحة دلوقتي","roles":true}]},"en":{"title":"French, Spanish and German call centre jobs in Egypt | QuickHire","description":"Call centre roles in Cairo for languages other than English: French, Spanish, German, Dutch, Italian and Portuguese accounts. Higher pay, with shift and location on every listing.","h1":"Call centre jobs for languages other than English","intro":"Accounts that run in French, Spanish or German pay more than English ones, because far fewer people in Egypt speak them than the companies need. Every role below is open, with the pay exactly as the employer wrote it.","sections":[{"h2":"Why the pay is higher","paragraphs":["One company might run twenty English accounts and one Spanish one. Each account needs a fixed number of people, and the number of Spanish speakers in Egypt is small, so the company pays more to keep them.","That makes your language the strongest card you hold. If you speak French or German at B2, you are in a different market from an English-only applicant."],"bullets":["Write your level in the labels employers use: A2, B1, B2, C1.","If your second language is weaker than your English, apply to the accounts that ask for your actual level.","The voice note has to be in the account's own language."]},{"h2":"Languages with no open roles today","paragraphs":["German, Dutch, Italian and Portuguese accounts pay the most of all, but none are open at the moment. Those pages switch on by themselves the day a role in that language is published, and we do not build an empty page in the meantime."]},{"h2":"Language roles open now","roles":true}]}},
  {"slug":"telesales","match":{"titleAny":["telesales","telemarketing","cold call","outbound","account executive","sales representative","sales agent"]},"ar":{"title":"وظائف تلي سيلز وكولد كولينج في مصر | QuickHire","description":"وظائف تلي سيلز وأوت باوند وكولد كولينج في القاهرة، بالأساسي والكوميشن مكتوبين. شيفتات ليل ونهار، والتقديم مجاني والشركة بتسمع فويس نوتك.","h1":"وظائف تلي سيلز وكولد كولينج","intro":"التلي سيلز مش خدمة عملاء. انت اللي بتبدأ المكالمة، والرقم اللي بتحققه هو اللي بيحدد فلوسك. الوظائف اللي تحت مكتوب فيها الأساسي والكوميشن كل واحد لوحده، عشان تعرف انت داخل على إيه.","sections":[{"h2":"الأساسي والكوميشن: اقرا الاتنين","paragraphs":["أغلب إعلانات التلي سيلز بتكتب رقم كبير في العنوان، والرقم ده بيكون الأساسي + الكوميشن لو حققت التارجت. يعني مش مضمون. الرقم المضمون هو الأساسي، وهو اللي بتدفع منه إيجارك.","في إعلانات هنا مكتوب فيها الأساسي لوحده، وفيه إعلانات مكتوب فيها الـ KPI بالجنيه. اسأل في الإنترفيو: كام الأساسي، وكام التارجت الشهري، وكام متوسط الكوميشن الحقيقي لآخر ٣ شهور."],"bullets":["لو الإعلان بيقول «لحد ٢٠ ألف»، اسأل: الأساسي كام؟","التارجت الشهري كام مكالمة أو كام بيعة؟","فيه probation؟ والمرتب بيتغير بعده بكام؟"]},{"h2":"الشيفت الليلي مش للكل","paragraphs":["حسابات أمريكا بتشتغل بالليل بتوقيت القاهرة، وفيه وظائف ليل ثابتة هنا ببدل. لو عندك مشكلة مع الليل، فيه وظائف صباحية ومسائية في نفس القائمة، والشيفت مكتوب في كل إعلان."]},{"h2":"وظائف تلي سيلز مفتوحة دلوقتي","roles":true},{"h2":"قبل الإنترفيو","bullets":["جهّز جملة واحدة عن نفسك باللغة اللي الحساب بيتكلمها.","اسأل عن الكوميشن بالجنيه، مش بالنسبة.","لو الوظيفة فيها عقارات أو مبيعات ميدانية، اسأل عن المواصلات والبدلات."]}]},"en":{"title":"Telesales and cold calling jobs in Egypt | QuickHire","description":"Telesales, outbound and cold calling roles open in Cairo, with the base and the commission written separately. Night and day shifts; free to apply.","h1":"Telesales and cold calling jobs","intro":"Telesales is not customer service. You open the call, and the number you hit decides your money. Every listing below separates the base from the commission, so you can see what you are actually walking into.","sections":[{"h2":"Base and commission: read both","paragraphs":["Most telesales adverts lead with one big number, and that number is base plus commission at target. Which means it is not guaranteed. The guaranteed part is the base, and the base is what pays your rent.","Some listings here give the base alone, and some price the KPIs in pounds. In the interview, ask three things: what the base is, what the monthly target is, and what commission actually averaged over the last three months."],"bullets":["If the advert says \"up to 20,000\", ask what the base is.","What is the monthly target, in calls or in sales?","Is there a probation period, and what does pay look like after it?"]},{"h2":"Night shifts are not for everyone","paragraphs":["US accounts run on Cairo nights, and some roles here are fixed nights with an allowance. If nights do not work for you, there are morning and evening roles in the same list, and every listing names its shift."]},{"h2":"Telesales roles open now","roles":true},{"h2":"Before the interview","bullets":["Prepare one sentence about yourself in the account's language.","Ask for commission in pounds, not in percentages.","If the role involves property or field sales, ask about transport and allowances."]}]}},
  {"slug":"real-estate-sales","match":{"titleAny":["property consultant","real estate","property advisor","broker"]},"ar":{"title":"وظائف عقارات ومبيعات عقارية في القاهرة الجديدة | QuickHire","description":"وظائف استشاري عقاري ومبيعات عقارات في القاهرة الجديدة، بالأساسي والكوميشن مكتوبين. شيفت صباحي، والتقديم مجاني.","h1":"وظائف مبيعات عقارية واستشاري عقاري","intro":"شغل العقارات في مصر مش مرتب ثابت وخلاص: الأساسي صغير والكوميشن هو الفلوس الحقيقية. الإعلانات اللي تحت مكتوب فيها الأساسي لوحده، والكوميشن لوحده، عشان تعرف انت داخل على إيه قبل ما تقابل حد.","sections":[{"h2":"الشغل نفسه","paragraphs":["انت بتقابل عملاء، بتوريهم وحدات، وبتقفل. الشركة بتديك leads أو بتدور انت على العميل، وده بيفرق كتير في فلوسك. اسأل في الإنترفيو: الليدز جاهزة ولا أنا اللي بجيبها؟","أغلب الشغل في القاهرة الجديدة وبيئة العمل صباحية، لكن فيه شركات بتشتغل السبت والخميس. اسأل عن أيام الراحة قبل ما توافق."],"bullets":["الأساسي كام؟ والكوميشن نسبة كام في المية من إيه بالظبط؟","الليدز من الشركة ولا مني؟","الكوميشن بيتدفع بعد إمضاء العقد ولا بعد التحصيل؟","فيه بدل مواصلات؟ الشغل ميداني ولا مكتبي؟"]},{"h2":"الفرق بين استشاري عقاري وكولد كولر","paragraphs":["الكولد كولر بيكلم أرقام طول اليوم عشان يلاقي حد مهتم. الاستشاري بيقابل الناس اللي مهتمة أصلاً ويقفل معاهم. الاتنين مبيعات، بس الأول شغله تليفوني والتاني شغله مقابلات. لو مش بتحب التليفون، دور على الاستشاري."]},{"h2":"وظائف عقارات مفتوحة دلوقتي","roles":true}]},"en":{"title":"Real estate sales and property consultant jobs in Cairo | QuickHire","description":"Property consultant and real estate sales roles open in New Cairo, with the base and the commission written separately. Morning shifts; free to apply.","h1":"Real estate sales and property consultant jobs","intro":"Property sales in Egypt is not a fixed salary: the base is small and the commission is the real money. The listings below separate the two, so you know what you are walking into before you meet anyone.","sections":[{"h2":"What the job is","paragraphs":["You meet buyers, you show units, you close. The company either hands you leads or you find your own, and that difference decides your income. Ask in the interview whether the leads are supplied.","Most of this work sits in New Cairo and runs on day shifts, but some developers work Saturday to Thursday. Ask which days off the role has before you agree to anything."],"bullets":["What is the base, and what percentage of what does the commission take?","Are leads supplied by the company or found by me?","Is commission paid on signing or on collection?","Is there a transport allowance, and is the work office-based or in the field?"]},{"h2":"Property consultant versus cold caller","paragraphs":["A cold caller dials numbers all day looking for someone interested. A consultant meets people who are already interested and closes them. Both are sales, but one is a phone job and the other is a meeting job. If you dislike the phone, aim at the consultant roles."]},{"h2":"Property roles open now","roles":true}]}},
  {"slug":"night-shift","match":{"shiftAny":["night"]},"ar":{"title":"وظائف شيفت ليلي في القاهرة ببدل | QuickHire","description":"وظائف كول سنتر وتلي سيلز بشيفت ليلي في القاهرة، بالمرتب والبدل مكتوبين. ميناسبة لناس معينة، والتقديم مجاني.","h1":"وظائف بشيفت ليلي","intro":"الشيفت الليلي مش عيب ولا ميزة، هو اختيار. ناس بتفضله لأنه بيوفر النهار، وناس بتقدر تشتغل فيه أحسن من الصبح. الوظائف اللي تحت كلها ليل، والبدل مكتوب في الإعلان لو موجود.","sections":[{"h2":"اسأل عن البدل والمواصلات","paragraphs":["الشركات عادةً بتدفع بدل شيفت للّيل، وممكن توفر مواصلات في وقت متأخر. الرقم اللي في الإعلان مش دايمًا شامل البدل، فاسأل: البدل جوه الرقم ولا فوقه؟","لو الشركة مش بتوفر مواصلات، احسب تكلفة الرجوع بالليل في فلوسك قبل ما توافق."],"bullets":["بدل الليل كام بالجنيه؟","فيه مواصلات للرجوع بعد منتصف الليل؟","الشيفت ثابت ولا بيتغير كل شهر؟"]},{"h2":"وظائف ليل مفتوحة دلوقتي","roles":true}]},"en":{"title":"Night shift jobs in Cairo with a shift allowance | QuickHire","description":"Call centre and telesales roles on fixed night shifts in Cairo, with the pay and any allowance written on the listing. Free to apply.","h1":"Night shift jobs in Cairo","intro":"A night shift is not a mark against a job or a perk of one. It is a choice: some people keep their days free, and some simply work better at night. Every role below is a night role, with any allowance named on the listing.","sections":[{"h2":"Ask about the allowance and the ride home","paragraphs":["Employers usually pay a shift allowance for nights, and some provide transport at the end of it. The number on the listing does not always include the allowance, so ask whether it sits inside the figure or on top.","If the company does not provide transport, price the trip home at that hour before you say yes."],"bullets":["How much is the night allowance, in pounds?","Is there transport home after midnight?","Is the shift fixed, or does it rotate every month?"]},{"h2":"Night roles open now","roles":true}]}},
  {"slug":"cairo","match":{"cities":["cairo","maadi","nasr city","heliopolis","new cairo","downtown","sheraton"]},"ar":{"title":"وظائف القاهرة: كول سنتر ومبيعات | QuickHire","description":"وظائف في القاهرة شغالة دلوقتي: كول سنتر ومبيعات وخدمة عملاء، بالمرتب والمكان والشيفت. المعادي ومدينة نصر ومصر الجديدة والتجمع.","h1":"وظائف في القاهرة","intro":"كل وظيفة هنا في القاهرة، ومكتوب في الإعلان المنطقة بالظبط: المعادي، مدينة نصر، مصر الجديدة، وسط البلد، التجمع، أو شيراتون المطار. عشان تحسب مشوارك قبل ما تقدم.","sections":[{"h2":"المناطق اللي فيها شغل أكتر","paragraphs":["المعادي ومدينة نصر والتجمع هي أكتر مناطق فيها كول سنتر في القاهرة، لأن مراكز الاتصال بتتجمع في مبانٍ إدارية هناك. الوظائف القريبة منك بتوفر عليك مواصلات ووقت، وده بيفرق في الشهر أكتر من ٥٠٠ جنيه.","قبل ما تقدم، شوف المسافة من بيتك لساعة الشغل. ساعة في الطريق رايح وساعة جاي مش حاجة صغيرة على شيفت ٩ ساعات."]},{"h2":"وظائف القاهرة المفتوحة دلوقتي","roles":true}]},"en":{"title":"Jobs in Cairo: call centre, sales and support | QuickHire","description":"Open jobs in Cairo with the pay, the district and the shift on every listing. Maadi, Nasr City, Heliopolis, Downtown, New Cairo and Sheraton.","h1":"Jobs in Cairo","intro":"Every role here is in Cairo, and each listing names the district: Maadi, Nasr City, Heliopolis, Downtown, New Cairo or Sheraton El Matar. Work out the commute before you apply, not after you are hired.","sections":[{"h2":"Where the work actually is","paragraphs":["Maadi, Nasr City and New Cairo hold most of Cairo's contact centre floors, because the buildings there were built for them. A role near home saves you both fares and hours, and over a month that is worth more than a small difference in pay.","Before applying, look at the trip from your door to the shift start. An hour each way is not a small thing on top of a nine-hour shift."]},{"h2":"Cairo roles open now","roles":true}]}},
  {"slug":"remote","match":{"locationAny":["remote","work from home","wfh","from home"]},"ar":{"title":"شغل من البيت في مصر: كول سنتر وخدمة عملاء | QuickHire","description":"وظائف شغل من البيت في مصر: كول سنتر وخدمة عملاء أونلاين، بالمرتب والشروط مكتوبين. الوظائف بتتفتح أول ما الشركات تنشر.","h1":"شغل من البيت","intro":"الشغل من البيت في مصر بقى موجود فعلاً، بس مش كل وظيفة بتقول أونلاين هي أونلاين. بعضها هجين: تدريب في المكتب وبعدها من البيت. الإعلانات هنا بتقول الشكل بالظبط، والمرتب زي ما الشركة كتبته.","sections":[{"h2":"اسأل ٣ أسئلة قبل ما توافق","paragraphs":["الشغل من البيت بيوفر مواصلات، بس بيحمّلك نت وكهرباء ومكان هادي. اسأل: فيه بدل نت؟ التدريب فين؟ وهل الشغل من البيت نهائي ولا بيتغير بعد ٣ شهور؟"],"bullets":["الشغل من البيت نهائي ولا هجين؟","فيه بدل نت أو كهرباء؟","الشركة بتوفر اللابتوب والهيدست؟","المرتب بيقل لو من البيت؟"]},{"h2":"وظائف من البيت مفتوحة دلوقتي","roles":true}]},"en":{"title":"Work from home jobs in Egypt: call centre and support | QuickHire","description":"Work from home call centre and customer service roles in Egypt, with the pay and the terms written on the listing. Pages open as employers publish roles.","h1":"Work from home jobs in Egypt","intro":"Remote work exists in Egypt, but not every job that says online is remote. Some are hybrid: training in the office, then home. The listings here say which, and the pay is the employer's own wording.","sections":[{"h2":"Three questions before you agree","paragraphs":["Working from home saves the commute and costs you internet, electricity and a quiet room. Ask whether there is an allowance, where the training happens, and whether home is permanent or gets reviewed after three months."],"bullets":["Is the role fully remote or hybrid?","Is there an internet or electricity allowance?","Does the company provide the laptop and the headset?","Is the pay lower for the remote version of the role?"]},{"h2":"Remote roles open now","roles":true}]}},
  {"slug":"giza","match":{"cities":["giza","smart village","dokki","mohandessin","haram","sheikh zayed","6th of october"]},"ar":{"title":"وظائف الجيزة: كول سنتر ومبيعات | QuickHire","description":"وظائف في الجيزة شغالة دلوقتي، وفي قرية سمارت فيلدج والدقي والهرم، بالمرتب والمكان والشيفت مكتوبين.","h1":"وظائف في الجيزة","intro":"الجيزة فيها مراكز اتصال في سمارت فيلدج وغيرها، ومكتوب في كل إعلان المنطقة بالظبط عشان تحسب مشوارك.","sections":[{"h2":"قبل ما تقدم","paragraphs":["لو الشغل في سمارت فيلدج، المشوار من الجيزة نفسها أسهل بكتير من القاهرة. اسأل عن المواصلات، لأن بعض الشركات بتوفرها وبعضها لأ."]},{"h2":"وظائف الجيزة المفتوحة دلوقتي","roles":true}]},"en":{"title":"Jobs in Giza: call centre, sales and support | QuickHire","description":"Open jobs in Giza, including Smart Village, with the pay, the district and the shift on every listing.","h1":"Jobs in Giza","intro":"Giza holds several contact centre floors, Smart Village among them, and every listing names the district so you can price the commute.","sections":[{"h2":"Before you apply","paragraphs":["For a Smart Village role, the trip from Giza is far shorter than from Cairo. Ask whether the company runs transport, because some do and some do not."]},{"h2":"Giza roles open now","roles":true}]}},
  {"slug":"alexandria","match":{"cities":["alexandria","اسكندرية","الاسكندرية","sidi gaber","smouha"]},"ar":{"title":"وظائف اسكندرية: كول سنتر وخدمة عملاء | QuickHire","description":"وظائف في اسكندرية لكول سنتر وخدمة عملاء، بالمرتب والمكان والشيفت. الصفحة بتتفتح أول ما وظيفة في اسكندرية تتنشر.","h1":"وظائف في اسكندرية","intro":"سوق الكول سنتر في اسكندرية أصغر من القاهرة بكتير، وأغلب الوظائف فيه بتبقى في شركات بتخدم حسابات أوروبية. الصفحة دي بتعرض الوظائف الاسكندرانية بس، ومفيش فيها وظيفة من القاهرة.","sections":[{"h2":"لو مفيش وظيفة اسكندرية دلوقتي","paragraphs":["بعض الناس بتقبل تشتغل من القاهرة وتسافر أو تنقل. لو ده مش مناسب ليك، متقدمش على وظيفة في القاهرة على أمل إنها تتحول لاسكندرية: الشغل في المكان المكتوب في الإعلان."]},{"h2":"وظائف اسكندرية المفتوحة دلوقتي","roles":true}]},"en":{"title":"Jobs in Alexandria: call centre and customer service | QuickHire","description":"Call centre and customer service jobs in Alexandria, with the pay, the location and the shift on every listing. The page opens as roles are published.","h1":"Jobs in Alexandria","intro":"Alexandria's contact centre market is much smaller than Cairo's, and most of it serves European accounts. This page carries Alexandria roles only, not Cairo ones relabelled.","sections":[{"h2":"If nothing is open here today","paragraphs":["Some people take a Cairo role and commute or relocate. If that is not you, do not apply to a Cairo listing hoping it turns into an Alexandria job: the work is where the listing says it is."]},{"h2":"Alexandria roles open now","roles":true}]}},
  {"slug":"french","match":{"languages":["French"]},"ar":{"title":"وظائف كول سنتر بالفرنساوي في القاهرة | QuickHire","description":"وظائف كول سنتر بالفرنساوي في القاهرة، بالمرتب والمكان والشيفت. الفرنساوي بيدفع أكتر من الإنجليزي، والتقديم مجاني.","h1":"وظائف كول سنتر بالفرنساوي","intro":"الحسابات الفرنساوية في القاهرة بتدفع أكتر من الإنجليزية، لأن عدد اللي بيتكلموا فرنساوي بمستوى شغل قليل. الوظائف اللي تحت كلها فرنساوي، والمرتب مكتوب فيها.","sections":[{"h2":"مستوى الفرنساوي المطلوب","paragraphs":["أغلب الحسابات بتطلب B2 أو أعلى، لأنك هتتكلم مع عميل فرنساوي في موضوع ممكن يكون فيه فلوس. المستوى بيبان في الفويس نوت، فسجله بالفرنساوي."],"bullets":["سجل الفويس نوت بالفرنساوي، مش بالإنجليزي.","اكتب مستواك بالمسمّى: B1، B2، C1.","لو عندك شهادة DELF أو TCF، حطها في الـ CV."]},{"h2":"وظائف فرنساوي مفتوحة دلوقتي","roles":true}]},"en":{"title":"French-speaking call centre jobs in Cairo | QuickHire","description":"French call centre roles open in Cairo, with the pay, the location and the shift on every listing. French accounts pay more than English ones.","h1":"French-speaking call centre jobs","intro":"French accounts in Cairo pay more than English ones, because far fewer people here speak French at a working level. Every role below is a French account, with the pay as the employer wrote it.","sections":[{"h2":"The level employers ask for","paragraphs":["Most ask for B2 or above, because you will be speaking to a French customer about something that may involve money. Your level shows in the voice note, so record it in French."],"bullets":["Record the voice note in French, not in English.","Write your level the way employers label it: B1, B2, C1.","If you hold DELF or TCF, put it on the CV."]},{"h2":"French roles open now","roles":true}]}},
  {"slug":"spanish","match":{"languages":["Spanish"]},"ar":{"title":"وظائف كول سنتر بالاسباني في القاهرة | QuickHire","description":"وظائف كول سنتر بالاسباني في القاهرة، بالمرتب والمكان والشيفت. حسابات اسبانيا وأمريكا اللاتينية بتدفع أكتر من الإنجليزي.","h1":"وظائف كول سنتر بالاسباني","intro":"الاسباني من اللغات اللي بتدفع أكتر في السوق المصري، لأن عدد اللي بيتكلموه قليل والشركات محتاجة تغطي حسابات اسبانيا وأمريكا اللاتينية. الوظائف هنا كلها اسباني.","sections":[{"h2":"قبل ما تقدم","paragraphs":["فرق كبير بين اسباني المكسيك واسبانيا في المفردات، والعميل بيلاحظ. اسأل الحساب بيخدم أنهي سوق، وسجل الفويس نوت بنفس المستوى اللي هتتكلم بيه."]},{"h2":"وظائف اسباني مفتوحة دلوقتي","roles":true}]},"en":{"title":"Spanish-speaking call centre jobs in Cairo | QuickHire","description":"Spanish call centre roles open in Cairo, with pay, location and shift on every listing. Spanish accounts pay more than English ones.","h1":"Spanish-speaking call centre jobs","intro":"Spanish is one of the better-paid languages in the Egyptian market, because few people here speak it and companies still have to cover Spain and Latin America. Every role here is a Spanish account.","sections":[{"h2":"Before you apply","paragraphs":["Mexican and European Spanish differ enough in vocabulary that a customer notices. Ask which market the account serves, and record the voice note at the level you would actually work at."]},{"h2":"Spanish roles open now","roles":true}]}},
  {"slug":"german","match":{"languages":["German"]},"ar":{"title":"وظائف كول سنتر بالألماني في مصر | QuickHire","description":"وظائف كول سنتر بالألماني في مصر: أعلى مرتب في السوق لأن عدد المتكلمين قليل. الصفحة بتتفتح أول ما وظيفة ألماني تتنشر.","h1":"وظائف كول سنتر بالألماني","intro":"الألماني أغلى لغة في سوق الكول سنتر المصري، لأن الشركات محتاجة تغطي حسابات ألمانيا والنمسا وسويسرا وعدد اللي بيتكلموا ألماني في مصر قليل جدًا. الوظائف هنا ألماني بس.","sections":[{"h2":"مستوى الألماني","paragraphs":["الحسابات الألمانية بتطلب B2 أو أعلى، وممكن تعمل إنترفيو بالكامل بالألماني. لو مستواك B1، فيه شركات بتقبل بشرط اجتياز تدريب، فاسأل."],"bullets":["سجل الفويس نوت بالألماني.","شهادة Goethe أو TestDaF بتفرق في الفرز.","اسأل الحساب بيخدم ألمانيا ولا النمسا ولا سويسرا."]},{"h2":"وظائف ألماني مفتوحة دلوقتي","roles":true}]},"en":{"title":"German-speaking call centre jobs in Egypt | QuickHire","description":"German call centre roles in Egypt, the best-paid language in the market because so few people speak it. The page opens as roles are published.","h1":"German-speaking call centre jobs","intro":"German is the most expensive language in Egypt's contact centre market, because companies need to cover Germany, Austria and Switzerland and very few people here speak German. Every role here is a German account.","sections":[{"h2":"The level employers ask for","paragraphs":["German accounts ask for B2 or above, and the interview may run entirely in German. Some employers take B1 with a training condition, so it is worth asking."],"bullets":["Record the voice note in German.","A Goethe or TestDaF certificate moves you up the shortlist.","Ask whether the account serves Germany, Austria or Switzerland."]},{"h2":"German roles open now","roles":true}]}},
  {"slug":"italian","match":{"languages":["Italian"]},"ar":{"title":"وظائف كول سنتر بالايطالي في مصر | QuickHire","description":"وظائف كول سنتر بالايطالي في مصر، بالمرتب والمكان. الصفحة بتتفتح أول ما وظيفة ايطالي تتنشر.","h1":"وظائف كول سنتر بالايطالي","intro":"الحسابات الايطالية في القاهرة بتدفع أعلى من الإنجليزية، والشركات اللي بتشتغل مع ايطاليا بتحتاج ناس بتتكلم ايطالي بمستوى شغل. الوظائف هنا ايطالي بس.","sections":[{"h2":"قبل ما تقدم","paragraphs":["اسأل عن الحساب: خدمة عملاء ولا مبيعات؟ المبيعات بالايطالي بتدفع أكتر بس بتطلب شخصية مختلفة. وسجل الفويس نوت بالايطالي."]},{"h2":"وظائف ايطالي مفتوحة دلوقتي","roles":true}]},"en":{"title":"Italian-speaking call centre jobs in Egypt | QuickHire","description":"Italian call centre roles in Egypt, with the pay and the location on every listing. The page opens as roles are published.","h1":"Italian-speaking call centre jobs","intro":"Italian accounts in Cairo pay above English ones, and companies working with Italy need people who can hold a working conversation in Italian. Every role here is an Italian account.","sections":[{"h2":"Before you apply","paragraphs":["Ask what the account is: service or sales. Italian sales pays more but asks for a different temperament. And record the voice note in Italian."]},{"h2":"Italian roles open now","roles":true}]}},
  {"slug":"dutch","match":{"languages":["Dutch"]},"ar":{"title":"وظائف كول سنتر بالهولندي في مصر | QuickHire","description":"وظائف كول سنتر بالهولندي في مصر، من أعلى المرتبات في السوق. الصفحة بتتفتح أول ما وظيفة هولندي تتنشر.","h1":"وظائف كول سنتر بالهولندي","intro":"الهولندي من أعلى اللغات سعرًا في مصر، لأن عدد المتكلمين قليل جدًا والشركات بتدفع عشان تحافظ عليهم. الوظائف هنا هولندي بس.","sections":[{"h2":"قبل ما تقدم","paragraphs":["ممكن الشركة تطلب منك تشتغل بهولندي وإنجليزي في نفس الشيفت. اسأل نسبة كل لغة في الشغل، وسجل الفويس نوت بالهولندي."]},{"h2":"وظائف هولندي مفتوحة دلوقتي","roles":true}]},"en":{"title":"Dutch-speaking call centre jobs in Egypt | QuickHire","description":"Dutch call centre roles in Egypt, among the best-paid in the market. The page opens as roles are published.","h1":"Dutch-speaking call centre jobs","intro":"Dutch is one of the most expensive languages in Egypt, because very few people speak it and companies pay to keep the ones who do. Every role here is a Dutch account.","sections":[{"h2":"Before you apply","paragraphs":["Some employers mix Dutch and English inside the same shift. Ask what the split is, and record the voice note in Dutch."]},{"h2":"Dutch roles open now","roles":true}]}},
  {"slug":"portuguese","match":{"languages":["Portuguese"]},"ar":{"title":"وظائف كول سنتر بالبرتغالي في مصر | QuickHire","description":"وظائف كول سنتر بالبرتغالي في مصر، بالمرتب والمكان والشيفت. الصفحة بتتفتح أول ما وظيفة برتغالي تتنشر.","h1":"وظائف كول سنتر بالبرتغالي","intro":"البرتغالي أقل انتشارًا في السوق المصري، والحسابات اللي بتشتغل مع البرازيل أو البرتغال بتحتاج ناس بتتكلمه بمستوى شغل. الوظائف هنا برتغالي بس.","sections":[{"h2":"قبل ما تقدم","paragraphs":["البرتغالي البرازيلي والأوروبي مختلفين في النطق والمفردات. اسأل الحساب بيخدم أنهي سوق، وسجل الفويس نوت بنفس النطق."]},{"h2":"وظائف برتغالي مفتوحة دلوقتي","roles":true}]},"en":{"title":"Portuguese-speaking call centre jobs in Egypt | QuickHire","description":"Portuguese call centre roles in Egypt, with the pay, location and shift on every listing. The page opens as roles are published.","h1":"Portuguese-speaking call centre jobs","intro":"Portuguese is rare in the Egyptian market, and accounts serving Brazil or Portugal need people who can work in it. Every role here is a Portuguese account.","sections":[{"h2":"Before you apply","paragraphs":["Brazilian and European Portuguese differ in accent and vocabulary. Ask which market the account serves, and record the voice note in that accent."]},{"h2":"Portuguese roles open now","roles":true}]}},
];
// ─── end job hubs ───

const STATIC_PAGES = [
  { loc: "/", changefreq: "daily", priority: "1.0" },
  { loc: "/offers", changefreq: "hourly", priority: "0.9" },
  { loc: "/how-it-works", changefreq: "monthly", priority: "0.7" },
  { loc: "/prep", changefreq: "monthly", priority: "0.6" },
  { loc: "/referrals", changefreq: "monthly", priority: "0.6" },
  { loc: "/employer", changefreq: "monthly", priority: "0.7" },
  { loc: "/newsletter", changefreq: "weekly", priority: "0.7" },
  { loc: "/about", changefreq: "monthly", priority: "0.6", ar: "/ar/about" },
  { loc: "/contact", changefreq: "monthly", priority: "0.5", ar: "/ar/contact" },
  { loc: "/resources", changefreq: "monthly", priority: "0.8" },
  { loc: "/salaries", changefreq: "daily", priority: "0.9", ar: "/ar/salaries" },
  { loc: "/resources/voice-note", changefreq: "monthly", priority: "0.8" },
  { loc: "/resources/voice-test", changefreq: "monthly", priority: "0.8" },
  { loc: "/resources/pay-line", changefreq: "monthly", priority: "0.8" },
  { loc: "/resources/advert-words", changefreq: "monthly", priority: "0.8" },
];

/** Every published issue, from the same file the pages and the email build read. */
const NEWSLETTER_ISSUES = (NEWSLETTER_ISSUE_DATA as { slug: string; publishedAt: string }[]).map((issue) => ({
  loc: `/newsletter/${escapeXml(issue.slug)}`,
  lastmod: issue.publishedAt,
}));

/** Same rule the hub page uses, so the sitemap and the page agree on what is live. */
function hubMatchesForSitemap(hub: any, role: any): boolean {
  const m = (hub && hub.match) || {};
  const title = `${role.title || ""} ${role.category || ""}`.toLowerCase();
  const location = String(role.location || "").toLowerCase();
  const language = String(role.language || "English").toLowerCase();
  const shift = String(role.shift_type || "").toLowerCase();
  const anyOf = (list: string[] | undefined, value: string) =>
    !list || list.some((item) => value.includes(String(item).toLowerCase()));
  if (m.languages && !m.languages.some((l: string) => String(l).toLowerCase() === language)) return false;
  if (m.notLanguages && m.notLanguages.some((l: string) => String(l).toLowerCase() === language)) return false;
  if (!anyOf(m.cities, location)) return false;
  if (!anyOf(m.locationAny, location)) return false;
  if (!anyOf(m.shiftAny, shift)) return false;
  if (!anyOf(m.titleAny, title)) return false;
  return true;
}

function escapeXml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Sitemap built from the live offers table on every request, so a role appears
 * the moment it goes live and disappears the moment it is closed or archived.
 * The origin comes from the request, so a move to a custom domain needs no edit.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const configured = process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN;
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host =
    (req.headers["x-forwarded-host"] as string) ||
    (req.headers.host as string) ||
    "quickhire-egypt.vercel.app";
  const origin = configured ? configured.replace(/\/+$/, "") : `${proto}://${host}`;

  try {
    const supabaseUrl =
      process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "https://nwkztzuwmrceixlnkuui.supabase.co";
    const supabaseKey =
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    let offerUrls: { loc: string; lastmod: string; priority: string }[] = [];
    // Kept for the hub check below: a hub is only listed once it carries a live role.
    let activeRows: any[] = [];

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
      const { data: offers, error } = await supabase
        .from("offers")
        .select("slug, status, updated_at, created_at, title, category, language, location, shift_type")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(5000);

      if (error) console.error("[sitemap] offers query failed:", error.message);
      activeRows = (offers ?? []) as any[];
      offerUrls = (offers ?? [])
        .filter((o: { slug?: string | null }) => Boolean(o.slug))
        .map((offer: { slug: string; updated_at?: string | null; created_at?: string | null }) => ({
          loc: `/offers/${escapeXml(offer.slug)}`,
          lastmod: (offer.updated_at || offer.created_at || new Date().toISOString()).split("T")[0],
          priority: "0.9",
        }));
    }

    const today = new Date().toISOString().split("T")[0];
    const staticEntriesExtra: { loc: string; changefreq: string; priority: string }[] = [];

    // Arabic pages, each with the English twin it alternates with. Both were
    // checked with curl: 200, Arabic title, lang="ar" dir="rtl", Arabic copy in
    // the first HTML.
    const arabicPairs: { loc: string; en: string; lastmod?: string; xDefault?: string }[] = [
      { loc: "/ar", en: "/" },
      { loc: "/ar/offers", en: "/offers" },
      // The hubs are listed below, from the live roles: a hub with nothing open
      // answers 404, so listing it here would be a sitemap full of dead pages.
      { loc: "/ar/salaries", en: "/salaries" },
      { loc: "/ar/about", en: "/about" },
      { loc: "/ar/contact", en: "/contact" },
      { loc: "/ar/resources", en: "/resources" },
      { loc: "/ar/prep", en: "/prep" },
    ];
    // Every open role also gets an Arabic twin, paired with its English page.
    const arRolePairs = offerUrls.map((o) => ({
      loc: `/ar${o.loc}`,
      en: o.loc,
      lastmod: o.lastmod,
      // A role page's x-default is its English page, the same pair its own head declares.
      xDefault: o.loc,
    }));
    for (const pair of arRolePairs) arabicPairs.push(pair);

    // Hubs, both languages, only where a live role matches the hub's own rule.
    const liveHubSlugs = (JOB_HUBS as any[])
      .filter((hub) => (activeRows as any[]).some((row) => hubMatchesForSitemap(hub, row)))
      .map((hub) => hub.slug);
    for (const slug of liveHubSlugs) {
      arabicPairs.push({ loc: `/ar/jobs/${slug}`, en: `/jobs/${slug}` });
      staticEntriesExtra.push({ loc: `/jobs/${slug}`, changefreq: "daily", priority: "0.8" });
    }

    const arabicEntries = arabicPairs.map(
      (p) => `  <url>
    <loc>${origin}${p.loc}</loc>
    <lastmod>${p.lastmod || today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <xhtml:link rel="alternate" hreflang="ar-EG" href="${origin}${p.loc}" />
    <xhtml:link rel="alternate" hreflang="en" href="${origin}${p.en}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${p.xDefault || p.loc}" />
  </url>`
    );


    // The English home and job list are served from the static shell, so their
    // link back to the Arabic twin lives here, where it cannot be lost: the
    // sitemap declares the pair from both sides.
    const englishTwins: Record<string, string> = { "/": "/ar", "/offers": "/ar/offers" };
    const staticEntries = [...STATIC_PAGES, ...staticEntriesExtra].map((p) => {
      const ar = englishTwins[p.loc];
      const alternates = ar
        ? `
    <xhtml:link rel="alternate" hreflang="en" href="${origin}${p.loc}" />
    <xhtml:link rel="alternate" hreflang="ar-EG" href="${origin}${ar}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${ar}" />`
        : "";
      return `  <url>
    <loc>${origin}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>${alternates}
  </url>`;
    });

    const newsletterEntries = NEWSLETTER_ISSUES.map(
      (issue) => `  <url>
    <loc>${origin}${issue.loc}</loc>
    <lastmod>${issue.lastmod}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.6</priority>
  </url>`
    );

    const offerEntries = offerUrls.map(
      (o) => `  <url>
    <loc>${origin}${o.loc}</loc>
    <lastmod>${o.lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${o.priority}</priority>
  </url>`
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...staticEntries, ...arabicEntries, ...newsletterEntries, ...offerEntries].join("\n")}
</urlset>`;

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=1800, stale-while-revalidate=3600");
    res.status(200).send(xml);
  } catch (err) {
    console.error("[sitemap] failed:", err);
    res.status(500).send("Sitemap temporarily unavailable.");
  }
}
