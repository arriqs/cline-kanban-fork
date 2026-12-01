import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("0x coding session acceptance note", () => {
	it("contains at least two nonempty non-heading lines", () => {
		const notePath = fileURLToPath(new URL("./0x-coding-session-note.md", import.meta.url));
		const note = readFileSync(notePath, "utf8");
		const bodyLines = note
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter((line) => line.length > 0 && !line.startsWith("#"));

		expect(bodyLines.length).toBeGreaterThanOrEqual(2);
	});
});
