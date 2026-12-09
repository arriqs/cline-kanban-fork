const TASK_ID_LENGTH = 5;
const MAX_SHORT_ID_ATTEMPTS = 16;
const MAX_FALLBACK_ATTEMPTS = 16;

function normalizeTaskIdToken(raw: string): string {
	return raw.replaceAll("-", "").trim();
}

export function createShortTaskId(randomUuid: () => string): string {
	return normalizeTaskIdToken(randomUuid()).slice(0, TASK_ID_LENGTH);
}

export function createUniqueTaskId(existingIds: ReadonlySet<string>, randomUuid: () => string): string {
	let lastToken = "";
	for (let attempt = 0; attempt < MAX_SHORT_ID_ATTEMPTS; attempt += 1) {
		lastToken = normalizeTaskIdToken(randomUuid());
		const candidate = lastToken.slice(0, TASK_ID_LENGTH);
		if (candidate && !existingIds.has(candidate)) {
			return candidate;
		}
	}

	if (lastToken && !existingIds.has(lastToken)) {
		return lastToken;
	}

	for (let attempt = 0; attempt < MAX_FALLBACK_ATTEMPTS; attempt += 1) {
		const token = normalizeTaskIdToken(randomUuid());
		if (token && !existingIds.has(token)) {
			return token;
		}
		const candidate = `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
		if (candidate && !existingIds.has(candidate)) {
			return candidate;
		}
	}

	const base = lastToken.slice(0, TASK_ID_LENGTH) || Date.now().toString(36) || "task";
	let suffix = 1;
	while (existingIds.has(`${base}${suffix.toString(36)}`)) {
		suffix += 1;
	}
	return `${base}${suffix.toString(36)}`;
}
