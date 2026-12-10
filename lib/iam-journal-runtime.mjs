export const journalOrigin = 'https://www.industryarmymarketing.com';
export const withdrawnSlug = 'steelstud-ca-industry-marketing-project-content-guide';

export function escapeMarkup(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export async function readBuiltAsset(path, marker) {
  const deployment = process.env.VERCEL_URL;
  const origins = deployment && /^[a-z0-9-]+\.vercel\.app$/.test(deployment)
    ? [`https://${deployment}`, journalOrigin] : [journalOrigin];
  const headers = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
    ? {'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET}
    : {};
  for (const origin of origins) {
    try {
      const response = await fetch(new URL(path, origin), {
        redirect: 'error', signal: AbortSignal.timeout(4000),
        headers: origin === journalOrigin ? {} : headers,
      });
      if (!response.ok) continue;
      const contents = await response.text();
      if (contents.includes(marker)) return contents;
    } catch { /* Fall through to the site's public alias. */ }
  }
  throw new Error('IAM build asset unavailable');
}
