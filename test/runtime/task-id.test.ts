import { afterEach, describe, expect, it, vi } from "vitest";

import type { RuntimeBoardData } from "../../src/core/api-contract";
import { addTaskToColumn } from "../../src/core/task-board-mutations";
import { createUniqueTaskId } from "../../src/core/task-id";
import { normalizeTaskIdForWorktreePath } from "../../src/workspace/task-worktree-path";

function createBoard(): RuntimeBoardData {
	return {
		columns: [
			{ id: "backlog", title: "Backlog", cards: [] },
			{ id: "in_progress", title: "In Progress", cards: [] },
			{ id: "review", title: "Review", cards: [] },
			{ id: "trash", title: "Trash", cards: [] },
		],
		dependencies: [],
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("createUniqueTaskId", () => {
	it("returns a 5-character short ID when a non-colliding candidate is found within retry attempts", () => {
		const existingIds = new Set<string>(["aaaaa", "bbbbb"]);
		const sequence = ["aaaaa-0000", "bbbbb-0000", "ccccc-1234"];
		let callIndex = 0;

		const nextId = createUniqueTaskId(existingIds, () => {
			const value = sequence[callIndex] ?? "ddddd-0000";
			callIndex += 1;
			return value;
		});

		expect(nextId).toBe("ccccc");
		expect(callIndex).toBe(3);
	});

	it("never returns a duplicate ID after repeated collisions exhaust short-ID retries", () => {
		const existingIds = new Set<string>(["aaaaa"]);
		const collidingUuid = () => "aaaaa-1111-2222-3333-444444444444";

		for (let index = 0; index < 25; index += 1) {
			const nextId = createUniqueTaskId(existingIds, collidingUuid);
			expect(nextId.length).toBeGreaterThan(0);
			expect(existingIds.has(nextId)).toBe(false);
			expect(() => normalizeTaskIdForWorktreePath(nextId)).not.toThrow();
			existingIds.add(nextId);
		}
	});

	it("never returns a duplicate ID even when Date.now and Math.random also collide", () => {
		const fixedNow = 1_700_000_000_000;
		vi.spyOn(Date, "now").mockReturnValue(fixedNow);
		vi.spyOn(Math, "random").mockReturnValue(0.123456789);

		const timestampPrefix = fixedNow.toString(36).slice(0, 5);
		const existingIds = new Set<string>(["aaaaa", timestampPrefix]);
		const collidingUuid = () => "aaaaa-1111-2222-3333-444444444444";

		for (let index = 0; index < 25; index += 1) {
			const nextId = createUniqueTaskId(existingIds, collidingUuid);
			expect(nextId.length).toBeGreaterThan(0);
			expect(existingIds.has(nextId)).toBe(false);
			expect(() => normalizeTaskIdForWorktreePath(nextId)).not.toThrow();
			existingIds.add(nextId);
		}
	});

	it("handles empty or hyphen-only UUID values without returning empty or duplicate IDs", () => {
		const existingIds = new Set<string>();

		for (let index = 0; index < 10; index += 1) {
			const nextId = createUniqueTaskId(existingIds, () => "---");
			expect(nextId.length).toBeGreaterThan(0);
			expect(existingIds.has(nextId)).toBe(false);
			expect(() => normalizeTaskIdForWorktreePath(nextId)).not.toThrow();
			existingIds.add(nextId);
		}
	});

	it("assigns unique IDs to every newly created task on a board under repeated collisions", () => {
		let board = createBoard();
		const collidingUuid = () => "aaaaa-0000-0000-0000-000000000000";
		const seenIds = new Set<string>();

		for (let index = 0; index < 20; index += 1) {
			const result = addTaskToColumn(
				board,
				"backlog",
				{
					prompt: `Task ${index}`,
					baseRef: "main",
				},
				collidingUuid,
			);
			expect(seenIds.has(result.task.id)).toBe(false);
			seenIds.add(result.task.id);
			board = result.board;
		}

		const backlogIds = board.columns.find((column) => column.id === "backlog")?.cards.map((card) => card.id) ?? [];
		expect(backlogIds).toHaveLength(20);
		expect(new Set(backlogIds).size).toBe(20);
	});
});
