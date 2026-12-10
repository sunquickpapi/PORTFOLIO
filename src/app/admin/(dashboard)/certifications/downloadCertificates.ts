// Builds one PDF of every certificate, grouped under the organisation that issued it.
// Runs in the browser when "Download All" is clicked (pdf-lib is loaded only then).

import type { PDFDocument as PDFDocumentType, PDFFont, PDFPage, RGB } from "pdf-lib";

export interface CertForPdf {
    id: string;
    title: string;
    issuer: string;
    date: string;
    image_url?: string | null;
    credential_url?: string | null;
}

/* "Certification By HackerRank" and "HackerRank" are the same issuer */
export const issuerName = (issuer: string) =>
    (issuer || "Other")
        .replace(/^\s*certifications?\s+by\s+/i, "")
        .replace(/\s+/g, " ")
        .trim() || "Other";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/* the dates are typed by hand ("April 21th, 2026", "Novemver 13th, 2024", "May 2026"):
   read the year, the month from its first three letters, and a day if there is one */
export const dateValue = (d: string) => {
    const s = (d || "").toLowerCase();
    const year = Number(s.match(/(19|20)\d{2}/)?.[0] || 0);
    const mi = MONTHS.findIndex((m) => s.includes(m));
    const day = Number(s.match(/\b(\d{1,2})(st|nd|rd|th)?\b/)?.[1] || 0);
    return year * 10000 + (mi + 1) * 100 + (day <= 31 ? day : 0);
};

export function groupCertificates(certs: CertForPdf[]) {
    const groups = new Map<string, { name: string; certs: CertForPdf[] }>();
    for (const c of certs) {
        const name = issuerName(c.issuer);
        const key = name.toLowerCase();
        if (!groups.has(key)) groups.set(key, { name, certs: [] });
        groups.get(key)!.certs.push(c);
    }
    const list = [...groups.values()];
    // issuers A–Z; inside each issuer, newest first
    list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    list.forEach((g) => g.certs.sort((a, b) => dateValue(b.date) - dateValue(a.date) || a.title.localeCompare(b.title)));
    return list;
}

const isPdf = (u: string) => /\.pdf(\?|#|$)/i.test(u);
const isImage = (u: string) => /\.(png|jpe?g|webp|gif)(\?|#|$)/i.test(u);

/* the original upload (often a crisp PDF) is in credential_url; image_url is the picture shown on the site */
function sourcesFor(c: CertForPdf) {
    const out: string[] = [];
    if (c.credential_url && (isPdf(c.credential_url) || isImage(c.credential_url))) out.push(c.credential_url);
    if (c.image_url && !out.includes(c.image_url)) out.push(c.image_url);
    return out;
}

async function fetchBytes(url: string) {
    const res = await fetch(encodeURI(decodeURI(url)));
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return { bytes: new Uint8Array(await res.arrayBuffer()), type: res.headers.get("content-type") || "" };
}

/* webp/gif, and very heavy photos, go through a canvas into a high-quality JPEG
   (long side capped at 2400 px: still sharp when zoomed in, but keeps the file a sensible size) */
async function toJpeg(bytes: Uint8Array, type: string, maxSide = 2400) {
    const blob = new Blob([bytes as BlobPart], { type: type || "image/*" });
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * k);
    canvas.height = Math.round(bmp.height * k);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const out: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.92));
    return new Uint8Array(await out.arrayBuffer());
}

type Embedded = { draw: (page: PDFPage, x: number, y: number, w: number, h: number) => void; w: number; h: number };

async function embedCertificate(pdf: PDFDocumentType, c: CertForPdf): Promise<Embedded | null> {
    for (const src of sourcesFor(c)) {
        try {
            const { bytes, type } = await fetchBytes(src);
            const head = String.fromCharCode(...bytes.slice(0, 4));
            if (head === "%PDF") {
                const [p] = await pdf.embedPdf(bytes, [0]);
                return { w: p.width, h: p.height, draw: (page, x, y, w, h) => page.drawPage(p, { x, y, width: w, height: h }) };
            }
            const png = bytes[0] === 0x89 && bytes[1] === 0x50;
            const jpg = bytes[0] === 0xff && bytes[1] === 0xd8;
            const heavy = bytes.length > 900 * 1024;
            const img =
                (png || jpg) && !heavy
                    ? png
                        ? await pdf.embedPng(bytes)
                        : await pdf.embedJpg(bytes)
                    : await pdf.embedJpg(await toJpeg(bytes, type));
            return { w: img.width, h: img.height, draw: (page, x, y, w, h) => page.drawImage(img, { x, y, width: w, height: h }) };
        } catch (err) {
            console.warn("Certificate file could not be added:", src, err);
        }
    }
    return null;
}

/* long titles wrap onto as many lines as they need */
function wrap(text: string, font: PDFFont, size: number, maxW: number) {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
        const next = line ? `${line} ${w}` : w;
        if (font.widthOfTextAtSize(next, size) > maxW && line) {
            lines.push(line);
            line = w;
        } else line = next;
    }
    if (line) lines.push(line);
    return lines;
}

export async function buildCertificatesPdf(
    certs: CertForPdf[],
    owner: string,
    onProgress?: (done: number, total: number) => void
) {
    const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    pdf.setTitle(`${owner} — Certifications & Credentials`);
    pdf.setAuthor(owner);
    pdf.setCreator("fvlnzm.my");

    const sans = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    const INK: RGB = rgb(0.11, 0.13, 0.17);
    const MUTED: RGB = rgb(0.42, 0.45, 0.5);
    const NAVY: RGB = rgb(0.106, 0.31, 0.447); // #1B4F72
    const RULE: RGB = rgb(0.86, 0.88, 0.91);

    // A4 landscape: most certificates are landscape
    const W = 841.89;
    const H = 595.28;
    const M = 48;

    const groups = groupCertificates(certs);
    const total = certs.length;
    const generated = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

    /* ---- cover + contents ---- */
    const contents: PDFPage[] = [pdf.addPage([W, H])];
    // page numbers are filled in after the certificate pages exist
    const tocRows: { page: PDFPage; y: number; certIndex: number }[] = [];
    {
        let page = contents[0];
        page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: NAVY });
        page.drawText("CERTIFICATIONS & CREDENTIALS", { x: M, y: H - 70, size: 10, font: bold, color: NAVY });
        page.drawText(owner, { x: M, y: H - 108, size: 30, font: bold, color: INK });
        page.drawText(`${total} certificate${total === 1 ? "" : "s"} from ${groups.length} issuer${groups.length === 1 ? "" : "s"}  ·  Generated ${generated}`, {
            x: M,
            y: H - 132,
            size: 10.5,
            font: sans,
            color: MUTED,
        });
        page.drawLine({ start: { x: M, y: H - 150 }, end: { x: W - M, y: H - 150 }, thickness: 0.8, color: RULE });

        let y = H - 182;
        let idx = 0;
        const colTitle = M + 14;
        const colDate = W - M - 150;
        const newContentsPage = () => {
            page = pdf.addPage([W, H]);
            contents.push(page);
            page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: NAVY });
            page.drawText("CONTENTS (CONTINUED)", { x: M, y: H - 60, size: 10, font: bold, color: NAVY });
            y = H - 92;
        };
        for (const g of groups) {
            if (y < M + 60) newContentsPage();
            const head = g.name.toUpperCase();
            page.drawText(head, { x: M, y, size: 10.5, font: bold, color: NAVY });
            page.drawText(`(${g.certs.length})`, { x: M + bold.widthOfTextAtSize(head, 10.5) + 6, y, size: 10, font: sans, color: MUTED });
            y -= 20;
            for (const c of g.certs) {
                if (y < M + 30) newContentsPage();
                const t = wrap(c.title, sans, 10.5, colDate - colTitle - 24)[0];
                const more = wrap(c.title, sans, 10.5, colDate - colTitle - 24).length > 1;
                page.drawText(more ? `${t.replace(/\s+\S*$/, "")} …` : t, { x: colTitle, y, size: 10.5, font: sans, color: INK });
                page.drawText(c.date || "—", { x: colDate, y, size: 10, font: sans, color: MUTED });
                tocRows.push({ page, y, certIndex: idx++ });
                y -= 17;
            }
            y -= 10;
        }
    }

    /* ---- one certificate per page, under its issuer heading ---- */
    const certPageNo: number[] = [];
    let done = 0;
    for (const g of groups) {
        for (let i = 0; i < g.certs.length; i++) {
            const c = g.certs[i];
            const page = pdf.addPage([W, H]);
            certPageNo.push(pdf.getPageCount());
            page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: NAVY });

            // header: issuer group, title, date
            page.drawText(`${g.name.toUpperCase()}  ·  ${i + 1} OF ${g.certs.length}`, { x: M, y: H - 44, size: 9, font: bold, color: NAVY });
            const titleLines = wrap(c.title, bold, 17, W - 2 * M - 170).slice(0, 2);
            let ty = H - 68;
            titleLines.forEach((l) => {
                page.drawText(l, { x: M, y: ty, size: 17, font: bold, color: INK });
                ty -= 21;
            });
            const dw = sans.widthOfTextAtSize(c.date || "", 11);
            page.drawText(c.date || "", { x: W - M - dw, y: H - 68, size: 11, font: sans, color: MUTED });
            const ruleY = ty - 4;
            page.drawLine({ start: { x: M, y: ruleY }, end: { x: W - M, y: ruleY }, thickness: 0.8, color: RULE });

            // the certificate itself, as large as the page allows, centred
            const boxTop = ruleY - 16;
            const boxBottom = M + 18;
            const boxW = W - 2 * M;
            const boxH = boxTop - boxBottom;
            const art = await embedCertificate(pdf, c);
            if (art) {
                const s = Math.min(boxW / art.w, boxH / art.h);
                const w = art.w * s;
                const h = art.h * s;
                const x = (W - w) / 2;
                const yy = boxBottom + (boxH - h) / 2;
                page.drawRectangle({ x: x - 0.5, y: yy - 0.5, width: w + 1, height: h + 1, borderColor: RULE, borderWidth: 0.8 });
                art.draw(page, x, yy, w, h);
            } else {
                const msg = "Certificate file could not be loaded.";
                page.drawText(msg, { x: (W - sans.widthOfTextAtSize(msg, 12)) / 2, y: boxBottom + boxH / 2, size: 12, font: sans, color: MUTED });
            }
            onProgress?.(++done, total);
        }
    }

    /* ---- page numbers: contents + footers ---- */
    const pages = pdf.getPages();
    tocRows.forEach(({ page, y, certIndex }) => {
        const n = `${certPageNo[certIndex]}`;
        page.drawText(n, { x: W - M - sans.widthOfTextAtSize(n, 10), y, size: 10, font: sans, color: MUTED });
    });
    pages.forEach((p, i) => {
        const left = `${owner}  ·  Certifications & Credentials`;
        p.drawText(left, { x: M, y: 24, size: 8.5, font: sans, color: MUTED });
        const right = `${i + 1} / ${pages.length}`;
        p.drawText(right, { x: W - M - sans.widthOfTextAtSize(right, 8.5), y: 24, size: 8.5, font: sans, color: MUTED });
    });

    return pdf.save();
}
