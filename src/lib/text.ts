const entities: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };

export const decode = (text: string) =>
	text
		.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
		.replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
		.replace(/&([a-z]+);/gi, (match, name) => entities[name.toLowerCase()] ?? match);

export const plain = (html: string) => decode(html.replace(/<[^>]*>/g, ''));

const inline = new Set(['em', 'i', 'strong', 'b', 'br', 'sup', 'sub']);
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function rich(html: string, skip = '') {
	const squash = (text: string) => text.replace(/\s+/g, '');
	let rest = squash(skip);
	if (!squash(plain(html)).startsWith(rest)) rest = '';
	let out = '';
	for (const [, close, name, text] of html.matchAll(/<(\/?)([a-z0-9]+)[^>]*>|([^<]+)/gi)) {
		if (text !== undefined) {
			let chunk = decode(text);
			while (rest && chunk) {
				if (/\s/.test(chunk[0])) chunk = chunk.slice(1);
				else (chunk = chunk.slice(1)), (rest = rest.slice(1));
			}
			out += escape(chunk.replace(/\s+/g, ' '));
		} else {
			const tag = name.toLowerCase();
			if (inline.has(tag)) out += tag === 'br' ? (close ? '' : '<br>') : `<${close}${tag}>`;
			else if (tag === 'p' && close) out += ' ';
		}
	}
	return out.replace(/<(\w+)>\s*<\/\1>/g, '').replace(/^(\s|<br>)+/, '').trim();
}

export function summary(html: string, max = 160) {
	const text = plain(html.replace(/<(br|\/(p|h\d|li|div))\b[^>]*>/gi, " ")).replace(/\s+/g, ' ').trim();
	if (text.length <= max) return text;
	const cut = text.slice(0, max - 1);
	return `${cut.slice(0, cut.lastIndexOf(' ')) || cut}…`;
}
