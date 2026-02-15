import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const artifacts = new Map();

function asText(content) {
  if (typeof content === "string") return content;
  return JSON.stringify(content, null, 2);
}

export function createArtifact({ name, kind, content }) {
  const text = asText(content);
  const bytes = Buffer.byteLength(text, "utf8");
  const artifactId = `art_${crypto.randomUUID().replaceAll("-", "")}`;
  const sha256 = crypto.createHash("sha256").update(text).digest("hex");
  const createdAt = new Date().toISOString();
  const meta = {
    artifactId,
    name,
    kind,
    bytes,
    charCount: text.length,
    sha256,
    createdAt
  };
  artifacts.set(artifactId, { meta, text });
  return meta;
}

export function getArtifactMeta(artifactId) {
  return artifacts.get(artifactId)?.meta ?? null;
}

export function readArtifact(artifactId, offset = 0, length = 4096) {
  const item = artifacts.get(artifactId);
  if (!item) return null;

  const start = Math.max(0, Number(offset) || 0);
  const span = Math.max(0, Number(length) || 0);
  const end = start + span;
  const chunk = item.text.slice(start, end);

  return {
    artifactId,
    offset: start,
    length: chunk.length,
    chunk,
    isEnd: end >= item.text.length,
    totalChars: item.meta.charCount
  };
}

export async function writeArtifactToFile(artifactId, targetPath, overwrite = false) {
  const item = artifacts.get(artifactId);
  if (!item) {
    throw new Error("Artifact not found.");
  }

  const normalized = path.normalize(targetPath);
  const root = path.resolve(process.cwd());
  const absolute = path.resolve(root, normalized);

  if (!absolute.startsWith(root + path.sep) && absolute !== root) {
    throw new Error("Path must be inside the MCP server working directory.");
  }

  try {
    const stat = await fs.stat(absolute);
    if (stat.isFile() && !overwrite) {
      throw new Error("Target file exists. Set overwrite=true to replace it.");
    }
  } catch {
    // Ignore if file does not exist.
  }

  await fs.mkdir(path.dirname(absolute), { recursive: true });
  await fs.writeFile(absolute, item.text, "utf8");

  return {
    artifactId,
    path: path.relative(root, absolute) || ".",
    bytes: item.meta.bytes
  };
}
