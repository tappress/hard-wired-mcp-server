import { promises as fs } from "node:fs";
import path from "node:path";

async function requirePlaywright() {
  try {
    return await import("playwright");
  } catch {
    throw new Error(
      "Playwright is not installed for hard-wired-mcp-server. Run: npm i -D playwright"
    );
  }
}

function normalizeToolUrl(baseUrl, toolId, input) {
  if (
    toolId === "image-converter" &&
    typeof input?.conversionSlug === "string" &&
    input.conversionSlug.length > 0
  ) {
    return `${baseUrl}/tools/image-converter/${input.conversionSlug}`;
  }
  return `${baseUrl}/tools/${toolId}`;
}

function textOrEmpty(value) {
  return typeof value === "string" ? value : "";
}

function extToMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".ico") return "image/x-icon";
  return "application/octet-stream";
}

async function withRuntimeInput(input) {
  const next = { ...(input ?? {}) };
  if (typeof next.imagePath === "string" && next.imagePath.length > 0) {
    const bytes = await fs.readFile(next.imagePath);
    const mimeType = typeof next.mimeType === "string" && next.mimeType ? next.mimeType : extToMime(next.imagePath);
    next.imageDataUrl = `data:${mimeType};base64,${bytes.toString("base64")}`;
    if (typeof next.fileName !== "string" || !next.fileName) {
      next.fileName = path.basename(next.imagePath);
    }
  }
  return next;
}

async function runCurrentToolApi(page, input) {
  await page.waitForFunction(
    () => Boolean(globalThis.window?.hardWired?.currentTool?.run),
    undefined,
    { timeout: 15000 }
  );

  return page.evaluate(async (payload) => {
    const tool = window.hardWired?.currentTool;
    if (!tool) {
      throw new Error("window.hardWired.currentTool is not available on this page.");
    }
    const description = typeof tool.describe === "function" ? tool.describe() : null;
    const execution = await tool.run(payload ?? {});
    return {
      description,
      execution
    };
  }, input ?? {});
}

async function runLocalTextTool(page, input) {
  const value = textOrEmpty(input?.value);
  const mode = textOrEmpty(input?.mode);

  await page.waitForSelector("#input");
  await page.fill("#input", value);

  if (mode) {
    const modeExists = await page.$("#mode");
    if (modeExists) {
      await page.selectOption("#mode", mode);
    }
  }

  await page.click("button[type='submit']");

  const outputSelector = ".output-box pre";
  await page.waitForSelector(outputSelector, { timeout: 15000 });
  const output = textOrEmpty(await page.textContent(outputSelector));

  const errorText = textOrEmpty(await page.textContent("p.text-red-700"));
  return {
    output,
    error: errorText || null
  };
}

async function runImageConverter(page, input) {
  const imagePath = textOrEmpty(input?.imagePath);
  if (!imagePath) {
    throw new Error("imagePath is required for image-converter browser execution.");
  }

  await page.waitForSelector("#image-convert-input");
  await page.setInputFiles("#image-convert-input", imagePath);

  const outputFormat = textOrEmpty(input?.outputFormat).toLowerCase();
  if (outputFormat) {
    const formatSelect = await page.$("#convert-format");
    if (formatSelect) {
      await page.selectOption("#convert-format", outputFormat);
    }
  }

  if (typeof input?.quality === "number") {
    const qualitySlider = await page.$("#convert-quality");
    if (qualitySlider) {
      const q = Math.max(0.1, Math.min(1, Number(input.quality)));
      await page.fill("#convert-quality", String(q));
    }
  }

  await page.click("button[type='submit']");
  await page.waitForSelector("a[download]", { timeout: 30000 });

  const data = await page.evaluate(async () => {
    const link = document.querySelector("a[download]");
    if (!(link instanceof HTMLAnchorElement)) {
      throw new Error("Download link not found.");
    }

    const href = link.href;
    const fileName = link.download || "converted-image";
    const response = await fetch(href);
    const blob = await response.blob();
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return {
      fileName,
      mimeType: blob.type || "application/octet-stream",
      base64: btoa(binary),
      bytes: bytes.length
    };
  });

  return {
    fileName: data.fileName,
    mimeType: data.mimeType,
    bytes: data.bytes,
    base64: data.base64
  };
}

export async function executeBrowserTool(toolId, input) {
  const baseUrl = process.env.HARD_WIRED_WEB_BASE_URL ?? "https://hard-wired.org";
  const { chromium } = await requirePlaywright();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    const runtimeInput = await withRuntimeInput(input);
    const url = normalizeToolUrl(baseUrl, toolId, runtimeInput);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });

    if (
      toolId === "number-base-converter" ||
      toolId === "base64-encoder-decoder" ||
      toolId === "url-encoder-decoder" ||
      toolId === "hash-generator" ||
      toolId === "text-transformer" ||
      toolId === "unix-timestamp-converter"
    ) {
      try {
        const fromRuntime = await runCurrentToolApi(page, runtimeInput);
        return { adapter: "browser", toolId, url, via: "currentTool", ...fromRuntime };
      } catch {
        const fromDom = await runLocalTextTool(page, runtimeInput);
        return { adapter: "browser", toolId, url, via: "dom-fallback", ...fromDom };
      }
    }

    if (toolId === "image-converter") {
      try {
        const fromRuntime = await runCurrentToolApi(page, runtimeInput);
        return { adapter: "browser", toolId, url, via: "currentTool", ...fromRuntime };
      } catch {
        const result = await runImageConverter(page, runtimeInput);
        return { adapter: "browser", toolId, url, via: "dom-fallback", ...result };
      }
    }

    if (toolId === "image-resizer" || toolId === "image-cropper") {
      const fromRuntime = await runCurrentToolApi(page, runtimeInput);
      return { adapter: "browser", toolId, url, via: "currentTool", ...fromRuntime };
    }

    throw new Error(`Browser adapter flow is not implemented yet for ${toolId}.`);
  } finally {
    await page.close();
    await browser.close();
  }
}
