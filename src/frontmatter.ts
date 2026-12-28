import { parse } from "yaml";

export interface MarkdownDocument {
  readonly data: Record<string, unknown>;
  readonly body: string;
}

export function parseMarkdown(source: string, file: string): MarkdownDocument {
  const normalized = source.replace(/^\uFEFF/, "");
  if (!normalized.startsWith("---\n") && !normalized.startsWith("---\r\n")) {
    return { data: {}, body: normalized };
  }

  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(normalized);
  if (!match) {
    throw new Error(`${file}: unclosed YAML frontmatter`);
  }

  const value: unknown = parse(match[1]);
  if (value === null || value === undefined) {
    return { data: {}, body: normalized.slice(match[0].length) };
  }
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${file}: frontmatter must be a YAML mapping`);
  }

  return {
    data: value as Record<string, unknown>,
    body: normalized.slice(match[0].length),
  };
}

export function requiredString(
  data: Record<string, unknown>,
  key: string,
  file: string,
): string {
  const value = data[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${file}: frontmatter ${key} must be a non-empty string`);
  }
  return value.trim();
}

export function optionalString(
  data: Record<string, unknown>,
  key: string,
  file: string,
): string | undefined {
  const value = data[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${file}: frontmatter ${key} must be a non-empty string when set`);
  }
  return value.trim();
}

export function autoinvoke(data: Record<string, unknown>, file: string): boolean {
  const metadata = data.metadata;
  let opencode: unknown;
  if (metadata !== undefined) {
    if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) {
      throw new Error(`${file}: frontmatter metadata must be a mapping`);
    }
    opencode = (metadata as Record<string, unknown>)["opencode/autoinvoke"];
    if (opencode !== undefined && typeof opencode !== "boolean") {
      throw new Error(`${file}: metadata.opencode/autoinvoke must be a boolean`);
    }
  }

  const legacy = data["disable-model-invocation"];
  if (legacy !== undefined && typeof legacy !== "boolean") {
    throw new Error(`${file}: disable-model-invocation must be a boolean`);
  }

  // OpenCode gives metadata.opencode/autoinvoke precedence over the portability field.
  if (typeof opencode === "boolean") return opencode;
  if (typeof legacy === "boolean") return !legacy;
  return true;
}
