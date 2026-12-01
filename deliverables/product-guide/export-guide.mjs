// Xuất hướng dẫn 1 trang A4: Markdown -> HTML (định dạng in A4) -> PDF bằng Microsoft Edge chạy ẩn.
//
//   node deliverables/product-guide/export-guide.mjs "https://link-live.vercel.app"
//
// Tham số đầu tiên thay cho {{LINK_LIVE}}. Kết quả: FinShield_AI_Huong_Dan_Su_Dung.html và .pdf
// cạnh file .md. Bộ chuyển Markdown ở đây chỉ hỗ trợ đúng những gì file hướng dẫn dùng
// (tiêu đề, đoạn, **đậm**, *nghiêng*, `mã`, danh sách gạch đầu dòng, bảng).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = join(here, 'FinShield_AI_Huong_Dan_Su_Dung');
const link = process.argv[2] ?? process.env.FINSHIELD_LIVE_URL ?? 'https://finshield-ai-phi.vercel.app';
const passcode = process.argv[3] ?? process.env.OPS_DEMO_PASSCODE ?? '{{OPS_PASSCODE}}';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) =>
  esc(s)
    .replace(/`(https?:\/\/[^`]+)`/g, '<a href="$1">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

function toHtml(md) {
  const out = [];
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      out.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`);
    } else if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      i -= 1;
      const cells = (r) => r.slice(1, -1).split('|').map((c) => c.trim());
      const [head, , ...body] = rows;
      out.push(
        `<table><thead><tr>${cells(head).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body
          .map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table>`,
      );
    } else if (line.startsWith('- ')) {
      const items = [];
      while (i < lines.length && lines[i].startsWith('- ')) items.push(lines[i++].slice(2));
      i -= 1;
      out.push(`<ul>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</ul>`);
    } else {
      const para = [line];
      while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#|\||- )/.test(lines[i + 1])) para.push(lines[++i]);
      out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    }
  }
  return out.join('\n');
}

const md = readFileSync(`${base}.md`, 'utf8')
  .replaceAll('{{LINK_LIVE}}', link)
  .replaceAll('{{OPS_PASSCODE}}', passcode);
const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>FinShield AI — Hướng dẫn sử dụng</title>
<style>
  @page { size: A4; margin: 12mm 14mm; }
  body { font-family: "Be Vietnam Pro", ui-sans-serif, system-ui, "Segoe UI", sans-serif; font-size: 10.2pt; line-height: 1.38; color: #0f172a; margin: 0; }
  h1 { font-size: 17pt; margin: 0 0 4pt; color: #0a0a0b; }
  h2 { font-size: 11.5pt; margin: 9pt 0 3pt; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 2pt; }
  p { margin: 3pt 0; }
  ul { margin: 2pt 0; padding-left: 14pt; }
  li { margin: 1pt 0; }
  table { width: 100%; border-collapse: collapse; font-size: 9.2pt; margin-top: 3pt; }
  th, td { border: 1px solid #e2e8f0; padding: 3pt 5pt; vertical-align: top; text-align: left; }
  th { background: #eeefeb; }
  td:first-child { white-space: nowrap; font-weight: 600; }
  code { font-family: Consolas, monospace; font-size: 9pt; background: #f1f5f9; padding: 0 2pt; border-radius: 2pt; }
  a { color: #0f172a; font-weight: 600; text-decoration: underline; }
  em { color: #64748b; }
</style></head><body>
${toHtml(md)}
</body></html>`;
writeFileSync(`${base}.html`, html);
console.log(`HTML: ${base}.html`);

const edge = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));
if (!edge) {
  console.log('Không thấy Microsoft Edge: mở file HTML và in ra PDF (A4) bằng tay.');
  process.exit(0);
}
execFileSync(edge, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  `--print-to-pdf=${base}.pdf`,
  pathToFileURL(`${base}.html`).href,
]);
const pdf = readFileSync(`${base}.pdf`, 'latin1');
const pages = (pdf.match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
console.log(`PDF: ${base}.pdf — ${pages} trang`);
if (pages !== 1) process.exitCode = 2;
