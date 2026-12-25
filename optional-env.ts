// Config value templates with optional env refs: ${NAME?} (demo for pi issue 13451).

export type TemplatePart =
	| { type: "literal"; value: string }
	| { type: "env"; name: string; optional: boolean };

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const NAME_PREFIX_RE = /^[A-Za-z_][A-Za-z0-9_]*/;

/** Parse "$NAME", "${NAME}" and "${NAME?}". "$$" is a literal "$". */
export function parseTemplate(config: string): TemplatePart[] {
	const parts: TemplatePart[] = [];
	const literal = (value: string) => {
		if (!value) return;
		const last = parts[parts.length - 1];
		if (last?.type === "literal") last.value += value;
		else parts.push({ type: "literal", value });
	};
	let i = 0;
	while (i < config.length) {
		const d = config.indexOf("$", i);
		if (d < 0) {
			literal(config.slice(i));
			break;
		}
		literal(config.slice(i, d));
		const next = config[d + 1];
		if (next === "$") {
			literal("$");
			i = d + 2;
		} else if (next === "{") {
			const end = config.indexOf("}", d + 2);
			if (end < 0) {
				literal("$");
				i = d + 1;
				continue;
			}
			const raw = config.slice(d + 2, end);
			const optional = raw.endsWith("?");
			const name = optional ? raw.slice(0, -1) : raw;
			if (NAME_RE.test(name)) parts.push({ type: "env", name, optional });
			else literal(config.slice(d, end + 1));
			i = end + 1;
		} else {
			const m = config.slice(d + 1).match(NAME_PREFIX_RE);
			if (m) {
				parts.push({ type: "env", name: m[0], optional: false });
				i = d + 1 + m[0].length;
			} else {
				literal("$");
				i = d + 1;
			}
		}
	}
	return parts;
}

type Env = Record<string, string | undefined>;

function lookup(name: string, env: Env): string | undefined {
	return env[name] || undefined; // empty counts as unset
}

/** Resolve one value. A required ref that is unset gives undefined. An unset optional ref gives "". */
export function resolveValue(config: string, env: Env): string | undefined {
	let out = "";
	for (const part of parseTemplate(config)) {
		if (part.type === "literal") {
			out += part.value;
			continue;
		}
		const v = lookup(part.name, env);
		if (v === undefined) {
			if (part.optional) continue;
			return undefined;
		}
		out += v;
	}
	return out;
}

/** Names of required refs that are unset. Optional refs are never missing. */
export function missingNames(config: string, env: Env): string[] {
	const names = new Set<string>();
	for (const part of parseTemplate(config)) {
		if (part.type === "env" && !part.optional && lookup(part.name, env) === undefined) names.add(part.name);
	}
	return [...names];
}

/**
 * Resolve headers. A header with an unset optional ref is omitted whole,
 * so "Bearer ${TOKEN?}" never becomes "Bearer ". A required unset ref throws.
 */
export function resolveHeaders(headers: Record<string, string>, env: Env): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [key, template] of Object.entries(headers)) {
		const missing = missingNames(template, env);
		if (missing.length > 0) throw new Error(`Header "${key}": missing env ${missing.join(", ")}`);
		const parts = parseTemplate(template);
		const omit = parts.some((p) => p.type === "env" && p.optional && lookup(p.name, env) === undefined);
		if (omit) continue;
		const value = resolveValue(template, env) ?? "";
		out[key] = value;
	}
	return out;
}
