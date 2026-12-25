import { test } from "node:test";
import assert from "node:assert/strict";
import { missingNames, parseTemplate, resolveHeaders, resolveValue } from "./optional-env.ts";

test("optional ref is parsed", () => {
	assert.deepEqual(parseTemplate("Bearer ${T?}"), [
		{ type: "literal", value: "Bearer " },
		{ type: "env", name: "T", optional: true },
	]);
});

test("required refs stay required", () => {
	assert.equal(resolveValue("${T}", {}), undefined);
	assert.equal(resolveValue("$T", {}), undefined);
	assert.deepEqual(missingNames("${T} $U ${V?}", {}), ["T", "U"]);
});

test("unset optional ref in a value resolves to empty text", () => {
	assert.equal(resolveValue("a${T?}b", {}), "ab");
	assert.equal(resolveValue("a${T?}b", { T: "x" }), "axb");
});

test("header with unset optional ref is omitted whole", () => {
	assert.deepEqual(resolveHeaders({ Authorization: "Bearer ${TOKEN?}", "X-A": "1" }, {}), { "X-A": "1" });
});

test("header with set optional ref is sent", () => {
	assert.deepEqual(resolveHeaders({ Authorization: "Bearer ${TOKEN?}" }, { TOKEN: "abc" }), {
		Authorization: "Bearer abc",
	});
});

test("empty env value counts as unset", () => {
	assert.deepEqual(resolveHeaders({ Authorization: "Bearer ${TOKEN?}" }, { TOKEN: "" }), {});
});

test("required unset ref in a header throws", () => {
	assert.throws(() => resolveHeaders({ A: "${NOPE}" }, {}), /missing env NOPE/);
});

test("mixed required and optional: required still throws", () => {
	assert.throws(() => resolveHeaders({ A: "${NOPE}-${T?}" }, {}), /NOPE/);
});

test("escapes and bad names stay literal", () => {
	assert.equal(resolveValue("$$HOME", {}), "$HOME");
	assert.equal(resolveValue("${1BAD?}", {}), "${1BAD?}");
	assert.equal(resolveValue("${OPEN", {}), "${OPEN");
});
