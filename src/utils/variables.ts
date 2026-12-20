// Variables are written as `$name`; the old `name=expr` form keeps working.
// Internally names are stored without the `$`.

const DOLLAR_DEFINITION = /^\s*\$([a-zA-Z_]+)\s*(?:=|(?=\.?\d))(.*)$/;

export interface ParsedLine {
	variable?: string;
	body: string;
}

export interface Segment {
	text: string;
	kind: 'text' | 'variable' | 'tag';
}

// `$a=1`, `$a 1` and `$a1` define `a`; `a=1` is the old form
export function parseLine(text: string): ParsedLine {
	const dollar = text.match(DOLLAR_DEFINITION);
	if (dollar) {
		return { variable: dollar[1], body: dollar[2].trim() };
	}
	const trimmed = text.trim();
	if (!trimmed.includes('=')) {
		return { body: trimmed };
	}
	const [name, body] = trimmed.split('=');
	return { variable: name.replace(/\s/g, '') || undefined, body: body.trim() };
}

export function findNames(body: string): string[] {
	return body.match(/[a-zA-Z_]+/g) || [];
}

// an unknown `$name` stays in the expression, so it fails to evaluate
export function replaceVariables(body: string, values: Record<string, unknown>): string {
	return body.replace(/\$?\b([a-zA-Z_]+)\b/g, (match, name) => {
		if (!Object.prototype.hasOwnProperty.call(values, name)) {
			return match;
		}
		return String(values[name]);
	});
}

export function toSegments(text: string, known: Set<string>): Segment[] {
	return text
		.split(/(\$?[a-zA-Z_]+)/)
		.filter((part) => part !== '')
		.map((part) => {
			const isTag = part.startsWith('$');
			if (!known.has(isTag ? part.slice(1) : part)) {
				return { text: part, kind: 'text' };
			}
			return { text: part, kind: isTag ? 'tag' : 'variable' };
		});
}
