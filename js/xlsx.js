/* xlsx.js — penulis .xlsx minimal di klien (zip tanpa kompresi + CRC32, teks inline). Dimuat hanya saat Unduh Excel. */
const Xlsx = (function () {
  const T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const enc = new TextEncoder();
  function zip(files) {
    const parts = [], cd = []; let off = 0;
    const u16 = n => [n & 255, (n >>> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    files.forEach(f => {
      const nm = enc.encode(f.n), d = typeof f.d === 'string' ? enc.encode(f.d) : f.d, c = crc(d);
      const lh = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 33, 0].concat(u32(c), u32(d.length), u32(d.length), u16(nm.length), [0, 0]));
      parts.push(lh, nm, d);
      cd.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 33, 0].concat(u32(c), u32(d.length), u32(d.length), u16(nm.length), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], u32(off))), nm);
      off += lh.length + nm.length + d.length;
    });
    let cdl = 0; cd.forEach(x => { cdl += x.length; });
    const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0].concat(u16(files.length), u16(files.length), u32(cdl), u32(off), [0, 0]));
    return new Blob(parts.concat(cd, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const X = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const kol = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  /** buat({judul, periode, instansi, dibuat, kolom:[{l,t}], baris:[[]], ringkasan:[{l,v}]}) → Blob */
  function buat(d) {
    const rows = []; let r = 1;
    const teks = (c, v, s) => '<c r="' + c + r + '" t="inlineStr"' + (s ? ' s="' + s + '"' : '') + '><is><t xml:space="preserve">' + X(v) + '</t></is></c>';
    const num = (c, v, s) => '<c r="' + c + r + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + Number(v) + '</v></c>';
    rows.push('<row r="' + r + '">' + teks('A', d.judul, 1) + '</row>'); r++;
    rows.push('<row r="' + r + '">' + teks('A', d.instansi + ' · ' + d.periode) + '</row>'); r++;
    rows.push('<row r="' + r + '">' + teks('A', 'Dibuat ' + d.dibuat) + '</row>'); r += 2;
    (d.ringkasan || []).forEach(x => { rows.push('<row r="' + r + '">' + teks('A', x.l, 2) + (x.t === 'uang' ? num('B', x.v, 4) : typeof x.v === 'number' ? num('B', x.v) : teks('B', x.v)) + '</row>'); r++; }); r++;
    rows.push('<row r="' + r + '">' + teks('A', 'No', 3) + d.kolom.map((k, i) => teks(kol(i + 1), k.l, 3)).join('') + '</row>'); r++;
    d.baris.forEach((b, n) => {
      rows.push('<row r="' + r + '">' + num('A', n + 1) + b.map((v, i) => { const t = d.kolom[i].t, c = kol(i + 1); if ((t === 'uang' || t === 'angka') && v !== '' && v != null && isFinite(Number(v))) return num(c, v, t === 'uang' ? 4 : 0); return teks(c, v); }).join('') + '</row>'); r++;
    });
    const lebar = ['<col min="1" max="1" width="6" customWidth="1"/>'].concat(d.kolom.map((k, i) => { let w = Math.max(String(k.l).length + 2, 10); d.baris.slice(0, 80).forEach(b => { w = Math.max(w, Math.min(48, String(b[i] == null ? '' : b[i]).length + 2)); }); return '<col min="' + (i + 2) + '" max="' + (i + 2) + '" width="' + w + '" customWidth="1"/>'; })).join('');
    const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>' + lebar + '</cols><sheetData>' + rows.join('') + '</sheetData></worksheet>';
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDE1FF"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>';
    return zip([
      { n: '[Content_Types].xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { n: '_rels/.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { n: 'xl/workbook.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Laporan" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { n: 'xl/_rels/workbook.xml.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { n: 'xl/styles.xml', d: styles }, { n: 'xl/worksheets/sheet1.xml', d: sheet }
    ]);
  }
  return { buat };
})();
