// Converts a TTF/OTF file to Three.js typeface.json format.
// Usage: node convert-font.js <input.ttf> <output.json> <familyName>

import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'fs';

const [, , src, dest, name] = process.argv;
if (!src || !dest) {
  console.error('Usage: node convert-font.js <input.ttf> <output.json> <familyName>');
  process.exit(1);
}

const buf   = readFileSync(src);
const font  = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

const CHARS = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~'
            + '★♥✦◆●▲✿❋©®™∞✓✗⚡☀';

const glyphs = {};

for (const ch of CHARS) {
  const g = font.charToGlyph(ch);
  if (!g) continue;

  // Build SVG path string in Three.js typeface format (m/l/c/q/z lower-case)
  let o = '';
  const cmds = g.path.commands;
  for (const cmd of cmds) {
    switch (cmd.type) {
      case 'M': o += `m ${cmd.x} ${cmd.y} `; break;
      case 'L': o += `l ${cmd.x} ${cmd.y} `; break;
      case 'C': o += `c ${cmd.x1} ${cmd.y1} ${cmd.x2} ${cmd.y2} ${cmd.x} ${cmd.y} `; break;
      case 'Q': o += `q ${cmd.x1} ${cmd.y1} ${cmd.x} ${cmd.y} `; break;
      case 'Z': o += 'z '; break;
    }
  }

  glyphs[ch] = {
    ha:    g.advanceWidth ?? 0,
    x_min: g.xMin ?? 0,
    x_max: g.xMax ?? 0,
    o:     o.trim(),
  };
}

const bb = font.tables.head.macStyle !== undefined ? {
  xMin: font.tables.head.xMin,
  yMin: font.tables.head.yMin,
  xMax: font.tables.head.xMax,
  yMax: font.tables.head.yMax,
} : {};

const out = {
  glyphs,
  familyName:          name || font.names.fontFamily?.en || 'Custom',
  ascender:            font.ascender,
  descender:           font.descender,
  underlinePosition:   font.tables.post?.underlinePosition  ?? -100,
  underlineThickness:  font.tables.post?.underlineThickness ??  50,
  boundingBox:         bb,
  resolution:          1000,
  original_font_information: {},
};

writeFileSync(dest, JSON.stringify(out));
console.log(`Wrote ${Object.keys(glyphs).length} glyphs → ${dest}`);
