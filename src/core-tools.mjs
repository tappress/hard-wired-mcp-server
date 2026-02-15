import crypto from "node:crypto";

function normalizeBase(base) {
  const value = Number(base);
  if (!Number.isInteger(value) || value < 2 || value > 36) {
    throw new Error("Base must be an integer between 2 and 36.");
  }
  return value;
}

function transformText(mode, value) {
  const input = String(value ?? "");
  switch (mode) {
    case "uppercase":
      return input.toUpperCase();
    case "lowercase":
      return input.toLowerCase();
    case "trim":
      return input.trim();
    case "collapse-spaces":
      return input.replace(/\s+/g, " ").trim();
    default:
      throw new Error(`Unsupported text transform mode: ${mode}`);
  }
}

export function executeCoreTool(toolId, input) {
  switch (toolId) {
    case "number-base-converter": {
      const valueRaw = String(input?.value ?? "").trim();
      const fromBase = normalizeBase(input?.fromBase ?? 10);
      if (!valueRaw) {
        throw new Error("Input value is required.");
      }
      const parsed = Number.parseInt(valueRaw, fromBase);
      if (!Number.isFinite(parsed)) {
        throw new Error("Input value is not valid for the specified base.");
      }
      return {
        decimal: parsed.toString(10),
        binary: parsed.toString(2),
        octal: parsed.toString(8),
        hex: parsed.toString(16).toUpperCase()
      };
    }
    case "base64-encoder-decoder": {
      const mode = String(input?.mode ?? "encode");
      const value = String(input?.value ?? "");
      if (mode === "encode") {
        return { mode, output: Buffer.from(value, "utf8").toString("base64") };
      }
      if (mode === "decode") {
        return { mode, output: Buffer.from(value, "base64").toString("utf8") };
      }
      throw new Error("Mode must be 'encode' or 'decode'.");
    }
    case "url-encoder-decoder": {
      const mode = String(input?.mode ?? "encode");
      const value = String(input?.value ?? "");
      if (mode === "encode") {
        return { mode, output: encodeURIComponent(value) };
      }
      if (mode === "decode") {
        return { mode, output: decodeURIComponent(value) };
      }
      throw new Error("Mode must be 'encode' or 'decode'.");
    }
    case "hash-generator": {
      const value = String(input?.value ?? "");
      const algorithm = String(input?.algorithm ?? "sha256").toLowerCase();
      if (!["sha1", "sha256", "sha384", "sha512"].includes(algorithm)) {
        throw new Error("Unsupported algorithm. Use sha1, sha256, sha384, or sha512.");
      }
      return { algorithm, output: crypto.createHash(algorithm).update(value).digest("hex") };
    }
    case "text-transformer": {
      const mode = String(input?.mode ?? "uppercase");
      const value = String(input?.value ?? "");
      return { mode, output: transformText(mode, value) };
    }
    default:
      throw new Error(`Tool ${toolId} does not have a core adapter yet.`);
  }
}

export function hasCoreTool(toolId) {
  return [
    "number-base-converter",
    "base64-encoder-decoder",
    "url-encoder-decoder",
    "hash-generator",
    "text-transformer"
  ].includes(toolId);
}
