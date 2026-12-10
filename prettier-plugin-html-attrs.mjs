import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.join(process.env.APPDATA, 'npm', 'node_modules', 'index.js'));

const htmlPlugin = require('prettier/plugins/html');
const { printers, languages, parsers } = htmlPlugin;

const htmlPrinter = printers.html;
const originalPrint = htmlPrinter.print;

const { isArray } = Array;

function breakAllGroups(doc) {
  if (doc) {
    if (isArray(doc)) {
      for (const item of doc) {
        breakAllGroups(item);
      }
    } else if (typeof doc === 'object') {
      if (doc.type === 'group') {
        doc.break = doc.shouldBreak = true;
      }

      const { contents: c, parts: p } = doc;
      c && breakAllGroups(c);
      p && breakAllGroups(p);
    }
  }
}

function hasSignificantContent(e) {
  return e
    ? (e.name || e.children?.length)
      ? true
      : typeof e.value === 'string' && e.value.trim().length > 0
    : false;
}

const INLINE_TAGS = new Set([
  'a', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'code', 'data', 'dfn',
  'em', 'i', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span',
  'strong', 'sub', 'sup', 'time', 'title', 'u', 'var',
  'text', 'tspan',
]);

function customPrint(astPath, options, print) {
  const e = astPath.node ?? astPath.getValue?.();
  if (!e || (typeof e.name !== 'string' && (e.kind || e.type) !== 'element')) {
    return originalPrint.call(htmlPrinter, astPath, options, print);
  }
  const name = e.name.toLowerCase();
  const isInlineTag = INLINE_TAGS.has(name);
  const attributeCount = e.attrs?.length ?? 0;
  return originalPrint.call(
    htmlPrinter,
    astPath,
    {
      ...options,
      singleAttributePerLine: attributeCount > 1,
      bracketSameLine: attributeCount <= 1,
      htmlWhitespaceSensitivity: isInlineTag
        ? options.htmlWhitespaceSensitivity || 'css'
        : 'ignore',
    },
    print
  );
}

export default {
  languages,
  parsers,
  printers: {
    ...printers,
    html: {
      ...htmlPrinter,
      print: customPrint,
    },
  },
};
