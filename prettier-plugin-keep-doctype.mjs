import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.join(process.env.APPDATA ?? '', 'npm', 'node_modules', 'index.js'));

const { printers, languages, parsers } = require('prettier/plugins/html');

const baseHtmlPrinter = printers.html;
const originalPrint = baseHtmlPrinter.print;

function printHtmlWithCanonicalDoctype(astPath, options, print) {
 const e = astPath.node ?? astPath.getValue?.();
 return (e?.value?.toLowerCase?.() === 'html' && (e.kind === 'docType' || e.type === 'docType')) ? '<!DOCTYPE html>': originalPrint.call(baseHtmlPrinter, astPath, options, print);
}

export default {
 languages,
 parsers,
 printers: {
  ...printers,
  html: {
   ...baseHtmlPrinter,
   print: printHtmlWithCanonicalDoctype
  },
 },
};
