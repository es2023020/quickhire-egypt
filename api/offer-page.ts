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

// ─── email: generated from api/_email.ts, do not edit here ───
import { randomFillSync as emailRandomFillSync } from "node:crypto";
// Transactional email. Self-contained on purpose: a module imported into an api/
// function is not bundled the way the app is, so this file is copied into each
// function that sends mail by scripts/sync-email.mjs and checked by --check.
//
// Provider: Resend, behind one small adapter so it can be swapped without
// touching a template. Env:
//   RESEND_API_KEY   - the key
//   EMAIL_FROM       - "QuickHire <jobs@quickhire-eg.com>" once the domain is
//                      verified; defaults to Resend's test sender until then
//   EMAIL_REPLY_TO   - defaults to quickhireg@gmail.com, the inbox a person reads
//   SITE_ORIGIN      - absolute links in the mail

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const EMAIL_TIMEOUT_MS = 8000;
const DEFAULT_FROM = "QuickHire <onboarding@resend.dev>";
const DEFAULT_REPLY_TO = "quickhireg@gmail.com";

// Arabic inside an English line can reorder around punctuation. Isolating the
// run keeps a name, a city or a number where the writer put it.
const RLI = "\u2067";
const PDI = "\u2069";
/** 2026-12-20 becomes 20 December 2026: a candidate should never read a raw ISO date. */
function readableDate(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!iso) return text;
  const [, y, m, d] = iso;
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const month = months[Number(m) - 1];
  if (!month) return text;
  return `${Number(d)} ${month} ${y}`;
}

function isolateName(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  return /[\u0600-\u06FF]/.test(text) ? `${RLI}${text}${PDI}` : text;
}

function emailConfig() {
  const origin = (process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN || "https://quickhire-egypt.vercel.app").replace(/\/$/, "");
  return {
    apiKey: (process.env.RESEND_API_KEY || "").trim(),
    from: (process.env.EMAIL_FROM || "").trim() || DEFAULT_FROM,
    replyTo: (process.env.EMAIL_REPLY_TO || "").trim() || DEFAULT_REPLY_TO,
    origin,
  };
}

/**
 * Whether a message can reach someone who is not the account owner.
 *
 * Resend's own test sender (onboarding@resend.dev) only ever delivers to the
 * account that owns the key. Anything collected while that is the sender is a
 * list of people who will never receive a word, so callers that collect
 * addresses must ask this first and stay closed until a real domain is verified.
 */
function emailDeliversToAnyone(): boolean {
  const { apiKey, from } = emailConfig();
  if (!apiKey) return false;
  const address = (from.match(/<([^>]+)>/)?.[1] || from).trim().toLowerCase();
  const domain = address.split("@")[1] || "";
  if (!domain) return false;
  return domain !== "resend.dev" && !domain.endsWith(".resend.dev");
}

type EmailResult = { ok: boolean; id?: string; error?: string; skipped?: boolean };

async function sendEmail(message: { to: string; subject: string; html: string; text: string }): Promise<EmailResult> {
  const { apiKey, from, replyTo } = emailConfig();
  if (!apiKey) {
    console.warn("[QuickHire Email] RESEND_API_KEY is not set; nothing sent to", message.to);
    return { ok: false, skipped: true, error: "Email is not configured." };
  }
  if (!message.to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(message.to)) {
    return { ok: false, error: "No valid recipient address." };
  }
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [message.to],
        reply_to: replyTo,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("[QuickHire Email] provider refused:", res.status, body?.message || body?.error || "");
      return { ok: false, error: body?.message || `Provider returned ${res.status}` };
    }
    return { ok: true, id: body?.id };
  } catch (err) {
    const message_ = err instanceof Error ? err.message : String(err);
    console.error("[QuickHire Email] send failed:", message_);
    return { ok: false, error: message_ };
  }
}

// ── Layout ───────────────────────────────────────────────────────────────────
// Same colours and type as the site, built for a phone: one column, no images to
// load, nothing that collapses into a mess in Gmail.

function emailEscapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type EmailBlock = { text: string } | { button: { label: string; href: string } } | { detail: { label: string; value: string }[] };

function renderEmail(options: {
  preheader: string;
  heading: string;
  blocks: EmailBlock[];
  signoff?: string;
}): { html: string; text: string } {
  const { origin } = emailConfig();
  const parts: string[] = [];
  const textParts: string[] = [options.heading, ""];

  for (const block of options.blocks) {
    if ("text" in block) {
      parts.push(`<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7">${emailEscapeHtml(block.text)}</p>`);
      textParts.push(block.text, "");
    } else if ("detail" in block) {
      const rows = block.detail
        .map(
          (d) =>
            `<tr><td style="padding:6px 0;font-size:13px;color:#a1a1aa;width:38%">${emailEscapeHtml(d.label)}</td><td style="padding:6px 0;font-size:15px;color:#ffffff;font-weight:600">${emailEscapeHtml(d.value)}</td></tr>`
        )
        .join("");
      parts.push(
        `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;border-top:1px solid #27272a;border-bottom:1px solid #27272a">${rows}</table>`
      );
      textParts.push(block.detail.map((d) => `${d.label}: ${d.value}`).join("\n"), "");
    } else {
      parts.push(
        `<p style="margin:0 0 20px"><a href="${emailEscapeHtml(block.button.href)}" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;font-size:15px;padding:13px 22px;border-radius:12px;text-decoration:none">${emailEscapeHtml(block.button.label)}</a></p>`
      );
      textParts.push(`${block.button.label}: ${block.button.href}`, "");
    }
  }

  const signoff = options.signoff ?? "QuickHire";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${emailEscapeHtml(options.heading)}</title></head>
<body style="margin:0;padding:0;background:#08090b">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${emailEscapeHtml(options.preheader)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#08090b;padding:28px 16px">
<tr><td align="center">
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#0e1013;border:1px solid #1f2126;border-radius:18px;padding:28px 24px">
<tr><td style="padding-bottom:20px">
<span style="font-size:13px;letter-spacing:2px;color:#b6ff2e;font-weight:700">QUICKHIRE</span>
<span style="font-size:11px;letter-spacing:1.5px;color:#71717a;font-weight:600"> EGYPT</span>
</td></tr>
<tr><td><h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700">${emailEscapeHtml(options.heading)}</h1></td></tr>
<tr><td>${parts.join("")}</td></tr>
<tr><td style="padding-top:8px;font-size:14px;color:#a1a1aa">${emailEscapeHtml(signoff)}</td></tr>
<tr><td style="padding-top:18px;border-top:1px solid #1f2126;font-size:12px;line-height:1.6;color:#71717a">
Reply to this email and a person reads it.
<br /><a href="${origin}/offers" style="color:#b6ff2e;text-decoration:none">${origin}/offers</a>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = `${textParts.join("\n").trim()}\n\n${signoff}\n\nReply to this email and a person reads it.\n${origin}/offers\n`;
  return { html, text };
}

function firstName(fullName: string): string {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return parts[0] || "there";
}

function trackLink(origin: string, reference: string): string {
  return `${origin}/track?id=${encodeURIComponent(reference)}`;
}

// ── Templates ────────────────────────────────────────────────────────────────

function candidateConfirmationEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
  applicationId: string;
  reference: string;
  newsletterConfirmUrl?: string;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const link = trackLink(origin, input.applicationId.slice(-6));
  const { html, text } = renderEmail({
    preheader: `Your application for ${input.roleTitle} is in.`,
    heading: `Your application for ${input.roleTitle} is in`,
    blocks: [
      { text: `Hi ${isolateName(firstName(input.fullName))},` },
      { text: `Nothing else is needed from you right now. The ${input.company} team reviews applications and QuickHire tells you what happens next.` },
      { detail: [
        { label: "Role", value: input.roleTitle },
        { label: "Reference", value: input.reference },
        { label: "Your code", value: input.applicationId.slice(-6).toUpperCase() },
      ] },
      { text: "Keep the code above. You will need it to open your interview details if one is booked." },
      { button: { label: "See where your application stands", href: link } },
      { text: `If a different role fits you better, everything we have is at ${origin}/offers. Applying takes about two minutes.` },
      // The letter is offered here, in the one email an applicant already gets,
      // rather than as a marketing checkbox on the application form. Tapping the
      // button is the opt-in: no second confirmation.
      ...(input.newsletterConfirmUrl
        ? [
            { text: "One thing before you go. Every Sunday I send a short letter: the roles worth applying for that week, and one thing about this market nobody explains. It is free and it is short. If you want it, tap below. If not, ignore this and nothing changes." },
            { button: { label: "Send me the letter", href: input.newsletterConfirmUrl } },
          ]
        : []),
    ],
  });
  return { subject: `Your application for ${input.roleTitle}`, html, text };
}

function employerNewApplicationEmail(input: {
  company: string;
  candidateName: string;
  roleTitle: string;
  count: number;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const { html, text } = renderEmail({
    preheader: `${input.candidateName} applied for ${input.roleTitle}.`,
    heading: `${input.candidateName} applied for ${input.roleTitle}`,
    blocks: [
      { text: `Hi ${input.company} team,` },
      { text: `A new application came in today for ${input.roleTitle}.` },
      { text: "The CV, the voice note and the answers are on your pipeline. You can shortlist them, book the interview from inside the app, or pass." },
      { button: { label: "Open the pipeline", href: `${origin}/employer` } },
      { text: "We send the invitation and the gate pass to the candidate once you book, so you never need their number." },
    ],
    signoff: "QuickHire",
  });
  return { subject: `${input.candidateName} applied for ${input.roleTitle}`, html, text };
}

function interviewInvitationEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
  date: string;
  time: string;
  site: string;
  address: string;
  gatePass: string;
  applicationId: string;
  mapsUrl?: string | null;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const when = [readableDate(input.date), input.time].filter(Boolean).join(" at ");
  // A message built before the slot is filled must not read "..., " or "Interview booked: ."
  const subjectWhen = when ? `, ${when}` : "";
  const blocks: EmailBlock[] = [
    { text: `Hi ${isolateName(firstName(input.fullName))},` },
    { text: `Your interview for ${input.roleTitle} with ${input.company} is booked.` },
    { detail: [
      { label: "When", value: when },
      { label: "Where", value: [input.site, input.address].filter(Boolean).join(" - ") },
      { label: "Gate pass", value: input.gatePass },
    ] },
    { text: "Show the gate pass at the entrance. Bring your ID." },
  ];
  if (input.mapsUrl) blocks.push({ button: { label: "Open the location", href: input.mapsUrl } });
  blocks.push({ button: { label: "See your interview details", href: trackLink(origin, input.applicationId.slice(-6)) } });
  blocks.push({ text: "If you cannot make it, tell us from that page and we will move you to another wave." });
  const { html, text } = renderEmail({
    preheader: when ? `Interview booked: ${when}.` : `Interview booked for ${input.roleTitle}.`,
    heading: `Interview booked: ${input.roleTitle}`,
    blocks,
  });
  return { subject: `Interview booked: ${input.roleTitle}${subjectWhen}`, html, text };
}

function applicationRejectedEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const { html, text } = renderEmail({
    preheader: `About your application for ${input.roleTitle}.`,
    heading: `About your application for ${input.roleTitle}`,
    blocks: [
      { text: `Hi ${isolateName(firstName(input.fullName))},` },
      { text: `${input.company} has decided not to take your application for ${input.roleTitle} further.` },
      { text: "That is a decision about this role, not about you. Nothing in your file is closed to other employers on QuickHire, and you can apply again whenever something fits." },
      { button: { label: "See what else is open", href: `${origin}/offers` } },
    ],
  });
  return { subject: `About your application for ${input.roleTitle}`, html, text };
}

function offerExtendedEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
  salaryText: string;
  location: string;
  applicationId: string;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const { html, text } = renderEmail({
    preheader: `${input.company} would like to hire you for ${input.roleTitle}.`,
    heading: `${input.company} would like to hire you`,
    blocks: [
      { text: `Hi ${isolateName(firstName(input.fullName))},` },
      { text: `You have an offer for ${input.roleTitle}.` },
      { detail: [
        { label: "Pay", value: input.salaryText },
        { label: "Location", value: input.location },
      ] },
      { button: { label: "Accept or decline", href: trackLink(origin, input.applicationId.slice(-6)) } },
      { text: "Once you accept, the team calls you to agree a start date. If you decline, nothing else happens and you keep your place on the board." },
    ],
  });
  return { subject: `Offer: ${input.roleTitle} at ${input.company}`, html, text };
}

// ── Newsletter list ──────────────────────────────────────────────────────────
// The list lives in Resend, not in a table: it handles bounces and complaints,
// which is the whole reason a list should not be hand-rolled. Nobody is added
// until they click the link in their own inbox, and the link is signed so no
// storage is needed for the pending state.

function newsletterConfirmEmail(input: { email: string; origin: string; token: string }): { subject: string; html: string; text: string } {
  const confirmUrl = `${input.origin}/n/${input.token}`;
  const unsubscribeUrl = `${input.origin}/x/${input.token}`;
  const { html, text } = renderEmail({
    preheader: "One click and you are on the list.",
    heading: "One click and you are on the list",
    blocks: [
      { text: "You asked for the QuickHire letter: one short email a week with the roles worth your time in Egypt, and the pay exactly as the employer wrote it." },
      { button: { label: "Add me to the list", href: confirmUrl } },
      { text: "If you did not ask for this, ignore it. Nothing happens until you press that button." },
      { text: `Unsubscribe: ${unsubscribeUrl}` },
    ],
  });
  return { subject: "Confirm: the QuickHire letter", html, text };
}

function newsletterWelcomeEmail(input: { email: string; origin: string; token: string }): { subject: string; html: string; text: string } {
  const unsubscribeUrl = `${input.origin}/x/${input.token}`;
  const { html, text } = renderEmail({
    preheader: "You are on the list.",
    heading: "You are on the list",
    blocks: [
      { text: "The letter goes out on Sundays. One email, the roles that are actually open, and the pay as the employer gave it." },
      { button: { label: "Read the latest issue", href: `${input.origin}/newsletter` } },
      { text: `Unsubscribe: ${unsubscribeUrl}` },
    ],
  });
  return { subject: "You are on the QuickHire letter list", html, text };
}

// ── The subscriber list ──────────────────────────────────────────────────────
// The list is ours: one table, service-role only. Each row carries a short
// random token (12 base62 characters, about 70 bits) and the links in the mail
// are /n/<token> and /x/<token>. A token maps to exactly one address, cannot be
// guessed or walked, and never puts an address in a URL where it reads as spam.
//
// status: pending (asked, not confirmed) | confirmed (on the list) | unsubscribed
// Unsubscribed is permanent: an old confirmation link cannot undo it.

type NewsletterRow = { email: string; status: string; token: string | null };

const NEWSLETTER_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function newsletterNewToken(): string {
  // 12 characters of base62 from 12 random bytes, modulo-reduced. Collisions are
  // caught by the unique index; the caller retries once with a fresh value.
  const bytes = new Uint8Array(12);
  emailRandomFillSync(bytes);
  let out = "";
  for (let i = 0; i < 12; i++) out += NEWSLETTER_ALPHABET[bytes[i] % 62];
  return out;
}

async function newsletterRowByEmail(supabase: any, email: string): Promise<NewsletterRow | null> {
  const { data } = await supabase
    .from("newsletter_subscribers")
    .select("email, status, token")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return (data as NewsletterRow) || null;
}

async function newsletterRowByToken(supabase: any, token: string): Promise<NewsletterRow | null> {
  if (!/^[0-9A-Za-z]{8,32}$/.test(token)) return null;
  const { data } = await supabase
    .from("newsletter_subscribers")
    .select("email, status, token")
    .eq("token", token)
    .maybeSingle();
  return (data as NewsletterRow) || null;
}

// Puts a pending row in place and returns its token, so the email can carry a
// short link. Never mails an address that already unsubscribed.
async function newsletterEnsurePending(
  supabase: any,
  email: string,
  source: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  const address = email.trim().toLowerCase();
  if (!address) return { ok: false, error: "No address." };
  try {
    const existing = await newsletterRowByEmail(supabase, address);
    if (existing?.status === "unsubscribed") return { ok: false, error: "unsubscribed" };
    if (existing?.token) return { ok: true, token: existing.token };
    if (existing) {
      const token = newsletterNewToken();
      const { error } = await supabase
        .from("newsletter_subscribers")
        .update({ token, updated_at: new Date().toISOString() })
        .eq("email", address);
      return error ? { ok: false, error: error.message } : { ok: true, token };
    }
    const token = newsletterNewToken();
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: address, status: "pending", source, token, created_at: now, updated_at: now });
    if (error) {
      // A collision on the token is the only expected failure; retry once.
      if (/duplicate|unique/i.test(error.message)) {
        const retry = newsletterNewToken();
        const second = await supabase
          .from("newsletter_subscribers")
          .insert({ email: address, status: "pending", source, token: retry, created_at: now, updated_at: now });
        return second.error ? { ok: false, error: second.error.message } : { ok: true, token: retry };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, token };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function newsletterConfirmByToken(supabase: any, token: string): Promise<{ ok: boolean; email?: string; error?: string }> {
  try {
    const row = await newsletterRowByToken(supabase, token);
    if (!row) return { ok: false, error: "unknown" };
    if (row.status === "unsubscribed") return { ok: false, error: "unsubscribed", email: row.email };
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ status: "confirmed", confirmed_at: now, unsubscribed_at: null, updated_at: now })
      .eq("email", row.email);
    return error ? { ok: false, error: error.message } : { ok: true, email: row.email };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function newsletterUnsubscribeByToken(supabase: any, token: string): Promise<{ ok: boolean; email?: string; error?: string }> {
  try {
    const row = await newsletterRowByToken(supabase, token);
    if (!row) return { ok: false, error: "unknown" };
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ status: "unsubscribed", unsubscribed_at: now, updated_at: now })
      .eq("email", row.email);
    return error ? { ok: false, error: error.message } : { ok: true, email: row.email };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
// ─── end email ───

export const config = {
  runtime: "nodejs",
};

/**
 * Server-renders the head of a public role page so crawlers get real HTML:
 * title, description, canonical, Open Graph, Twitter card and JobPosting
 * structured data, all before any JavaScript runs. The SPA then hydrates on top.
 *
 * Rewritten from /offers/:slug in vercel.json. Unknown or closed roles get a
 * real 404 so dead listings drop out of search results instead of looking alive.
 */

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function requestOrigin(req: VercelRequest): string {
  // Set SITE_ORIGIN once the real domain is live; otherwise the request's own host,
  // so structured data is always absolute and always self-referential.
  const configured = process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN;
  if (configured) return configured.replace(/\/+$/, "");
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host =
    (req.headers["x-forwarded-host"] as string) ||
    (req.headers.host as string) ||
    "quickhire-egypt.vercel.app";
  return `${proto}://${host}`;
}

function trimTo(value: string, max: number): string {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** "EGP 18,000 to 20,000 per month, gross" -> {min,max,unit} for baseSalary. */
function parseSalary(text: string | null | undefined): { min?: number; max?: number; unit: string } | null {
  if (!text) return null;
  const raw = String(text);
  if (/discuss|negotiable|tbd/i.test(raw)) return null;
  const numbers = (raw.match(/\d[\d,.]*/g) || [])
    .map((n) => Number(n.replace(/[,.]/g, "")))
    .filter((n) => Number.isFinite(n) && n >= 100);
  if (!numbers.length) return null;
  const unit = /hour|hr/i.test(raw)
    ? "HOUR"
    : /day/i.test(raw)
    ? "DAY"
    : /week/i.test(raw)
    ? "WEEK"
    : /year|annual/i.test(raw)
    ? "YEAR"
    : "MONTH";
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  return numbers.length > 1 ? { min, max, unit } : { min, unit };
}

type OfferRow = {
  id: string;
  slug: string;
  title: string;
  company: string | null;
  location: string | null;
  salary_text: string | null;
  category: string | null;
  language: string | null;
  summary: string | null;
  description: string | null;
  requirements: unknown;
  created_at: string | null;
  updated_at: string | null;
  status: string | null;
  shift_type?: string | null;
};

/** Employers on QuickHire are published under a label, not a legal name. */
const ANON_EMPLOYER = /confidential|multinational|outsourcing leader|bpo|staffing partner/i;

/** The governorate a listing sits in. Cairo is the default, not an assumption about every role. */
function jobCity(location: string | null | undefined): { locality: string; region: string } {
  const text = String(location || "");
  if (/giza|smart village|dokki|mohandessin|haram|zayed|october/i.test(text))
    return { locality: "Giza", region: "Giza Governorate" };
  if (/alexandria|اسكندرية/i.test(text)) return { locality: "Alexandria", region: "Alexandria Governorate" };
  return { locality: "Cairo", region: "Cairo Governorate" };
}

/**
 * JobPosting for Google Jobs. The required fields are datePosted, description,
 * hiringOrganization, jobLocation (or jobLocationType for remote) and title;
 * validThrough, baseSalary, identifier and directApply are the ones that decide
 * whether a listing is shown well or at all.
 *
 * Two things this gets right that the first version did not: a remote role does
 * not claim a street address, and an employer published under a label is
 * declared "confidential" rather than given an invented company name, which is
 * what Google asks for when the employer is anonymous.
 */
function buildJobPosting(offer: OfferRow, origin: string, canonical: string) {
  const salary = parseSalary(offer.salary_text);
  const requirements = Array.isArray(offer.requirements)
    ? (offer.requirements as string[]).filter(Boolean)
    : typeof offer.requirements === "string"
    ? String(offer.requirements).split("\n").filter(Boolean)
    : [];

  const shift = String(offer.shift_type || "").trim();
  const facts = [shift ? `Shift: ${shift}.` : "", offer.language ? `Language: ${offer.language}.` : ""]
    .filter(Boolean)
    .join(" ");

  const descriptionParts = [
    `<p>${escapeHtml(offer.summary || `${offer.title} at ${offer.company || "a QuickHire employer"}.`)}</p>`,
    offer.description ? `<p>${escapeHtml(offer.description)}</p>` : "",
    requirements.length
      ? `<ul>${requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>`
      : "",
    facts ? `<p>${escapeHtml(facts)}</p>` : "",
    `<p>Apply on QuickHire Egypt with your CV and a 60-second voice note. The hiring team listens to the recording and decides.</p>`,
  ].filter(Boolean);

  const isRemote = /remote|work from home|wfh/i.test(`${offer.location || ""} ${offer.title || ""}`);
  const anonymous = ANON_EMPLOYER.test(String(offer.company || ""));
  const city = jobCity(offer.location);

  // validThrough has to be in the future or the listing is dropped. It runs from
  // the last time the role was touched, not from the day it was first written.
  const postedAt = offer.created_at ? new Date(offer.created_at) : new Date();
  const touchedAt = offer.updated_at ? new Date(offer.updated_at) : postedAt;
  const base = touchedAt.getTime() > postedAt.getTime() ? touchedAt : postedAt;
  const validThrough = new Date(base.getTime() + 90 * 24 * 60 * 60 * 1000);

  const upTo = /up to|لحد|حتى/i.test(String(offer.salary_text || ""));

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: trimTo(offer.title, 110),
    description: descriptionParts.join(""),
    identifier: {
      "@type": "PropertyValue",
      name: "QuickHire Egypt",
      value: offer.id,
    },
    datePosted: postedAt.toISOString().slice(0, 10),
    validThrough: validThrough.toISOString(),
    employmentType: "FULL_TIME",
    directApply: true,
    url: canonical,
    hiringOrganization: anonymous
      ? { "@type": "Organization", name: "confidential" }
      : { "@type": "Organization", name: offer.company || "QuickHire Egypt employer" },
    ...(isRemote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "Egypt" },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              streetAddress: String(offer.location || city.locality),
              addressLocality: city.locality,
              addressRegion: city.region,
              addressCountry: "EG",
            },
          },
        }),
    ...(salary
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "EGP",
            value: {
              "@type": "QuantitativeValue",
              // "Up to 38,000" is a ceiling, not a floor. Sending it as a minValue
              // tells Google the role pays at least 38,000, which is not what the
              // employer wrote.
              ...(upTo
                ? { maxValue: salary.max ?? salary.min }
                : salary.min != null && salary.max != null
                ? { minValue: salary.min, maxValue: salary.max }
                : salary.min != null
                ? { minValue: salary.min, maxValue: salary.min }
                : {}),
              unitText: salary.unit,
            },
          },
        }
      : {}),
    industry: offer.category || "Customer Service",
    occupationalCategory: offer.category || "Customer Service",
    ...(offer.language ? { skills: `${offer.language} language proficiency` } : {}),
  };
}

function replaceMeta(html: string, head: string): string {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta[^>]+name="description"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="robots"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="keywords"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta[^>]+property="og:[^"]+"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="twitter:[^"]+"[^>]*>/gi, "");
  out = out.replace(/<\/head>/i, `${head}\n  </head>`);
  return out;
}

async function baseHtml(origin: string): Promise<string> {
  const res = await fetch(`${origin}/index.html`, { headers: { "cache-control": "no-cache" } });
  if (!res.ok) throw new Error(`index.html ${res.status}`);
  return res.text();
}

// The copy lives in src/lib/ar-copy.ts for the client page. A serverless
// function is bundled on its own, so the same text is carried here as data:
// keeping it in one shared import made every Arabic page answer 500 in
// production while the local build passed.
type ArSection = {
  h2: string;
  paragraphs?: string[];
  bullets?: string[];
  roles?: boolean;
};
type ArPage = {
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: ArSection[];
};

const AR_PAGES: Record<string, ArPage> = {
  "/ar": {
    title: "QuickHire مصر: وظائف كول سنتر وخدمة عملاء بمرتب مكتوب",
    description:
      "وظائف كول سنتر وخدمة عملاء وسيلز في القاهرة والجيزة بمرتبات من 12,000 لـ 63,394 جنيه. الشركات بتسمع فويس نوتك بنفسها، والتقديم مجاني للمتقدمين.",
    h1: "لاقي شغل كول سنتر بمرتب مكتوب قبل ما تقدم",
    intro:
      "وظائف خدمة عملاء وسيلز وتلي سيلز في القاهرة والجيزة. كل وظيفة مكتوب فيها المرتب والشيفت، والشركة بتسمع صوتك بنفسها.",
    sections: [
      {
        h2: "٣ خطوات",
        bullets: [
          "اختار وظيفة مرتبها ومكانها مناسبينك.",
          "ارفع الـ CV، ولو حابب سجّل فويس نوت ٦٠ ثانية.",
          "الشركة بتسمعك وترد عليك على واتساب.",
        ],
      },
    ],
  },
  "/ar/resources": {
    title: "موارد: ازاي تقدم أحسن وتتكلم أحسن | QuickHire",
    description:
      "أربع حاجات بتحدد طلبك في مصر: الفويس نوت، اختبار الإنجليزي الآلي، قراية سطر المرتب، والكلمات اللي في الإعلان. شرح بالعربي من غير حشو.",
    h1: "الحاجات اللي محدش بيشرحها",
    intro:
      "أربع حاجات بتحدد طلبك في سوق الكول سنتر في مصر: الفويس نوت، اختبار الإنجليزي، قراية سطر المرتب، والكلمات اللي في الإعلان. كل واحدة فيهم مشروحة تحت بالعربي.",
    sections: [
      {
        h2: "١. الفويس نوت: الستين ثانية",
        paragraphs: [
          "اللي بيسمعك مش بيصحح قواعدك. بيسأل سؤال واحد: الشخص ده يقدر يمشي كيو باللغة دي من غير ما العميل يطلب حد تاني؟ القرار ده بيتاخد بالودن، وبسرعة.",
          "فالمهم هو اللي بيتسمع: وضوحك، وإنك بتتكلم مع إنسان مش بتقرا، وإنك تقدر تكمّل جملة من غير ما تتوه، ولهجتك مش واقفة في طريق الفهم.",
        ],
        bullets: [
          "قول اسمك والوظيفة اللي بتقدم عليها.",
          "قول أقرب حاجة عملتها للشغل ده، حتى لو مش كول سنتر: بيع، دروس، شغل العيلة، أي حاجة اتعاملت فيها مع ناس ممكن تقول لأ.",
          "قول اللغات اللي تقدر تشتغل بيها ومستواك بصراحة. الإنترفيو هيكتشفها على أي حال.",
          "امتى تقدر تبدأ، وتقدر تشتغل شيفتات ولا لأ.",
          "بلاش تقرا من ورقة: ده بيتسمع في أول تلات ثواني.",
          "بلاش تعتذر عن إنجليزيتك قبل ما تكمّل جملة.",
        ],
      },
      {
        h2: "٢. اختبار الإنجليزي: بيقيس إيه",
        paragraphs: [
          "بعض الشركات بتستخدم اختبار كلام آلي قبل ما حد يسمعك. بتسمع سؤال، بترد بصوتك، والسوفتوير بيقيّم التسجيل. مفيش حد قاعد بيسمعك وقتها.",
          "أشهرهم Versant وSVAR، وفيه نسخة بتعملها الشركة بنفسها زي التقييم الذاتي بتاع Concentrix، غالبًا بكاميرا وسماعة.",
        ],
        bullets: [
          "الطلاقة: بتكمل ولا بتقف كتير، والوقفة في مكانها ولا لأ.",
          "النطق: الكلمة مفهومة ولا لأ، مش لازم تتكلم زي البريطاني.",
          "الاستيعاب: إجابتك بتبيّن إنك فهمت السؤال.",
          "المفردات: بتلاقي الكلمة الصح تحت ضغط الوقت.",
          "استخدم سماعة واقعد في مكان هادي: نص الدرجات اللي بتضيع بتروح للمايك والخلفية.",
          "قبل ما تقدم، اعرف مستواك مجانًا: EF SET للإنجليزي، واختبارات تحديد المستوى من Deutsche Welle للألماني.",
        ],

      },
      {
        h2: "٣. اقرا سطر المرتب",
        paragraphs: [
          "إجمالي (gross) هو الرقم قبل أي خصم. صافي (net) هو اللي بيوصل البنك. الفرق بينهم ضرايب وتأمينات، وحصتك من التأمينات بتتخصم من الإجمالي في مصر.",
          "«لحد ٢٥ ألف» معناها آخر الشريحة، ومحدش بيبدأ من آخرها. اسأل: أنا هبدأ فين في الشريحة، وإيه اللي بيرفعني؟",
          "والكوميشن مش مرتب. الرقم اللي فيه بونص لسه ماكسبتوش هو سقفك، مش راتبك.",
        ],
        bullets: [
          "الرقم ده إجمالي ولا صافي؟",
          "الصافي المتوقع في شهر كامل، من غير أوفر تايم ولا كوميشن، كام؟",
          "بدل الشيفت جوه الرقم ده ولا فوقه؟",
          "التأمينات بتتخصم بكام بالجنيه؟",
        ],
      },
      {
        h2: "٤. كلمات الإعلان",
        bullets: [
          "AHT: متوسط وقت التعامل مع العميل، شامل الكتابة بعد المكالمة.",
          "Adherence: إنك على مكتبك ومسجل دخول في وقت الشيفت.",
          "Shrinkage: نسبة الساعات المدفوعة اللي مش بتشتغل فيها كولات، بسبب بريك أو تدريب أو غياب.",
          "QA: حد بيسمع عينة من مكالماتك وبيقيّمها على تشيك ليست.",
          "CSAT: تقييم العميل للخدمة بعد المكالمة.",
          "FCR: إنك تحل المشكلة من أول مرة من غير ما العميل يتصل تاني.",
          "KPI: الرقم اللي البونص بيتقاس عليه. اسأل إيه هو وحده كام.",
          "COM: كوميشن، نسبة من اللي بتبيعه فوق الأساسي. اسأل بيتدفع امتى.",
          "OTE: الأساسي + الكوميشن لو حققت التارجت. ده مش مرتب.",
        ],
      },
    ],
  },
  "/ar/prep": {
    title: "تحضير الإنترفيو: كلام تقوله في الكول سنتر | QuickHire",
    description:
      "تحضير الإنترفيو بالعربي: مقدمة ستين ثانية، إزاي تهدّي عميل غضبان، جمل بتستخدمها في المكالمة، وأسئلة تسألها انت في الآخر.",
    h1: "ادخل الإنترفيو عارف هتقول إيه",
    intro:
      "أكتر حاجة بتفرق في إنترفيو الكول سنتر إنك تكون سمعت نفسك بتقول الكلام قبل كده. الصفحة دي فيها اللي بتتسأل عليه فعلاً، بالعربي.",
    sections: [
      {
        h2: "المقدمة: ستين ثانية",
        bullets: [
          "ابدأ باسمك والوظيفة: «أنا …، بقدم على وظيفة خدمة العملاء باللغة …».",
          "جملة واحدة عن أقرب خبرة عندك، حتى لو مش كول سنتر.",
          "اللغات اللي بتشتغل بيها ومستواك بصراحة.",
          "إنك متاح للشيفتات، وامتى تقدر تبدأ.",
          "اقفل بجملة واحدة: «محتاج الشغل ده لأني بحب الكلام مع الناس وبعرف أهدّي حد زعلان».",
        ],
      },
      {
        h2: "إزاي تهدّي عميل غضبان",
        bullets: [
          "اسمع للآخر من غير ما تقطع، وبعدين قول: «أنا فاهم إن ده مضايقك، وهحاول أحلها معاك دلوقتي».",
          "متقولش «مش مشكلتي» ولا «ده سياسة الشركة». الاتنين بيولّعوا المكالمة.",
          "اسأل سؤال واحد محدد في المرة: «ممكن تقولي رقم الأوردر؟».",
          "قول اللي هتعمله وامتى: «هبعتلك تأكيد على الإيميل خلال دقايق».",
          "في الآخر اتأكد: «في حاجة تانية أقدر أساعدك فيها؟».",
        ],
      },
      {
        h2: "جمل بتستخدمها كل يوم",
        bullets: [
          "«معاك … من خدمة العملاء، أتكلم مع مين؟»",
          "«ممكن تعيد الرقم تاني بالراحة؟»",
          "«هستأذنك دقيقة أراجع الحساب.»",
          "«خليني ألخصلك اللي فهمته عشان نتأكد إحنا في نفس الصفحة.»",
          "«هحولك للقسم المسؤول، والتحويل هياخد دقيقة.»",
        ],
      },
      {
        h2: "نطقك: مش لازم تتكلم زي الأجنبي",
        paragraphs: [
          "اللي بيتقيّم إن الكلمة تكون مفهومة، مش إنك تتكلم بلكنة معينة. أهّم حاجة: انطق آخر الكلمة، وامشي بسرعة واحدة، وبلاش تاكل الحروف.",
          "تدريب بسيط: سجل نفسك بتقرا فقرة إنجليزي، واسمعلها. لو مش فاهم كلمة وانت اللي قايلها، العميل كذلك.",
        ],
      },
      {
        h2: "أسئلة السلوك: استخدم STAR",
        bullets: [
          "Situation: الموقف في سطر.",
          "Task: المطلوب منك كان إيه.",
          "Action: انت عملت إيه بنفسك (مش الفريق).",
          "Result: النتيجة، ولو رقم أو جملة من العميل.",
        ],
      },
      {
        h2: "أسئلة السيلز",
        bullets: [
          "«عرفت العميل عايز إيه قبل ما تعرض؟» جاوب بمثال: سألت الأول وبعدين عرضت.",
          "«بتتعامل مع الرفض إزاي؟» جاوب إنك بتسأل عن السبب وبتكمل باللي يناسب السبب.",
          "«إيه أصعب تارجت جبته؟» استخدم STAR واذكر الرقم.",
        ],
      },
      {
        h2: "أسئلة تسألها انت",
        bullets: [
          "الشيفتات شكلها إيه، وهل فيه مواصلات؟",
          "التارجت بيتقاس على إيه، وكام واحد في الفريق بيوصله؟",
          "التدريب بياخد قد إيه، وبتتقاضى عليه؟",
          "بعد كام شهر بيبقى فيه مراجعة للراتب؟",
        ],
      },
    ],
  },
  "/ar/about": {
    title: "عن QuickHire: ليه بنسمع الصوت الأول",
    description:
      "QuickHire بدأت من بابين: واحد وأنا مقدّم شغل، وواحد من ناحية الشركة. القصة كاملة، من غير أرقام ولا أسماء شركات.",
    h1: "الصوت هو الإنترفيو",
    intro: "قصة QuickHire في كلام اللي بدأها.",
    sections: [
      {
        h2: "بابين",
        paragraphs: [
          "QuickHire بدأت من بابين.",
          "الأول كان وأنا مقدّم على شغل. التقديم على الكول سنتر في مصر لعبة أرقام: تبعت نفس الـ CV لعشرات الإعلانات، معظمها مش بيرد، واللي بيرد بيقولك تعالى قول نفس الكلام تاني. ومحدش بيسمع صوتك، وهو الحاجة الوحيدة اللي الشغل أصلاً عنها.",
          "التاني كان من الناحية التانية. وأنا بشتغل ريكروتر، نفس المشكلة مقلوبة: مئات الـ CVs شكلها زي بعض، وشورت ليست على التخمين، وإنترفيوهات بتضيع أول دقيقتين فيها لما تكتشف إن الشخص مش قادر يمشي كيو في اللغة اللي الحساب محتاجها.",
          "الاتنين كانوا خسرانين لنفس السبب: الدليل اللي بيحسم الموضوع كان بيوصل متأخر، بعد ما الكل صرف الوقت.",
          "فـ QuickHire بتطلب الصوت الأول. كل طلب بيوصل مع تسجيل باللغة اللي الوظيفة شغالة بيها، بصوت الشخص وبكلامه، جنب الـ CV وإجاباته. الشركة بتسمعه قبل ما تقرر تقابل مين، والمتقدم بيتقيّم على الحاجة اللي فعلاً بتتوقع الشغل، مش على شكل الـ CV.",
          "دي الفكرة كلها. مش عبقرية. هي بس بدري.",
        ],
      },
      {
        h2: "الشغل اللي بنشتغل فيه",
        bullets: [
          "خدمة عملاء داخلة: بترد على ناس بتتصل أو بتكتب الأول.",
          "دعم فني: حل مشاكل المنتج من أول مستوى، تليفون وشات.",
          "سيلز خارج وupselling: بتتصل بعرض، وبتكبر حساب موجود.",
          "تجديد وretention: بتحافظ على عميل بيفكر يمشي.",
          "كولد كولينج وSDR: أول تواصل وبناء pipeline ومواعيد.",
          "باك أوفيس وشات وإيميل: التيكتس والشات وشغل الأدمن.",
        ],
      },
      {
        h2: "اللي إحنا مش بنعمله",
        paragraphs: [
          "مش بناخد فلوس من المتقدمين، ومش بننشر وظيفة مش متأكدين منها، ومش بنلفّ الـ CV على شركات مكتبتهاش.",
        ],
      },
    ],
  },
  "/ar/contact": {
    title: "كلّم QuickHire",
    description: "عندك سؤال عن وظيفة أو طلب أو إعلان، أو عايز توظّف؟ اكتبلنا وهنرد عليك بالإيميل.",
    h1: "كلّمنا",
    intro: "سؤال عن وظيفة، أو طلب سكت، أو إعلان شكله غلط، أو عايز توظّف. كل رسالة بتتقري، وبنرد بالإيميل.",
    sections: [],
  },
  "/ar/offers": {
    title: "وظائف كول سنتر وخدمة عملاء في مصر | QuickHire",
    description:
      "وظائف كول سنتر وخدمة عملاء وسيلز في القاهرة والجيزة، بمرتبات من 12,000 لـ 63,394 جنيه في الشهر. قدّم في دقيقتين بالـ CV، ولو حابب ضيف فويس نوت ٦٠ ثانية، ومفيش أي رسوم على المتقدمين.",
    h1: "وظائف كول سنتر وخدمة عملاء شغالة دلوقتي",
    intro:
      "الوظائف اللي تحت كلها مفتوحة ومحتاجة ناس دلوقتي، مش إعلانات قديمة. كل وظيفة مكتوب فيها المرتب والمكان والشيفت قبل ما تقدم. بعد ما تبعت الـ CV بتاعك، تقدر تسجل فويس نوت ٦٠ ثانية لو حبيت، وفريق التوظيف في الشركة نفسه هو اللي بيسمعه — مش موظف بيفتح ملفات ويعدي عليها.",
    sections: [{ h2: "", roles: true }],
  },
  "/ar/salaries": {
    title: "مرتب كول سنتر في مصر 2026: أرقام حقيقية حسب اللغة والمستوى",
    description:
      "مرتب كول سنتر في مصر باللغة والمستوى: إنجليزي من 12,000، ألماني لـ 48,500، هولندي لـ 63,394 جنيه في الشهر. جدول بأرقام من إعلانات شغالة ومصدر كل رقم.",
    h1: "مرتب كول سنتر في مصر: الأرقام الحقيقية",
    intro:
      "الأرقام اللي تحت مش تقديرات ولا كلام من جروبات فيسبوك. دي المرتبات المكتوبة في إعلانات شغالة على QuickHire يوم 13 ديسمبر 2026، ومصدرها الشركات نفسها.",
    sections: [
      {
        h2: "ليه الألماني والهولندي بيدفعوا أكتر من الإنجليزي؟",
        paragraphs: [
          "مش لأن الشغل أصعب، لأن عدد الناس اللي بتتكلم هولندي في مصر قليل جدًا والشركات محتاجة تغطي حساباتها في أوروبا. العرض والطلب. نفس السبب بيخلي الشركة تدفع أكتر للي بيتكلم ألماني.",
        ],
      },
      {
        h2: "المرتب بيزيد إمتى؟",
        bullets: [
          "بعد 6 لـ 12 شهر خبرة، لما تتنقل من حساب بسيط لحساب فيه مبيعات أو دعم فني.",
          "لما تطلع مستوى في اللغة (من B2 لـ C1) وده بيبان في الاختبار الداخلي.",
          "لما تتنقل من شركة لشركة، وده أسرع طريق لزيادة حقيقية.",
        ],
      },
      {
        h2: "أسئلة بتتكرر",
        bullets: [
          "هل المرتبات دي مضمونة؟ دي أرقام إعلانات شغالة في التاريخ المكتوب فوق، وممكن تتغير. كل وظيفة في /ar/offers مكتوب فيها الرقم الحالي.",
          "في بونص؟ في وظائف فيها بونص أداء، ومكتوب في الإعلان.",
          "الشركات بتوفر مواصلات؟ أغلبها، ومكتوب في تفاصيل كل وظيفة.",
        ],
      },
    ],
  },
};

// Arabic pages: the copy is the Arabic pack's, verbatim, and it lives in one
// module shared with the client page so the two cannot drift apart.
const AR_FONT_LINK =
  '<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" />';

function arabicTwinOf(path: string): string {
  if (path === "/ar") return "/";
  if (path === "/ar/offers") return "/offers";
  return "/offers";
}

function arabicHead(path: string, origin: string, meta: ArPage): string {
  const canonical = `${origin}${path}`;
  const englishTwin = `${origin}${arabicTwinOf(path)}`;
  return `    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(englishTwin)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="ar_EG" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    ${AR_FONT_LINK}`;
}

/** The Arabic text a crawler must see in the first HTML, before any JavaScript. */
function arabicPrerender(page: ArPage, offersHtml: string): string {
  const sections = page.sections
    .map((section) => {
      if (section.roles) return offersHtml;
      const body = [
        ...(section.paragraphs ?? []).map((t) => `<p style="color:#c9c9c9;line-height:1.9;margin:0 0 12px">${escapeHtml(t)}</p>`),
        section.bullets?.length
          ? `<ul style="padding-inline-start:20px;line-height:2;color:#e6e6e6">${section.bullets
              .map((t) => `<li>${escapeHtml(t)}</li>`)
              .join("")}</ul>`
          : "",
      ].join("");
      return `${section.h2 ? `<h2 style="font-size:20px;margin:26px 0 10px">${escapeHtml(section.h2)}</h2>` : ""}${body}`;
    })
    .join("");
  return `<div dir="rtl" lang="ar" style="font-family:'Cairo',system-ui,sans-serif;background:#0b0b0b;color:#fff;min-height:100vh;padding:32px 20px">
  <main style="max-width:900px;margin:0 auto">
    <h1 style="font-size:30px;line-height:1.35;margin:0 0 16px">${escapeHtml(page.h1)}</h1>
    <p style="color:#c9c9c9;line-height:1.9;margin:0 0 20px">${escapeHtml(page.intro)}</p>
    ${sections}
    <p style="margin-top:28px;color:#9a9a9a;font-size:13px">مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها</p>
  </main>
</div>`;
}

const STATIC_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Sales & Call Center Jobs in Egypt | QuickHire",
    description:
      "Apply once with your CV and a short voice note. The hiring team listens and decides. Sales, call centre and support roles across Egypt.",
  },
  "/offers": {
    title: "Live Sales & Call Center Jobs in Egypt | QuickHire",
    description:
      "Sales, call center and support roles open now in Cairo, Giza and remote. Apply once with your CV and a voice note.",
  },
  "/how-it-works": {
    title: "How QuickHire Works: Apply Once, Get Hired",
    description:
      "One application, your CV and a voice note. Here is exactly what happens after you apply, and how the hiring team reaches you.",
  },
  "/employer": {
    title: "Hire Sales & Call Center Staff in Egypt | QuickHire",
    description:
      "Post a role free, hear every candidate's voice note, and pay a fixed fee only when you hire. Scoped pipeline and simple billing.",
  },
  "/salaries": {
    title: "What call centre and sales roles pay in Egypt, by language | QuickHire",
    description:
      "The pay written on every role on the QuickHire board, grouped by the language the account runs in. Our own figures, from our own listings, with the date they were read.",
  },
  "/resources": {
    title: "Resources: apply better, interview better | QuickHire",
    description:
      "Short, practical guides for Egyptian call centre and sales applicants: the voice note, the automated voice test, reading a pay line, and the words on an advert.",
  },
  "/resources/voice-note": {
    title: "How to record the voice note that gets you the call | QuickHire",
    description:
      "What a recruiter hears in the first minute of a call centre application, what to say in your recording, and what to cut.",
  },
  "/resources/voice-test": {
    title: "What the automated English voice test actually scores | QuickHire",
    description:
      "Versant and SVAR style tests, the Concentrix self-assessment, and the free level checks worth taking before you apply.",
  },
  "/resources/pay-line": {
    title: "Gross, net and up to: how to read a call centre salary | QuickHire",
    description:
      "The three languages employers use for pay, the deductions that sit between gross and net, and how to compare two offers honestly.",
  },
  "/resources/advert-words": {
    title: "AHT, KPI, CSAT and the rest: the words on a call centre advert | QuickHire",
    description:
      "The abbreviations on an Egyptian call centre advert, in plain language, so you can read an offer before you sign it.",
  },
  "/about": {
    title: "About QuickHire: why we start with your voice",
    description:
      "Egypt hires call centre and sales staff on a CV and a short conversation. QuickHire exists so the hiring team hears the person before it decides who to call.",
  },
  "/contact": {
    title: "Contact QuickHire",
    description:
      "Write to QuickHire about a role, an application, a listing or hiring. We read every message and answer by email.",
  },
  "/privacy": {
    title: "Privacy Policy & Terms | QuickHire Egypt",
    description:
      "What QuickHire collects, how your CV and voice recording are stored, who can see them, and how to ask for deletion.",
  },
  "/referrals": {
    title: "Referral Program: Earn Cash for Referrals | QuickHire",
    description:
      "Share a role, and earn a cash bounty when your friend is hired. How the program works and how you get paid.",
  },
  "/prep": {
    title: "Free Interview Prep for Sales & Support Jobs | QuickHire",
    description:
      "Practice scripts, English fluency drills and interview scenarios for Egyptian sales and call centre roles.",
  },
  "/newsletter": {
    title: "The QuickHire Letter: weekly sales and call centre jobs in Egypt",
    description:
      "One short letter every Sunday: the sales and call centre roles worth applying to in Egypt, with the pay copied exactly as the employer gave it.",
  },
};

function notFoundPage(origin: string, slug: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Role closed or not found | QuickHire Egypt</title>
<link rel="canonical" href="${origin}/offers" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><h1 style="font-size:28px;margin:0 0 12px">This role is closed or no longer available</h1>
<p style="color:#a1a1aa;max-width:32rem;margin:0 auto 24px">The listing you followed, ${escapeHtml(
    slug
  )}, is not accepting applications. Other roles are open right now.</p>
<a href="/offers" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">Browse open roles</a></div>
</body></html>`;
}

type NewsletterIssueRow = {
  number: number;
  slug: string;
  publishedAt: string;
  title: string;
  dek: string;
  roles: { title: string; employer: string; location: string; pay: string }[];
};

const NEWSLETTER_ISSUES = NEWSLETTER_ISSUE_DATA as unknown as NewsletterIssueRow[];

function newsletterSupabase() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    "";
  return createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false } });
}

function newsletterPage(origin: string, copy: { title: string; body: string; actionLabel: string; actionHref: string }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(copy.title)} | QuickHire Egypt</title>
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px">
<div style="max-width:32rem;text-align:center">
<div style="font-size:13px;letter-spacing:2px;color:#b6ff2e;font-weight:700;margin-bottom:18px">QUICKHIRE EGYPT</div>
<h1 style="font-size:26px;line-height:1.3;margin:0 0 14px;color:#fff">${escapeHtml(copy.title)}</h1>
<p style="color:#a1a1aa;line-height:1.65;margin:0 0 26px">${escapeHtml(copy.body)}</p>
<a href="${escapeHtml(copy.actionHref)}" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:13px 22px;border-radius:12px;text-decoration:none">${escapeHtml(copy.actionLabel)}</a>
</div></body></html>`;
}

function issueNotFoundPage(origin: string, slug: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Issue not found | QuickHire Egypt</title>
<link rel="canonical" href="${origin}/newsletter" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><h1 style="font-size:28px;margin:0 0 12px">That issue does not exist</h1>
<p style="color:#a1a1aa;max-width:32rem;margin:0 auto 24px">${escapeHtml(
    slug
  )} is not one of the published issues. Every issue we have sent is in the archive.</p>
<a href="/newsletter" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">Open the archive</a></div>
</body></html>`;
}

function buildIssueHead(issue: NewsletterIssueRow, origin: string, canonical: string): string {
  const image = `${origin}/og-image.png`;
  const description = trimTo(issue.dek, 155);
  const number = String(issue.number).padStart(2, "0");
  const blogPosting = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: issue.title,
    description,
    datePublished: `${issue.publishedAt}T06:00:00+02:00`,
    dateModified: `${issue.publishedAt}T06:00:00+02:00`,
    url: canonical,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    isPartOf: {
      "@type": "Periodical",
      name: "The QuickHire Letter",
      url: `${origin}/newsletter`,
    },
    issueNumber: number,
    inLanguage: "en",
    author: { "@type": "Organization", name: "QuickHire Egypt", url: origin },
    publisher: {
      "@type": "Organization",
      name: "QuickHire Egypt",
      url: origin,
      logo: { "@type": "ImageObject", url: `${origin}/quickhire-logo.png` },
    },
    // Deliberately not JobPosting. An archive page cannot promise a role is still
    // open, and stale JobPosting data is what gets a site's job listings demoted.
    // The offer page owns JobPosting, and it 404s the moment a role closes.
    mentions: issue.roles.map((role) => ({
      "@type": "Thing",
      name: `${role.title} at ${role.employer}, ${role.location}`,
    })),
  };

  return `    <title>${escapeHtml(`Issue ${number}: ${issue.title} | QuickHire Letter`)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(issue.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="article:published_time" content="${escapeHtml(issue.publishedAt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(issue.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${JSON.stringify(blogPosting).replace(/</g, "\\u003c")}</script>`;
}

// The employer's title stays as written; an Arabic role name goes in front of it
// so an Arabic search can find the page. Mirrors src/lib/ar-role-names.ts, which
// this bundle cannot import.
const AR_ROLE_RULES: Array<[RegExp, string]> = [
  [/customer (care|service|support)|خدمة عملاء/i, "خدمة عملاء"],
  [/call ?center|كول سنتر/i, "كول سنتر"],
  [/telesales|تيلي سيلز/i, "تيلي سيلز"],
  [/telemarket/i, "تيلي ماركتنج"],
  [/cold call/i, "كولد كولينج"],
  [/business development|(^|\W)sdr(\W|$)/i, "تطوير أعمال"],
  [/account executive/i, "أكاونت إكزيكيوتيف"],
  [/property|real estate|عقار/i, "استشاري عقاري"],
  [/technical support|دعم فني/i, "دعم فني"],
  [/data entry/i, "إدخال بيانات"],
  [/receptionist/i, "استقبال"],
  [/moderat/i, "مودريشن"],
  [/quality/i, "جودة"],
  [/team ?leader|supervisor/i, "تيم ليدر"],
  [/back ?office/i, "باك أوفيس"],
  [/social media/i, "سوشيال ميديا"],
  [/recruit|human resources|\bhr\b/i, "توظيف"],
  [/accountant|accounting/i, "محاسبة"],
  [/sales|مبيعات/i, "مبيعات"],
];

function arabicRoleName(offer: OfferRow): string {
  // The title first, then the category: a broad category must not relabel a role
  // whose own title is more specific.
  for (const source of [offer.title ?? "", offer.category ?? ""]) {
    for (const [re, name] of AR_ROLE_RULES) if (re.test(source)) return name;
  }
  return "وظيفة";
}

const AR_LANGUAGE: Array<[RegExp, string]> = [
  [/^english$/i, "إنجليزي"],
  [/^french$/i, "فرنساوي"],
  [/^spanish$/i, "اسباني"],
  [/^german$/i, "ألماني"],
  [/^italian$/i, "ايطالي"],
  [/^dutch$/i, "هولندي"],
  [/^portuguese$/i, "برتغالي"],
  [/^arabic$/i, "عربي"],
];

/** "English" -> "إنجليزي". Unknown languages stay out of the title rather than being guessed. */
function arabicLanguageName(language: string | null | undefined): string {
  const text = String(language || "").trim();
  if (!text) return "";
  for (const [re, name] of AR_LANGUAGE) if (re.test(text)) return name;
  return "";
}

/** The governorate a listing sits in, for the Arabic title. */
function arabicCityName(location: string | null | undefined): string {
  const text = String(location || "");
  if (/giza|smart village|dokki|mohandessin|haram|zayed|october/i.test(text)) return "الجيزة";
  if (/alexandria|اسكندرية/i.test(text)) return "اسكندرية";
  if (/cairo|maadi|nasr|heliopolis|downtown|sheraton|new cairo/i.test(text)) return "القاهرة";
  return "";
}

/** The Arabic phrase a candidate would type for this role: role, language, city. */
function arabicRolePhrase(offer: OfferRow): string {
  const city = arabicCityName(offer.location);
  return [arabicRoleName(offer), arabicLanguageName(offer.language), city ? `في ${city}` : ""]
    .filter(Boolean)
    .join(" ");
}

function arabicOfferHead(offer: OfferRow, origin: string): string {
  const ar = `${origin}/ar/offers/${offer.slug}`;
  const en = `${origin}/offers/${offer.slug}`;
  // The <title> is Arabic end to end. An Egyptian searching in Arabic types
  // "وظائف كول سنتر انجليزي", not the employer's English job title, so the
  // employer's own words stay in the page and out of the title tag.
  const base = arabicRolePhrase(offer);
  const title = `${base} | QuickHire`.length <= 65 ? `${base} | QuickHire` : base;
  const description = trimTo(
    `${base}${offer.salary_text ? ` — ${offer.salary_text}` : ""}${
      offer.company ? ` — ${offer.company}` : ""
    }. الإعلان منشور زي ما الشركة كتبته، والتقديم مجاني على QuickHire.`,
    155
  );
  const image = `${origin}/og-image.png`;
  return `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(ar)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(ar)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(en)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(en)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="ar_EG" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:url" content="${escapeHtml(ar)}" />
    <meta property="og:title" content="${escapeHtml(offer.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(offer.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;
}

/**
 * The no-JS / crawler view of an Arabic role page. The advert body is the
 * employer's own text, untouched; only the frame around it is Arabic.
 */
function arabicOfferBody(offer: OfferRow): string {
  const requirements = Array.isArray(offer.requirements) ? offer.requirements.filter(Boolean) : [];
  const chips = [offer.location, offer.salary_text].filter(Boolean) as string[];
  const onHold = String(offer.status || "") === "on_hold";
  return `<div dir="rtl" lang="ar" style="max-width:820px;margin:0 auto;padding:40px 20px;font-family:'Cairo',system-ui,sans-serif;color:#fff">
  <a href="/ar/offers" style="color:#b6ff2e;text-decoration:none;font-size:14px">→ رجوع لكل الوظائف</a>
  <h1 style="font-size:32px;line-height:1.4;margin:20px 0 6px">${escapeHtml(arabicRolePhrase(offer))}</h1>
  <p style="color:#e4e4e7;font-size:18px;font-weight:700;margin:0 0 6px">${escapeHtml(String(offer.title || ""))}</p>
  <div style="color:#a1a1aa;font-size:16px">${escapeHtml(String(offer.company || ""))}</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin:18px 0">
    ${chips
      .map(
        (c) =>
          `<span style="border:1px solid #262626;border-radius:12px;padding:6px 12px;font-size:14px">${escapeHtml(c)}</span>`
      )
      .join("")}
  </div>
  <p style="color:#a1a1aa;font-size:13px;line-height:1.9;margin:0 0 24px">الإعلان منشور زي ما الشركة كتبته. عناوين الأقسام بالعربي، والتفاصيل بكلام الشركة نفسه.</p>
  ${
    onHold
      ? '<div style="border:1px solid #f59e0b55;background:#f59e0b1a;border-radius:12px;padding:14px;color:#fcd34d;font-weight:700">التقديم متوقف مؤقتًا على الوظيفة دي لحد ما المقابلات تخلص.</div>'
      : `<a href="/ar/offers/${escapeHtml(offer.slug)}/apply" style="display:inline-block;background:#b6ff2e;color:#0b0b0b;font-weight:800;border-radius:12px;padding:14px 24px;text-decoration:none">قدّم على الوظيفة</a>`
  }
  <h2 style="font-size:20px;margin:32px 0 10px">عن الوظيفة</h2>
  <div style="white-space:pre-line;color:#d4d4d8;font-size:15px;line-height:2">${escapeHtml(String(offer.description || ""))}</div>
  ${
    requirements.length
      ? `<h2 style="font-size:20px;margin:32px 0 10px">متطلبات المتقدم</h2><ul style="color:#d4d4d8;font-size:15px;line-height:2;padding-inline-start:20px">${requirements
          .map((r) => `<li>${escapeHtml(String(r))}</li>`)
          .join("")}</ul>`
      : ""
  }
  <h2 style="font-size:20px;margin:32px 0 10px">شوف كمان</h2>
  <ul style="list-style:none;padding:0;margin:0;color:#e4e4e7;font-size:15px;line-height:2">
    <li><a href="/ar/offers" style="color:#b6ff2e;text-decoration:none">كل الوظائف المفتوحة</a></li>
    <li><a href="/ar/salaries" style="color:#b6ff2e;text-decoration:none">مرتبات الكول سنتر بالأرقام</a></li>
    <li><a href="/ar/prep" style="color:#b6ff2e;text-decoration:none">تحضير الإنترفيو</a></li>
    <li><a href="/offers/${escapeHtml(offer.slug)}" style="color:#b6ff2e;text-decoration:none">This role in English</a></li>
  </ul>
</div>`;
}

// ─── job hubs ────────────────────────────────────────────────────────────────
// One page per role family, language and city. The copy lives in
// src/content/job-hubs.json and is inlined above by scripts/build-hubs.mjs; the
// roles on the page are read from the live offers table on every request, so a
// hub can never carry a closed role, and a hub with no live role answers 404
// instead of shipping an empty doorway into the index.

type HubRoleRow = {
  slug: string;
  title: string | null;
  company: string | null;
  location: string | null;
  salary_text: string | null;
  language: string | null;
  category: string | null;
  shift_type: string | null;
  status: string | null;
};

const HUB_COLUMNS = "slug, title, company, location, salary_text, language, category, shift_type, status";

function hubMatches(hub: any, role: HubRoleRow): boolean {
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

function hubRoles(hub: any, rows: HubRoleRow[]): HubRoleRow[] {
  return rows.filter((row) => hubMatches(hub, row));
}

function fmtNum(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** The pay range the board actually shows for this group, as the employers wrote it. */
function hubPay(roles: HubRoleRow[]): { min: number; max: number } | null {
  const numbers: number[] = [];
  for (const role of roles) {
    const parsed = parseSalary(role.salary_text);
    if (!parsed) continue;
    if (parsed.min != null) numbers.push(parsed.min);
    if (parsed.max != null) numbers.push(parsed.max);
  }
  if (!numbers.length) return null;
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}

function uniqueValues(roles: HubRoleRow[], pick: (role: HubRoleRow) => string | null | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const role of roles) {
    const value = String(pick(role) || "").trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

const PRE_STYLE =
  "max-width:900px;margin:0 auto;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#fff";
const PRE_WRAP = "background:#0b0b0b;min-height:100vh;padding:32px 20px";
const PRE_P = "color:#c9c9c9;line-height:1.85;margin:0 0 12px";
const PRE_H2 = "font-size:20px;margin:28px 0 10px;color:#fff";
const PRE_CARD = "border:1px solid #262626;border-radius:14px;padding:14px;margin:0 0 10px";
const PRE_LINK = "color:#b6ff2e;text-decoration:none";
const PRE_MUTED = "color:#9a9a9a;font-size:13px";

function roleCard(role: HubRoleRow, lang: "en" | "ar"): string {
  const href = lang === "ar" ? `/ar/offers/${encodeURIComponent(role.slug)}` : `/offers/${encodeURIComponent(role.slug)}`;
  const meta = [role.company, role.location, role.salary_text, role.shift_type].filter(Boolean).join("  ·  ");
  return `<li style="${PRE_CARD}"><a href="${escapeHtml(href)}" style="${PRE_LINK};font-weight:700">${escapeHtml(
    role.title || ""
  )}</a><div dir="ltr" style="${PRE_MUTED};margin-top:6px;text-align:${
    lang === "ar" ? "right" : "left"
  }">${escapeHtml(meta)}</div></li>`;
}

function roleList(roles: HubRoleRow[], lang: "en" | "ar"): string {
  if (!roles.length) return "";
  return `<ul style="list-style:none;padding:0;margin:0">${roles.map((role) => roleCard(role, lang)).join("")}</ul>`;
}

function linkChips(links: { href: string; label: string }[]): string {
  if (!links.length) return "";
  return `<div style="display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0">${links
    .map(
      (link) =>
        `<a href="${escapeHtml(link.href)}" style="border:1px solid #333;border-radius:999px;padding:7px 13px;color:#e4e4e7;text-decoration:none;font-size:13px">${escapeHtml(
          link.label
        )}</a>`
    )
    .join("")}</div>`;
}

/** The sibling hubs for one language side, used for internal links. */
function hubChips(lang: "en" | "ar", liveSlugs: string[], current?: string): { href: string; label: string }[] {
  const out: { href: string; label: string }[] = [];
  for (const hub of JOB_HUBS as any[]) {
    if (hub.slug === current) continue;
    if (!liveSlugs.includes(hub.slug)) continue;
    const copy = hub[lang];
    if (!copy) continue;
    out.push({
      href: lang === "ar" ? `/ar/jobs/${hub.slug}` : `/jobs/${hub.slug}`,
      label: copy.h1,
    });
  }
  return out.slice(0, 8);
}

function hubFactsHtml(hub: any, roles: HubRoleRow[], lang: "en" | "ar"): string {
  const pay = hubPay(roles);
  const cities = uniqueValues(roles, (r) => r.location).slice(0, 5);
  const shifts = uniqueValues(roles, (r) => r.shift_type).slice(0, 5);
  const languages = uniqueValues(roles, (r) => r.language).slice(0, 6);
  const rows: string[] = [];
  if (lang === "ar") {
    rows.push(`<li>عدد الوظائف المفتوحة: <strong>${roles.length}</strong></li>`);
    if (pay) rows.push(`<li>المرتب في الإعلانات: <strong>من ${fmtNum(pay.min)} لـ ${fmtNum(pay.max)} جنيه في الشهر</strong>، وكل رقم زي ما الشركة كتبته</li>`);
    if (cities.length) rows.push(`<li>الأماكن: ${escapeHtml(cities.join(" · "))}</li>`);
    if (shifts.length) rows.push(`<li>الشيفتات: ${escapeHtml(shifts.join(" · "))}</li>`);
    if (languages.length) rows.push(`<li>اللغات: ${escapeHtml(languages.join(" · "))}</li>`);
  } else {
    rows.push(`<li>Open roles: <strong>${roles.length}</strong></li>`);
    if (pay) rows.push(`<li>Pay on the listings: <strong>EGP ${fmtNum(pay.min)} to ${fmtNum(pay.max)} a month</strong>, each figure as the employer wrote it</li>`);
    if (cities.length) rows.push(`<li>Locations: ${escapeHtml(cities.join(" · "))}</li>`);
    if (shifts.length) rows.push(`<li>Shifts: ${escapeHtml(shifts.join(" · "))}</li>`);
    if (languages.length) rows.push(`<li>Languages: ${escapeHtml(languages.join(" · "))}</li>`);
  }
  if (!rows.length) return "";
  return `<ul style="list-style:none;padding:14px 16px;margin:18px 0;border:1px solid #262626;border-radius:14px;background:#111;color:#e4e4e7;font-size:14px;line-height:1.9">${rows.join(
    ""
  )}</ul>`;
}

function hubSectionsHtml(hub: any, roles: HubRoleRow[], lang: "en" | "ar"): string {
  const copy = hub[lang];
  if (!copy) return "";
  return (copy.sections || [])
    .map((section: any) => {
      if (section.roles) return roleList(roles, lang);
      const body = [
        ...(section.paragraphs || []).map((text: string) => `<p style="${PRE_P}">${escapeHtml(text)}</p>`),
        section.bullets?.length
          ? `<ul style="padding-inline-start:20px;line-height:1.95;color:#e6e6e6">${section.bullets
              .map((text: string) => `<li>${escapeHtml(text)}</li>`)
              .join("")}</ul>`
          : "",
      ].join("");
      return `${section.h2 ? `<h2 style="${PRE_H2}">${escapeHtml(section.h2)}</h2>` : ""}${body}`;
    })
    .join("");
}

function hubBodyHtml(hub: any, roles: HubRoleRow[], lang: "en" | "ar", liveSlugs: string[]): string {
  const copy = hub[lang];
  const dir = lang === "ar" ? ' dir="rtl" lang="ar"' : "";
  const font = lang === "ar" ? "font-family:'Cairo',system-ui,sans-serif;" : "";
  const related = [
    ...hubChips(lang, liveSlugs, hub.slug),
    { href: lang === "ar" ? "/ar/salaries" : "/salaries", label: lang === "ar" ? "مرتبات الكول سنتر بالأرقام" : "What these roles pay" },
    { href: lang === "ar" ? "/ar/prep" : "/prep", label: lang === "ar" ? "تحضير الإنترفيو" : "Interview prep" },
    { href: lang === "ar" ? "/ar/offers" : "/offers", label: lang === "ar" ? "كل الوظائف المفتوحة" : "All open roles" },
  ];
  return `<div${dir} style="${PRE_WRAP};${font}"><main style="${PRE_STYLE}">
  <h1 style="font-size:30px;line-height:1.35;margin:0 0 14px">${escapeHtml(copy.h1)}</h1>
  <p style="${PRE_P};font-size:15px">${escapeHtml(copy.intro)}</p>
  ${hubFactsHtml(hub, roles, lang)}
  ${hubSectionsHtml(hub, roles, lang)}
  ${linkChips(related)}
  <p style="margin-top:28px;color:#9a9a9a;font-size:13px">${
    lang === "ar"
      ? "مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها"
      : "Free for candidates · No middlemen · The employer hears your voice note themselves"
  }</p>
</main></div>`;
}

function hubHead(hub: any, lang: "en" | "ar", origin: string): string {
  const copy = hub[lang];
  const path = lang === "ar" ? `/ar/jobs/${hub.slug}` : `/jobs/${hub.slug}`;
  const canonical = `${origin}${path}`;
  const en = `${origin}/jobs/${hub.slug}`;
  const ar = `${origin}/ar/jobs/${hub.slug}`;
  const image = `${origin}/og-image.png`;
  return `    <title>${escapeHtml(copy.title)}</title>
    <meta name="description" content="${escapeHtml(copy.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(en)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(ar)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(ar)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="${lang === "ar" ? "ar_EG" : "en_US"}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(copy.title)}" />
    <meta property="og:description" content="${escapeHtml(copy.description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(copy.title)}" />
    <meta name="twitter:description" content="${escapeHtml(copy.description)}" />
    <script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: lang === "ar" ? "QuickHire" : "QuickHire", item: `${origin}${lang === "ar" ? "/ar" : "/"}` },
        { "@type": "ListItem", position: 2, name: lang === "ar" ? "الوظائف" : "Jobs", item: `${origin}${lang === "ar" ? "/ar/offers" : "/offers"}` },
        { "@type": "ListItem", position: 3, name: copy.h1, item: canonical },
      ],
    }).replace(/</g, "\\u003c")}</script>`;

}

/** Insert a server-rendered body where the SPA shell has its empty root. */
function withRootBody(html: string, body: string): string {
  const injected = html.replace(/<div id="root">\s*<\/div>/i, `<div id="root">${body}</div>`);
  if (injected !== html) return injected;
  return html.replace(/<div id="root"[^>]*><\/div>/i, `<div id="root">${body}</div>`);
}

/**
 * The live board, for the pages that render roles into the first HTML.
 * A missing key or a database hiccup returns an empty list rather than throwing:
 * the page then renders its copy without roles instead of answering 500 and
 * teaching Google the whole site is broken.
 */
async function liveRoleRows(): Promise<HubRoleRow[]> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return [];
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase
      .from("offers")
      .select(HUB_COLUMNS)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) console.error("[offer-page] hub roles failed:", error.message);
    return ((data ?? []) as HubRoleRow[]).filter((row) => Boolean(row.slug));
  } catch (err) {
    console.error("[offer-page] hub roles threw:", err);
    return [];
  }
}

/** The English home page: a real page in the first HTML, not just a title. */
function homeBodyHtml(roles: HubRoleRow[], liveSlugs: string[]): string {
  const top = roles.slice(0, 6);
  return `<div style="${PRE_WRAP}"><main style="${PRE_STYLE}">
  <h1 style="font-size:32px;line-height:1.3;margin:0 0 14px">Sales and call centre jobs in Egypt, with the pay written down</h1>
  <p style="${PRE_P};font-size:15px">Apply once with your CV and a 60-second voice note. The employer listens to it and decides, and every listing here carries the pay, the district and the shift before you apply. Free for candidates.</p>
  ${linkChips(hubChips("en", liveSlugs))}
  <h2 style="${PRE_H2}">Open right now</h2>
  ${roleList(top, "en")}
  ${linkChips([
    { href: "/offers", label: `All ${roles.length} open roles` },
    { href: "/salaries", label: "What these roles pay" },
    { href: "/prep", label: "Interview prep" },
    { href: "/how-it-works", label: "How applying works" },
    { href: "/ar", label: "بالعربي" },
  ])}
</main></div>`;
}

function offersBodyHtml(roles: HubRoleRow[], liveSlugs: string[]): string {
  return `<div style="${PRE_WRAP}"><main style="${PRE_STYLE}">
  <h1 style="font-size:30px;line-height:1.3;margin:0 0 14px">Every open role on QuickHire Egypt</h1>
  <p style="${PRE_P};font-size:15px">${roles.length} roles open today, with the pay, the district and the shift as the employer gave them. Apply with your CV and a short voice note.</p>
  ${linkChips(hubChips("en", liveSlugs))}
  <h2 style="${PRE_H2}">Open roles</h2>
  ${roleList(roles, "en")}
  ${linkChips([
    { href: "/salaries", label: "What these roles pay" },
    { href: "/prep", label: "Interview prep" },
    { href: "/ar/offers", label: "بالعربي" },
  ])}
</main></div>`;
}

function salariesBodyHtml(roles: HubRoleRow[]): string {
  const groups = new Map<string, HubRoleRow[]>();
  for (const role of roles) {
    const key = String(role.language || "English").trim() || "English";
    const list = groups.get(key) ?? [];
    list.push(role);
    groups.set(key, list);
  }
  const blocks = [...groups.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(
      ([language, list]) => `<h2 style="${PRE_H2}">${escapeHtml(language)} — ${list.length} ${
        list.length === 1 ? "role" : "roles"
      }</h2>${roleList(list, "en")}`
    )
    .join("");
  const readOn = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `<div style="${PRE_WRAP}"><main style="${PRE_STYLE}">
  <h1 style="font-size:30px;line-height:1.3;margin:0 0 14px">What call centre and sales roles pay in Egypt</h1>
  <p style="${PRE_P};font-size:15px">Every pay line below is copied from the listing exactly as the employer gave it. Nothing is averaged, converted or rounded. Read on ${escapeHtml(
    readOn
  )}.</p>
  ${blocks}
  ${linkChips([
    { href: "/offers", label: "All open roles" },
    { href: "/ar/salaries", label: "بالعربي" },
  ])}
</main></div>`;
}

/** A hub with nothing open: 404, noindex, and a way back to the board. */
function hubEmptyPage(hub: any, lang: "en" | "ar", origin: string, liveSlugs: string[]): string {
  const copy = hub[lang];
  const dir = lang === "ar" ? ' dir="rtl" lang="ar"' : "";
  const title = lang === "ar" ? "مفيش وظائف مفتوحة في المجموعة دي دلوقتي" : "No open roles in this group right now";
  const body =
    lang === "ar"
      ? "الصفحة دي بتتفتح أول ما وظيفة تنشر في المجموعة دي. لحد ساعتها، شوف كل الوظائف المفتوحة."
      : "This page opens the moment a role is published in this group. Until then, the full board is the place to look.";
  const back = lang === "ar" ? "كل الوظائف المفتوحة" : "Browse every open role";
  const href = lang === "ar" ? "/ar/offers" : "/offers";
  return `<!doctype html><html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>${escapeHtml(title)} | QuickHire</title>
<link rel="canonical" href="${escapeHtml(origin)}${href}" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px"${dir}>
<div><h1 style="font-size:26px;margin:0 0 12px;color:#fff">${escapeHtml(copy ? copy.h1 : title)}</h1>
<p style="color:#a1a1aa;max-width:34rem;margin:0 auto 20px;line-height:1.8">${escapeHtml(body)}</p>
<a href="${escapeHtml(href)}" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">${escapeHtml(back)}</a>
${linkChips(hubChips(lang, liveSlugs))}
</div></body></html>`;
}

/** The English role page as a crawler sees it, with the links that hold the site together. */
function roleBodyHtml(offer: OfferRow, liveSlugs: string[]): string {
  const requirements = Array.isArray(offer.requirements) ? (offer.requirements as string[]).filter(Boolean) : [];
  const benefits = Array.isArray((offer as any).benefits) ? ((offer as any).benefits as string[]).filter(Boolean) : [];
  const chips = [offer.location, offer.salary_text, offer.shift_type, offer.language].filter(Boolean) as string[];
  const onHold = String(offer.status || "") === "on_hold";
  const hubs = (JOB_HUBS as any[])
    .filter((hub) => liveSlugs.includes(hub.slug) && hubMatches(hub, offer as unknown as HubRoleRow))
    .map((hub) => ({ href: `/jobs/${hub.slug}`, label: hub.en.h1 }))
    .slice(0, 4);
  return `<div style="${PRE_WRAP}"><main style="${PRE_STYLE}">
  <p style="${PRE_MUTED}"><a href="/offers" style="${PRE_LINK}">All open roles</a></p>
  <h1 style="font-size:32px;line-height:1.3;margin:14px 0 6px">${escapeHtml(offer.title)}</h1>
  <div style="color:#a1a1aa;font-size:16px;margin-bottom:14px">${escapeHtml(offer.company || "")}</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px">${chips
    .map((chip) => `<span style="border:1px solid #262626;border-radius:12px;padding:6px 12px;font-size:14px;color:#e4e4e7">${escapeHtml(chip)}</span>`)
    .join("")}</div>
  ${
    onHold
      ? '<p style="border:1px solid #f59e0b55;background:#f59e0b1a;border-radius:12px;padding:14px;color:#fcd34d;font-weight:700">Applications are paused on this role for now.</p>'
      : `<a href="/offers/${escapeHtml(offer.slug)}/apply" style="display:inline-block;background:#b6ff2e;color:#0b0b0b;font-weight:800;border-radius:12px;padding:14px 24px;text-decoration:none">Apply for this role</a>`
  }
  <h2 style="${PRE_H2}">The role</h2>
  <div style="white-space:pre-line;color:#d4d4d8;font-size:15px;line-height:1.9">${escapeHtml(String(offer.description || offer.summary || ""))}</div>
  ${
    requirements.length
      ? `<h2 style="${PRE_H2}">What they ask for</h2><ul style="color:#d4d4d8;font-size:15px;line-height:1.9;padding-inline-start:20px">${requirements
          .map((r) => `<li>${escapeHtml(String(r))}</li>`)
          .join("")}</ul>`
      : ""
  }
  ${
    benefits.length
      ? `<h2 style="${PRE_H2}">What is included</h2><ul style="color:#d4d4d8;font-size:15px;line-height:1.9;padding-inline-start:20px">${benefits
          .map((b) => `<li>${escapeHtml(String(b))}</li>`)
          .join("")}</ul>`
      : ""
  }
  ${linkChips([...hubs, { href: "/salaries", label: "What these roles pay" }, { href: "/prep", label: "Interview prep" }, { href: "/ar/offers/" + offer.slug, label: "بالعربي" }])}
</main></div>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = requestOrigin(req);
  const slug = String((req.query?.slug as string) || "").trim();
  // The Arabic twin of a role page is the same record with its own head, its own
  // canonical and an RTL document. The advert itself stays in the employer's words.
  const isAr = String((req.query?.ar as string) || "") === "1";

  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");

  // A hub page: /jobs/<slug> in English, /ar/jobs/<slug> in Arabic. The copy is
  // fixed and the roles are live, so the page can never carry a closed role. A
  // hub with nothing open answers 404 instead of publishing an empty doorway.
  const hubSlug = String((req.query?.hub as string) || "").trim();
  if (hubSlug) {
    const lang: "en" | "ar" = isAr ? "ar" : "en";
    const hub = (JOB_HUBS as any[]).find((item) => item.slug === hubSlug);
    if (!hub || !hub[lang]) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(notFoundPage(origin, hubSlug));
      return;
    }
    try {
      const rows = await liveRoleRows();
      const roles = hubRoles(hub, rows);
      const liveSlugs = (JOB_HUBS as any[])
        .filter((item) => hubRoles(item, rows).length > 0)
        .map((item) => item.slug);
      if (!roles.length) {
        res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
        res.send(hubEmptyPage(hub, lang, origin, liveSlugs));
        return;
      }
      const html = await baseHtml(origin);
      const shell = isAr ? html.replace(/<html lang="en"/i, '<html lang="ar" dir="rtl"') : html;
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(withRootBody(replaceMeta(shell, hubHead(hub, lang, origin)), hubBodyHtml(hub, roles, lang, liveSlugs)));
      return;
    } catch (err) {
      console.error("[offer-page] hub page failed:", err);
      res.status(500).send("Temporarily unavailable.");
      return;
    }
  }

  // The newsletter list is confirmed and left from here: one link in the inbox,
  // one click, no account and no table to keep.
  const newsletterAction = String((req.query?.newsletter as string) || "").trim();

  // Whether the letter can actually be delivered. The home page asks this before
  // it offers the signup at all: collecting addresses that can never be written
  // to is worse than not asking.
  if (newsletterAction === "status") {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ enabled: emailDeliversToAnyone() });
    return;
  }

  // An address that left the list is never quietly put back. This is the
  // deliberate second step: the person presses it and then confirms by email.
  if (req.method === "POST" && newsletterAction === "resubscribe") {
    res.setHeader("Cache-Control", "no-store");
    let payload: any = {};
    try {
      payload = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    } catch {
      payload = {};
    }
    const address = String(payload?.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
      res.status(400).json({ error: "That address does not look right. Check it and try again." });
      return;
    }
    if (!emailDeliversToAnyone()) {
      res.status(503).json({
        state: "unavailable",
        error: "The letter is not open for signups yet. The past issues are free to read in the archive.",
      });
      return;
    }
    try {
      const list = newsletterSupabase();
      const restored = await newsletterReopen(list, address, "home-page-return");
      if (!restored.ok || !restored.token) {
        console.warn("[QuickHire Newsletter] reopen failed:", restored.error);
        res.status(502).json({ error: "We could not set that up. Try again in a minute." });
        return;
      }
      const confirm = newsletterConfirmEmail({ email: address, origin, token: restored.token });
      const sent = await sendEmail({ to: address, ...confirm });
      if (!sent.ok) {
        res.status(502).json({
          error: "We could not send the confirmation. Try again in a minute.",
          state: "send_failed",
        });
        return;
      }
      res.status(200).json({ state: "confirmation_sent" });
      return;
    } catch (err) {
      console.error("[QuickHire Newsletter] resubscribe failed", err);
      res.status(502).json({ error: "We could not set that up. Try again in a minute." });
      return;
    }
  }

  // Signup from the home page. Double opt-in: this only sends the confirmation.
  if (req.method === "POST" && newsletterAction === "subscribe") {
    res.setHeader("Cache-Control", "no-store");
    let payload: any = {};
    try {
      payload = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    } catch {
      payload = {};
    }
    const address = String(payload?.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
      res.status(400).json({ error: "That address does not look right. Check it and try again." });
      return;
    }
    if (!emailDeliversToAnyone()) {
      res.status(503).json({
        state: "unavailable",
        error: "The letter is not open for signups yet. The past issues are free to read in the archive.",
      });
      return;
    }
    // Every step is guarded: this endpoint is public, so it must always answer
    // with something a person can act on, never a crash.
    let step = "client";
    try {
      const list = newsletterSupabase();
      step = "write";
      const recorded = await newsletterEnsurePending(list, address, "home-page");
      if (!recorded.ok || !recorded.token) {
        if (recorded.error === "unsubscribed") {
          // Nothing was sent and nothing was changed: this address left the list.
          res.status(200).json({ state: "unsubscribed" });
          return;
        }
        console.warn("[QuickHire Newsletter] pending row not written:", recorded.error);
        res.status(502).json({ error: "We could not set that up. Try again in a minute.", step: "write" });
        return;
      }
      step = "mail";
      const confirm = newsletterConfirmEmail({ email: address, origin, token: recorded.token });
      const sent = await sendEmail({ to: address, ...confirm });
      if (!sent.ok) {
        // The row was written but no message left. Say so; never ask somebody to
        // check an inbox nothing was sent to.
        res.status(502).json({
          state: sent.skipped ? "unavailable" : "send_failed",
          error: sent.skipped
            ? "The letter is not open for signups yet. The past issues are free to read in the archive."
            : "We could not send the confirmation. Try again in a minute.",
          step: "mail",
          reason: String(sent.error || "").slice(0, 120),
        });
        return;
      }
      res.status(200).json({ state: "confirmation_sent" });
      return;
    } catch (err) {
      console.error("[QuickHire Newsletter] subscribe failed at", step, err);
      res.status(502).json({
        error: "We could not set that up. Try again in a minute.",
        step,
        reason: err instanceof Error ? err.message.slice(0, 120) : "unknown",
      });
      return;
    }
  }
  if (newsletterAction === "confirm" || newsletterAction === "unsubscribe") {
    const token = String((req.query?.t as string) || "").trim();
    const resolved = token ? await newsletterRowByToken(newsletterSupabase(), token) : null;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (!resolved) {
      res.status(404).send(newsletterPage(origin, {
        title: "That link did not work",
        body: "The link is incomplete or it was cut in half by your email app. Open the newest email from QuickHire and press the button again.",
        actionLabel: "Read the latest issue",
        actionHref: `${origin}/newsletter`,
      }));
      return;
    }
    if (newsletterAction === "confirm") {
      const added = await newsletterConfirmByToken(newsletterSupabase(), token);
      if (!added.ok && added.error === "unsubscribed") {
        res.status(200).send(newsletterPage(origin, {
          title: "You are not on this list",
          body: "This address unsubscribed from the QuickHire letter, and that stays true. Nothing changed. If you did want the letter back, subscribe again from the home page and confirm from the new email.",
          actionLabel: "Back to the jobs",
          actionHref: `${origin}/offers`,
        }));
        return;
      }
      if (!added.ok) {
        res.status(503).send(newsletterPage(origin, {
          title: "We could not finish that",
          body: "Something on our side did not answer. Your link is still good - try it again in a few minutes.",
          actionLabel: "Try again",
          actionHref: `${origin}/newsletter/confirm?t=${encodeURIComponent(token)}`,
        }));
        return;
      }
      const confirmedEmail = added.email || resolved.email;
      const welcome = newsletterWelcomeEmail({ email: confirmedEmail, origin, token });
      await sendEmail({ to: confirmedEmail, ...welcome });
      res.status(200).send(newsletterPage(origin, {
        title: "You are on the list",
        body: "The letter goes out on Sundays. One email, the roles that are open, and the pay as the employer gave it. Every issue has an unsubscribe link that works first time.",
        actionLabel: "Read the latest issue",
        actionHref: `${origin}/newsletter`,
      }));
      return;
    }
    const removed = await newsletterUnsubscribeByToken(newsletterSupabase(), token);
    res.status(removed.ok ? 200 : 503).send(newsletterPage(origin, {
      title: removed.ok ? "You are off the list" : "We could not finish that",
      body: removed.ok
        ? "No more letters. Nothing else changes - your applications are untouched, and you can still track them."
        : "Something on our side did not answer. Try the link again in a few minutes.",
      actionLabel: "Back to the jobs",
      actionHref: `${origin}/offers`,
    }));
    return;
  }

  const requestedPath = String((req.query?.path as string) || "").trim();
  const issueSlug = String((req.query?.issue as string) || "").trim();

  // Newsletter issues: /newsletter/:slug is rewritten here with ?issue=:slug, so the
  // crawler gets real head tags (and BlogPosting data) without a new serverless
  // function. All twelve are spoken for; this rides on the one that already renders
  // every public page.
  if (issueSlug) {
    const issue = NEWSLETTER_ISSUES.find((i) => i.slug === issueSlug);
    if (!issue) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(issueNotFoundPage(origin, issueSlug));
      return;
    }
    const canonical = `${origin}/newsletter/${issue.slug}`;
    try {
      const html = await baseHtml(origin);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(html, buildIssueHead(issue, origin, canonical)));
    } catch (err) {
      console.error("[offer-page] issue base html failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  // Pages that live behind the app shell still deserve their own title, and the
  // private ones must not be indexed at all.
  const privateTitles: { match: (path: string) => boolean; title: string }[] = [
    { match: (path) => path === "/track", title: "Track your application | QuickHire Egypt" },
    { match: (path) => path === "/reset-password", title: "Reset your password | QuickHire Egypt" },
    { match: (path) => path === "/auth", title: "Operations sign-in | QuickHire Egypt" },
    { match: (path) => path.startsWith("/admin"), title: "Admin | QuickHire Egypt" },
    { match: (path) => path.endsWith("/apply"), title: "Apply | QuickHire Egypt" },
    { match: (path) => path.startsWith("/c/"), title: "Candidate dossier | QuickHire Egypt" },
    { match: (path) => path.startsWith("/wave/"), title: "Interview wave | QuickHire Egypt" },
  ];
  const privateMatch = !slug ? privateTitles.find((entry) => entry.match(requestedPath)) : undefined;
  if (!slug && privateMatch) {
    const isPrivate = !["/track"].includes(requestedPath);
    const shellTitle = isAr && requestedPath === "/apply" ? "قدّم على الوظيفة | QuickHire" : privateMatch.title;
    const head = `    <title>${escapeHtml(shellTitle)}</title>
    <meta name="robots" content="${isPrivate ? "noindex, nofollow" : "noindex, follow"}" />
    <meta property="og:title" content="${escapeHtml(shellTitle)}" />`;
    try {
      const html = await baseHtml(origin);
      const shell = isAr ? html.replace(/<html lang="en"/i, '<html lang="ar" dir="rtl"') : html;
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(shell, head));
      return;
    } catch (err) {
      console.error("[offer-page] shell head failed:", err);
      res.status(500).send("Temporarily unavailable.");
      return;
    }
  }

  if (!slug && AR_PAGES[requestedPath]) {
    const meta = AR_PAGES[requestedPath];
    try {
      let offersHtml = "";
      let liveSlugs: string[] = [];
      if (meta.sections.some((x) => x.roles)) {
        // The roles keep their English titles: there is no Arabic copy for an
        // individual role yet, and an Arabic page of machine-translated job ads
        // would be worse than none.
        const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
        const { data: rows } = await supabase
          .from("offers")
          .select(HUB_COLUMNS)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(500);
        liveSlugs = (JOB_HUBS as any[])
          .filter((item) => hubRoles(item, (rows ?? []) as HubRoleRow[]).length > 0)
          .map((item) => item.slug);
        offersHtml = `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:12px">${(rows ?? [])
          .map(
            (o: any) =>
              `<li style="border:1px solid #262626;border-radius:14px;padding:14px"><a href="/ar/offers/${escapeHtml(
                String(o.slug || "")
              )}" style="color:#fff;text-decoration:none;font-weight:700">${escapeHtml(
                String(o.title || "")
              )}</a><div dir="ltr" style="color:#9a9a9a;font-size:13px;margin-top:6px;text-align:right">${escapeHtml(
                [o.company, o.location, o.salary_text].filter(Boolean).join("  |  ")
              )}</div></li>`
          )
          .join("")}</ul>`;
      }
      const html = await baseHtml(origin);
      const withHead = replaceMeta(html, arabicHead(requestedPath, origin, meta)).replace(
        /<html lang="en"/i,
        '<html lang="ar" dir="rtl"'
      );
      // Every Arabic page links the live hubs: that is how a crawler gets from
      // the Arabic home page to a group page without a sitemap.
      const arabicBody = arabicPrerender(meta, offersHtml).replace(
        "</main>",
        `${linkChips(hubChips("ar", liveSlugs))}</main>`
      );
      const withBody = withHead.replace(/<div id="root">\s*<\/div>/i, `<div id="root">${arabicBody}</div>`);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(withBody);
      return;
    } catch (err) {
      console.error("[offer-page] arabic page failed:", err);
      res.status(500).send("Temporarily unavailable.");
      return;
    }
  }

  if (!slug) {
    const meta = STATIC_META[requestedPath || "/"];
    if (!meta) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(notFoundPage(origin, "this page"));
      return;
    }
    const canonical = `${origin}${requestedPath === "/" ? "/" : requestedPath}`;
    const image = `${origin}/og-image.png`;
    // hreflang only counts when both pages point at each other, so the English
    // twin carries the Arabic link back.
    const arabicTwin = requestedPath === "/" ? `${origin}/ar` : requestedPath === "/offers" ? `${origin}/ar/offers` : "";
    const alternateLinks = arabicTwin
      ? `
    <link rel="alternate" hreflang="en" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(arabicTwin)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(arabicTwin)}" />`
      : "";
    const staticHead = `    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />${alternateLinks}
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
    <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;
    try {
      // The home page, the job list and the salary page are the three pages an
      // Egyptian actually lands on from search. They are rendered here so a
      // crawler that never runs JavaScript still sees the roles and the pay.
      let body = "";
      if (requestedPath === "/" || requestedPath === "/offers" || requestedPath === "/salaries") {
        const rows = await liveRoleRows();
        const liveSlugs = (JOB_HUBS as any[])
          .filter((item) => hubRoles(item, rows).length > 0)
          .map((item) => item.slug);
        body =
          requestedPath === "/"
            ? homeBodyHtml(rows, liveSlugs)
            : requestedPath === "/offers"
            ? offersBodyHtml(rows, liveSlugs)
            : salariesBodyHtml(rows);
      }
      const html = await baseHtml(origin);
      const withHead = replaceMeta(html, staticHead);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(body ? withRootBody(withHead, body) : withHead);
    } catch (err) {
      console.error("[offer-page] static base html failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  let offer: OfferRow | null = null;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("offers")
      .select(
        "id, slug, title, company, location, salary_text, category, language, summary, description, requirements, benefits, shift_type, created_at, updated_at, status"
      )
      .eq("slug", slug)
      .eq("status", "active")
      .maybeSingle();
    offer = (data as OfferRow) || null;
  } catch (err) {
    console.error("[offer-page] offer lookup failed:", err);
  }

  if (!offer) {
    res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(notFoundPage(origin, slug));
    return;
  }

  if (isAr) {
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    try {
      const html = await baseHtml(origin);
      const withHead = replaceMeta(html, arabicOfferHead(offer, origin)).replace(
        /<html lang="en"/i,
        '<html lang="ar" dir="rtl"'
      );
      const withBody = withHead.replace(
        /<div id="root">\s*<\/div>/i,
        `<div id="root">${arabicOfferBody(offer)}</div>`
      );
      res.send(withBody);
    } catch (err) {
      console.error("[offer-page] arabic offer failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  const canonical = `${origin}/offers/${offer.slug}`;
  // Keep the role name whole: a truncated title reads like a broken listing.
  const withSuffix = `${offer.title} | QuickHire`;
  const title = withSuffix.length <= 60 ? withSuffix : offer.title;
  const description = trimTo(
    offer.summary ||
      `${offer.title} at ${offer.company || "a QuickHire employer"} in ${
        offer.location || "Egypt"
      }. Apply with your CV and a short voice note; the hiring team listens and decides.`,
    155
  );
  const image = `${origin}/og-image.png`;
  const jobPosting = buildJobPosting(offer, origin, canonical);

  const arabicTwin = `${origin}/ar/offers/${offer.slug}`;
  const head = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(arabicTwin)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(offer.title)} at ${escapeHtml(offer.company || "QuickHire")}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(`${offer.title} at ${offer.company || "QuickHire Egypt"}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(offer.title)} at ${escapeHtml(offer.company || "QuickHire")}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${JSON.stringify(jobPosting).replace(/</g, "\\u003c")}</script>
    <script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "QuickHire", item: `${origin}/` },
        { "@type": "ListItem", position: 2, name: "Jobs", item: `${origin}/offers` },
        { "@type": "ListItem", position: 3, name: offer.title, item: canonical },
      ],
    }).replace(/</g, "\\u003c")}</script>`;

  try {
    const html = await baseHtml(origin);
    const rows = await liveRoleRows().catch(() => [] as HubRoleRow[]);
    const liveSlugs = (JOB_HUBS as any[])
      .filter((item) => hubRoles(item, rows).length > 0)
      .map((item) => item.slug);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(withRootBody(replaceMeta(html, head), roleBodyHtml(offer, liveSlugs)));
  } catch (err) {
    console.error("[offer-page] base html failed:", err);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(
      `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />\n${head}\n</head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`
    );
  }
}
