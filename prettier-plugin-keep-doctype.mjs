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

// prettier-ignore
const INLINE_TAGS = new Set([
  // — HTML —
	'a', 'abbr',
	'b', 'bdi', 'bdo',
	'cite', 'code',
	'data', 'dfn',
	'em',
	'i',
	'kbd',
	'mark',
	'q',
	's', 'samp', 'small', 'span', 'strong', 'sub', 'sup',
	'time',
	'u',
	'var',
  // — SVG —
	'text', 'tspan'
]);

const { isArray } = Array;

function getNodeKind(node) {
	return node && (node.kind || node.type);
}

function isDocTypeNode(node) {
	return (
		getNodeKind(node) === 'docType' &&
		String(node?.value ?? '').toLowerCase() === 'html'
	);
}

function getFirstString(doc) {
	if (doc) {
		if (typeof doc === 'string') {
			return doc.trimStart() ? doc : '';
		}
		if (typeof doc === 'object') {
			if (isArray(doc)) {
				for (const item of doc) {
					const s = getFirstString(item);
					if (s) {
						return s;
					}
				}
				return '';
			}
			return getFirstString(doc.contents) || getFirstString(doc.parts) || '';
		}
	}
	return '';
}

function isOpeningTagGroup(doc) {
	if (doc?.type !== 'group') {
		return false;
	}
	const str = getFirstString(doc.contents).trimStart();
	return str.startsWith('<') && !str.startsWith('</') && !str.startsWith('<!');
}

function breakAllGroups(doc) {
	if (doc) {
		if (doc.type === 'group') {
			doc.break = true;
			doc.shouldBreak = true;
		}
		if (isArray(doc)) {
			for (const item of doc) {
				breakAllGroups(item);
			}
		} else if (typeof doc === 'object') {
			const { contents: c, parts: p } = doc;
			c && breakAllGroups(c);
			p && breakAllGroups(p);
		}
	}
}

function breakOpeningTag(doc) {
	if (doc) {
		if (isOpeningTagGroup(doc)) {
			breakAllGroups(doc);
			return true;
		}
		if (typeof doc === 'object') {
			if (isArray(doc)) {
				for (const item of doc) {
					if (breakOpeningTag(item)) {
						return true;
					}
				}
				return false;
			}
			return breakOpeningTag(doc.contents) || breakOpeningTag(doc.parts) || false;
		}
	}
	return false;
}

const hasSignificantContent = child => {
	if (child) {
		if (child.name || child.children?.length) {
			return true;
		}
		const v = child.value;
		if (typeof v === 'string') {
			return v.trim().length > 0;
		}
	}
	return false;
};

const defaultHtmlPrinter = htmlPlugin.printers.html;
const originalPrint = defaultHtmlPrinter.print;

function customPrint(astPath, options, print) {
	const e = astPath.node || astPath.getValue?.();
	if (isDocTypeNode(e)) {
		return '<!DOCTYPE html>';
	}
	if (
		!e || (
			typeof e.name !== 'string' &&
			getNodeKind(e) !== 'element'
		)
	) {
		return originalPrint(astPath, options, print);
	}
	const tagName = e.name?.toLowerCase();
	const isInlineTag = INLINE_TAGS.has(tagName);
	let formattedDoc = originalPrint(
		astPath,
		{
			...options,
			bracketSameLine: false,
			singleAttributePerLine: true,
			htmlWhitespaceSensitivity: isInlineTag
				? options.htmlWhitespaceSensitivity || 'css'
				: 'ignore'
		},
		print
	);
	if (formattedDoc) {
		if (e.attrs?.length) {
			breakOpeningTag(formattedDoc);
		}

		if (
			!isInlineTag &&
			e.children?.some(hasSignificantContent)
		) {
			if (formattedDoc.type !== 'group') {
				formattedDoc = {
					type: 'group',
					contents: formattedDoc,
					break: true,
					shouldBreak: true
				};
			}
			breakAllGroups(formattedDoc);
		}
	}

	return formattedDoc;
}

defaultHtmlPrinter.print = customPrint;

export const printers = htmlPlugin.printers;

const baseParsers = htmlPlugin.parsers;

export const parsers = {
	...baseParsers,
	html: {
		...baseParsers.html,
		postprocess(text, options) {
			const base = baseParsers.html.postprocess
				? baseParsers.html.postprocess(text, options)
				: text;
			return base.replace(/<!doctype\s+html\s*>/gi, '<!DOCTYPE html>');
		}
	}
};

export const languages = htmlPlugin.languages;
export default htmlPlugin;
