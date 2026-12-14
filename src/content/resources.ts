// The resources hub. Pass one of the plan: pages that need no new data and no
// invented figures. Anything that would need a statistic we cannot source stays
// out rather than being written to fill a grid.

export type ResourceSection = { h2: string; paragraphs?: string[]; list?: string[]; note?: string };

export type ResourcePage = {
  slug: string;
  nav: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  sections: ResourceSection[];
  related?: string[];
};

export const RESOURCE_PAGES: ResourcePage[] = [
  {
    slug: "voice-note",
    nav: "Record the sixty seconds",
    title: "How to record the voice note that gets you the call | QuickHire",
    description:
      "What a recruiter hears in the first minute of a call centre application, what to say in your recording, and what to cut.",
    h1: "Record the sixty seconds",
    lede:
      "The recording is the part of your application a hiring team actually listens to. It is also the part most people rush. Here is what to do with it.",
    sections: [
      {
        h2: "What the person listening is deciding",
        paragraphs: [
          "They are not grading your grammar. They are answering one question: could this person hold a queue in this language without the customer asking to speak to someone else? That is a listening judgement, and it is made quickly.",
          "So the things that matter are the things they can hear: whether you are clear, whether you sound like you are talking to a person, whether you can finish a sentence without losing the thread, and whether your accent gets in the way of being understood.",
        ],
      },
      {
        h2: "What to say",
        list: [
          "Your name, and the role you are applying for.",
          "What you have done that is close to it, even if it was not a call centre. Retail, tutoring, a family business, a student society: anything where you had to deal with people who could say no.",
          "The languages you can actually work in, and how well. Say the level plainly rather than overselling it; the interview will find out anyway.",
          "When you can start, and whether you can work shifts.",
          "One sentence on why this account or this role, if you know something about it.",
        ],
      },
      {
        h2: "What to cut",
        list: [
          "Reading a script. It is audible within three seconds and it makes you sound like a recording, not a person.",
          "Listing every job you have ever had. The CV is attached; the recording is for the part the CV cannot show.",
          "Apologising for your English before you have spoken a full sentence.",
          "Filling silence with 'um' at the start. Take a breath, then begin.",
        ],
      },
      {
        h2: "The practical part",
        paragraphs: [
          "Record somewhere with no echo: a small room with soft things in it beats a stairwell or a balcony. Hold the phone a hand's width from your mouth, not against it.",
          "One take is usually enough. If you stumble, start again from the beginning rather than editing, because the beginning is the part they remember.",
        ],
        note: "The form asks for the note in the language the role runs in. If the role is German, record in German; an English recording for a German account tells the employer you did not read the advert.",
      },
    ],
    related: ["voice-test", "advert-words"],
  },
  {
    slug: "voice-test",
    nav: "The voice test, explained",
    title: "What the automated English voice test actually scores | QuickHire",
    description:
      "Versant and SVAR style tests, the Concentrix self-assessment, and the free level checks worth taking before you apply.",
    h1: "The voice test, explained",
    lede:
      "Some employers screen spoken English with a machine before a person hears you. Knowing what it listens for is most of the preparation.",
    sections: [
      {
        h2: "What these tests are",
        paragraphs: [
          "They are short spoken tests taken on a phone or a laptop. You hear a prompt, you answer out loud, and software scores the recording. Nobody is sitting on the other end while you do it.",
          "Versant and SVAR are the two families you will meet most often on call centre applications in Egypt. The Concentrix self-assessment is the same idea run by the employer, usually with a webcam and headphones.",
        ],
      },
      {
        h2: "What is actually scored",
        list: [
          "Fluency: whether you keep going, and whether your pauses fall in sensible places.",
          "Pronunciation: whether the words are recognisable, not whether you sound British.",
          "Sentence mastery: whether you can repeat and reshape a sentence you just heard.",
          "Vocabulary: whether you reach for the right word under time pressure.",
          "Comprehension: whether your answer shows you understood the question.",
        ],
        note: "It is a machine listening for clarity, so mumbling, background noise and a bad microphone cost you more than an accent does.",
      },
      {
        h2: "How to take one without losing points to the setup",
        list: [
          "Use headphones. Half the lost points in these tests are the microphone hearing the speaker.",
          "Take it somewhere quiet. A cafe is a scoring penalty, not a neutral background.",
          "Speak at your normal volume and pace. Slowing down to sound careful reads as hesitation to the scorer.",
          "If a prompt is cut off, answer the part you heard rather than asking for a repeat. Most tests do not offer one.",
        ],
      },
      {
        h2: "Free ways to find your level first",
        paragraphs: [
          "For English, the EF SET is free and gives you a CEFR level in about an hour, which is enough to know whether to put B2 or C1 on a form. For German, Deutsche Welle publishes free placement tests by level.",
          "Take one before you apply, not after. It tells you which roles are realistic now and which ones need another few months of practice, and it stops you from guessing a level on an application form that the interview will contradict.",
        ],
      },
    ],
    related: ["voice-note", "pay-line"],
  },
  {
    slug: "pay-line",
    nav: "Read the pay line",
    title: "Gross, net and \"up to\": how to read a call centre salary | QuickHire",
    description:
      "The three languages employers use for pay, the deductions that sit between gross and net, and how to compare two offers honestly.",
    h1: "Read the pay line",
    lede:
      "Two adverts can say 20,000 and mean very different things. This is the vocabulary that decides which offer is actually better.",
    sections: [
      {
        h2: "Gross and net",
        paragraphs: [
          "Gross (إجمالي) is the number before anything is taken out. Net (صافي) is the number that reaches your bank account. The difference is income tax and your share of social insurance.",
          "In Egypt the employee's share of social insurance is deducted from the gross figure, so a gross offer and a net offer of the same size are not the same offer. Convert before you compare, never after.",
        ],
      },
      {
        h2: "\"Up to\" and the rest of the band",
        paragraphs: [
          "\"Up to 25,000\" means the top of a band, and almost nobody starts at the top. Ask where in the band you would start, and what moves you up: a review after probation, a language certification, a shift allowance.",
          "The same applies to commission and KPI share. A number that includes a bonus you have not earned yet is not your salary, it is your ceiling.",
        ],
      },
      {
        h2: "The questions that settle it",
        list: [
          "\"Is that figure gross or net?\"",
          "\"What is the expected net for a full month, with no overtime and no commission?\"",
          "\"Is the shift allowance inside that figure or on top of it?\"",
          "\"Is the KPI share guaranteed in the first months, or only after training?\"",
          "\"What is deducted from the gross, and how much is that in pounds?\"",
        ],
        note: "A recruiter who cannot answer these is telling you something useful too.",
      },
      {
        h2: "Why the language changes the number",
        paragraphs: [
          "Pay on the same floor is not the same across languages. A Dutch or German account pays more than an English one, because the number of people in Egypt who can work in those languages is small and the accounts still have to be covered.",
          "That is supply and demand, not difficulty. It also means the language you can genuinely work in is the biggest single lever you have on your own pay.",
        ],
      },
    ],
    related: ["advert-words", "voice-note"],
  },
  {
    slug: "advert-words",
    nav: "The words on the advert",
    title: "AHT, KPI, CSAT and the rest: the words on a call centre advert | QuickHire",
    description:
      "The abbreviations on an Egyptian call centre advert, in plain language, so you can read an offer before you sign it.",
    h1: "The words on the advert",
    lede:
      "Adverts are written in abbreviations. None of them are difficult once someone tells you what they mean, and nobody does.",
    sections: [
      {
        h2: "The ones about speed",
        list: [
          "AHT, average handling time: how long you spend on one contact, including the notes you write after it.",
          "Adherence: whether you are at your desk and logged in when your shift says you should be.",
          "Shrinkage: the share of paid hours that are not spent taking contacts, because of breaks, training, sickness or absence.",
        ],
      },
      {
        h2: "The ones about quality",
        list: [
          "QA, quality assurance: someone listens to a sample of your calls and scores them against a checklist.",
          "CSAT, customer satisfaction: the score customers give after the contact.",
          "FCR, first contact resolution: whether you solved it on the first try, so the customer did not have to call back.",
          "NPS, net promoter score: whether the customer would recommend the company. Usually a company-level number rather than yours.",
        ],
      },
      {
        h2: "The ones about money",
        list: [
          "KPI, key performance indicator: the number your bonus is measured against. Ask which ones, and what the threshold is.",
          "COM, commission: a share of what you sell, usually on top of a base. Ask whether it is capped and when it is paid.",
          "OTE, on-target earnings: base plus commission if you hit the target. It is not a salary, and it assumes you hit the target.",
        ],
      },
      {
        h2: "How to use them in the interview",
        paragraphs: [
          "Ask what the KPI thresholds are and how many people on the floor hit them. Ask how QA scoring works and whether you see your own scores. Ask what happens to your bonus in the month you take leave.",
          "A hiring team that answers those questions clearly is telling you the job is run properly. One that cannot is telling you something else, and it is better to find out before you sign.",
        ],
      },
    ],
    related: ["pay-line", "voice-test"],
  },
];

export function resourceBySlug(slug: string): ResourcePage | undefined {
  return RESOURCE_PAGES.find((p) => p.slug === slug);
}

export function resourcePath(slug: string): string {
  return `/resources/${slug}`;
}
