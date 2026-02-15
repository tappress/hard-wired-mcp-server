export const FALLBACK_CATALOG = {
  schemaVersion: "1.0.0",
  tools: [
    {
      slug: "number-base-converter",
      urlPath: "/tools/number-base-converter",
      title: "Number Base Converter (Hex, Dec, Bin, Oct)",
      description: "Convert numbers between hexadecimal, decimal, binary, and octal in the browser.",
      keywords: ["hex to decimal", "binary converter", "octal converter"],
      category: "conversion",
      runtime: "browser"
    },
    {
      slug: "base64-encoder-decoder",
      urlPath: "/tools/base64-encoder-decoder",
      title: "Base64 Encoder and Decoder",
      description: "Encode text to Base64 or decode Base64 to plain text.",
      keywords: ["base64 encode", "base64 decode"],
      category: "encoding",
      runtime: "browser"
    },
    {
      slug: "url-encoder-decoder",
      urlPath: "/tools/url-encoder-decoder",
      title: "URL Encoder and Decoder",
      description: "Encode/decode URL components safely for query strings and redirects.",
      keywords: ["url encode", "url decode"],
      category: "encoding",
      runtime: "browser"
    },
    {
      slug: "hash-generator",
      urlPath: "/tools/hash-generator",
      title: "Text Hash Generator (SHA-1, SHA-256, SHA-384, SHA-512)",
      description: "Generate SHA hashes from text in your browser.",
      keywords: ["sha256", "sha512", "hash tool"],
      category: "hashing",
      runtime: "browser"
    },
    {
      slug: "text-transformer",
      urlPath: "/tools/text-transformer",
      title: "Text Transformer",
      description: "Transform text with common formatting modes.",
      keywords: ["uppercase", "lowercase", "trim text"],
      category: "text",
      runtime: "browser"
    },
    {
      slug: "unix-timestamp-converter",
      urlPath: "/tools/unix-timestamp-converter",
      title: "Unix Timestamp Converter",
      description: "Convert between Unix timestamps and human-readable date/time.",
      keywords: ["unix timestamp", "epoch converter"],
      category: "time",
      runtime: "browser"
    },
    {
      slug: "image-resizer",
      urlPath: "/tools/image-resizer",
      title: "Image Resizer",
      description: "Resize PNG, JPG, and WebP images in-browser.",
      keywords: ["resize image", "image dimensions"],
      category: "image",
      runtime: "browser"
    },
    {
      slug: "image-cropper",
      urlPath: "/tools/image-cropper",
      title: "Image Cropper",
      description: "Crop images with a visual editor in-browser.",
      keywords: ["crop image", "image crop tool"],
      category: "image",
      runtime: "browser"
    },
    {
      slug: "image-converter",
      urlPath: "/tools/image-converter",
      title: "Image Converter (PNG, JPG, WebP, ICO)",
      description: "Convert image formats locally in your browser.",
      keywords: ["png to jpg", "jpg to webp", "png to ico"],
      category: "image",
      runtime: "browser"
    }
  ]
};
