import { createRequire } from 'node:module';
import path from 'node:path';

// prettier-ignore
const require = createRequire(
		path.join(
				process.env.APPDATA,
				'npm',
				'node_modules',
				'index.js'
		)
);

const htmlPlugin = require('prettier/plugins/html');

const defaultHtmlPrinter = htmlPlugin.printers.html;

export const printers = {
	'html-keep-doctype': {
		...defaultHtmlPrinter,
		print(path, options, print) {
			const e = path.getValue();
			return (
					e &&
					e.kind === 'docType' &&
					e.value?.toLowerCase() === 'html'
			)
				? '<!DOCTYPE html>'
				: defaultHtmlPrinter.print(path, options, print);
		}
	}
};

export const parsers = {
	html: {
		...htmlPlugin.parsers.html,
		astFormat: 'html-keep-doctype'
	}
};