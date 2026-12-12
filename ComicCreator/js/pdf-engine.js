/**
 * PdfEngine – Zero-dependency multi-page PDF generator embedding high-DPI JPEG pages.
 * Guarantees accurate Vietnamese typography, speech bubbles, and vector effects offline.
 */
class PdfEngine {
  /**
   * @param {Array<{jpegBytes: Uint8Array, widthPx: number, heightPx: number, widthPt: number, heightPt: number}>} pages
   * @returns {Blob}
   */
  static buildPdf(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let byteLength = 0;

    const pushStr = (s) => {
      const b = encoder.encode(s);
      chunks.push(b);
      byteLength += b.length;
    };
    const pushBytes = (b) => {
      chunks.push(b);
      byteLength += b.length;
    };

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    // Object IDs:
    // 1: Catalog
    // 2: Pages
    // For each page i (0-based):
    //   pageId = 3 + i * 3
    //   imgId  = 4 + i * 3
    //   cntId  = 5 + i * 3
    const pageIds = pages.map((_, i) => 3 + i * 3);

    // Obj 1: Catalog
    offsets.push(byteLength);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Obj 2: Pages
    offsets.push(byteLength);
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`);

    pages.forEach((p, i) => {
      const pageId = 3 + i * 3;
      const imgId = 4 + i * 3;
      const cntId = 5 + i * 3;
      const wPt = (p.widthPt || p.widthPx * 0.75).toFixed(2);
      const hPt = (p.heightPt || p.heightPx * 0.75).toFixed(2);

      // Page Object
      offsets.push(byteLength);
      pushStr(
        `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${cntId} 0 R >>\n` +
        `endobj\n`
      );

      // Image XObject
      offsets.push(byteLength);
      pushStr(
        `${imgId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${p.widthPx} /Height ${p.heightPx} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\n` +
        `stream\n`
      );
      pushBytes(p.jpegBytes);
      pushStr('\nendstream\nendobj\n');

      // Content Stream
      const content = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
      offsets.push(byteLength);
      pushStr(
        `${cntId} 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`
      );
    });

    const xrefOffset = byteLength;
    const totalObjs = offsets.length;
    pushStr(`xref\n0 ${totalObjs}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i < totalObjs; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }

    pushStr(
      `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
    );

    return new Blob(chunks, { type: 'application/pdf' });
  }
}
