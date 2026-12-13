#!/usr/bin/env node
/**
 * Builds the sendable versions of every newsletter issue from
 * src/content/newsletter/issues.json, which is also what the website renders.
 *
 *   public/newsletter/email/<slug>.html   the email body, inline styles, no external CSS
 *   public/newsletter/email/<slug>.txt    the plain-text alternative
 *   public/newsletter.xml                 an RSS feed of every issue
 *
 * Run with `npm run newsletter:build` after adding or editing an issue, and
 * commit the output. Nothing here sends anything: the HTML is the campaign
 * body you paste or upload to whichever provider we end up using.
 *
 * {{unsubscribe_url}} is a placeholder on purpose. Every provider has its own
 * merge tag for the unsubscribe link, and a campaign must never go out with
 * this placeholder still in it.
 */
import fs from "node:fs";
import path from "node:path";

const ORIGIN = (process.env.VITE_SITE_ORIGIN || "https://quickhire-egypt.vercel.app").replace(
  /\/+$/,
  "",
);
const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "src/content/newsletter/issues.json");
const OUT_DIR = path.join(ROOT, "public/newsletter/email");

const issues = JSON.parse(fs.readFileSync(DATA, "utf8"));

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const issueUrl = (issue) => `${ORIGIN}/newsletter/${issue.slug}`;

function label(issue) {
  const date = new Date(`${issue.publishedAt}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return `Issue ${String(issue.number).padStart(2, "0")} &middot; ${date}`;
}

function blocksToEmailHtml(blocks) {
  return blocks
    .map((block) => {
      if (block.type === "h3") {
        return `<h3 style="margin:26px 0 10px;font-size:17px;line-height:1.4;color:#0b0c0e;">${esc(block.text)}</h3>`;
      }
      if (block.type === "ul") {
        const items = block.items
          .map((item) => `<li style="margin:0 0 10px;">${esc(item)}</li>`)
          .join("");
        return `<ul style="margin:0 0 18px;padding-left:20px;font-size:16px;line-height:1.65;color:#26282c;">${items}</ul>`;
      }
      if (block.type === "callout") {
        return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;"><tr><td style="background:#f4f8e6;border-left:3px solid #7ba800;padding:14px 16px;font-size:16px;line-height:1.6;color:#1d1f22;">${esc(
          block.text,
        )}</td></tr></table>`;
      }
      return `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;color:#26282c;">${esc(block.text)}</p>`;
    })
    .join("\n");
}

function roleToEmailHtml(role) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;border:1px solid #e3e4e6;border-radius:10px;">
  <tr><td style="padding:16px 18px;">
    <div style="font-size:17px;font-weight:700;color:#0b0c0e;line-height:1.35;">${esc(role.title)}</div>
    <div style="margin-top:6px;font-size:13px;color:#5b5f66;">${esc(role.employer)} &middot; ${esc(role.location)}</div>
    <div style="margin-top:6px;font-size:15px;font-weight:700;color:#0b0c0e;">${esc(role.pay)}</div>
    <div style="margin-top:8px;font-size:15px;line-height:1.6;color:#26282c;">${esc(role.note)}</div>
    <div style="margin-top:10px;"><a href="${ORIGIN}/offers/${esc(role.offerSlug)}" style="color:#4d7000;font-size:14px;font-weight:700;text-decoration:none;">See the listing and apply &rarr;</a></div>
  </td></tr>
</table>`;
}

function toEmailHtml(issue) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(issue.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;">
<div style="display:none;font-size:1px;color:#f4f4f5;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${esc(
    issue.preheader,
  )}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px;">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <tr><td style="padding:22px 28px;border-bottom:1px solid #e8e9eb;">
        <span style="font-size:18px;font-weight:800;color:#0b0c0e;letter-spacing:-0.2px;">QuickHire</span>
        <span style="font-size:13px;color:#8b9096;">&nbsp;Egypt</span>
        <div style="margin-top:6px;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#7ba800;font-weight:700;">${label(
          issue,
        )}</div>
      </td></tr>
      <tr><td style="padding:28px 28px 8px;">
        <h1 style="margin:0 0 12px;font-size:26px;line-height:1.25;color:#0b0c0e;letter-spacing:-0.4px;">${esc(
          issue.title,
        )}</h1>
        <p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#5b5f66;">${esc(issue.dek)}</p>
        ${blocksToEmailHtml(issue.opening)}
      </td></tr>
      <tr><td style="padding:10px 28px 0;">
        <h2 style="margin:0 0 8px;font-size:20px;line-height:1.3;color:#0b0c0e;">Roles worth your time</h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5b5f66;">${esc(issue.rolesIntro)}</p>
        ${issue.roles.map(roleToEmailHtml).join("\n")}
      </td></tr>
      <tr><td style="padding:10px 28px 0;">
        <h2 style="margin:8px 0 14px;font-size:20px;line-height:1.3;color:#0b0c0e;">${esc(
          issue.useful.heading,
        )}</h2>
        ${blocksToEmailHtml(issue.useful.blocks)}
      </td></tr>
      <tr><td style="padding:8px 28px 28px;">
        <div style="border-top:1px solid #e8e9eb;padding-top:18px;">
          ${blocksToEmailHtml(issue.closing)}
        </div>
      </td></tr>
      <tr><td style="padding:18px 28px 24px;background:#fafafa;border-top:1px solid #e8e9eb;">
        <p style="margin:0 0 6px;font-size:12px;line-height:1.6;color:#8b9096;">You get The QuickHire Letter because you asked for it. Every issue is also published at <a href="${issueUrl(
          issue,
        )}" style="color:#4d7000;">quickhire-egypt.vercel.app/newsletter</a>.</p>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#8b9096;">Unsubscribe: <a href="{{unsubscribe_url}}" style="color:#4d7000;">{{unsubscribe_url}}</a> &middot; QuickHire Egypt, Cairo.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
`;
}

function blocksToText(blocks) {
  return blocks
    .map((block) => {
      if (block.type === "h3") return `\n${block.text.toUpperCase()}\n`;
      if (block.type === "ul") return block.items.map((i) => `  - ${i}`).join("\n");
      if (block.type === "callout") return `> ${block.text}`;
      return block.text;
    })
    .join("\n\n");
}

function toEmailText(issue) {
  const roles = issue.roles
    .map(
      (role) =>
        `${role.title}\n${role.employer} - ${role.location}\n${role.pay}\n${role.note}\nApply: ${ORIGIN}/offers/${role.offerSlug}`,
    )
    .join("\n\n");

  return `THE QUICKHIRE LETTER
Issue ${String(issue.number).padStart(2, "0")} - ${issue.publishedAt}

${issue.title}

${issue.dek}

${blocksToText(issue.opening)}

ROLES WORTH YOUR TIME

${issue.rolesIntro}

${roles}

${issue.useful.heading.toUpperCase()}

${blocksToText(issue.useful.blocks)}

${blocksToText(issue.closing)}

--
Read this issue online: ${issueUrl(issue)}
Unsubscribe: {{unsubscribe_url}}
`;
}

function toRss() {
  const items = issues
    .map(
      (issue) => `    <item>
      <title>${esc(issue.title)}</title>
      <link>${issueUrl(issue)}</link>
      <guid isPermaLink="true">${issueUrl(issue)}</guid>
      <pubDate>${new Date(`${issue.publishedAt}T06:00:00+02:00`).toUTCString()}</pubDate>
      <description>${esc(issue.dek)}</description>
    </item>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>The QuickHire Letter</title>
    <link>${ORIGIN}/newsletter</link>
    <description>Weekly sales and call centre jobs in Egypt, with the pay copied exactly as the employer gave it.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const issue of issues) {
  fs.writeFileSync(path.join(OUT_DIR, `${issue.slug}.html`), toEmailHtml(issue), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, `${issue.slug}.txt`), toEmailText(issue), "utf8");
  console.log(`newsletter: ${issue.slug} -> email/${issue.slug}.html, email/${issue.slug}.txt`);
}

fs.writeFileSync(path.join(ROOT, "public/newsletter.xml"), toRss(), "utf8");
console.log(`newsletter: ${issues.length} issue(s), feed at public/newsletter.xml`);
