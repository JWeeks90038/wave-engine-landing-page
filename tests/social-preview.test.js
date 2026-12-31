const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

test("public pages reference the correctly formatted social preview", async () => {
  const root = path.join(__dirname, "..");
  const imagePath = "Images/optimized/wave-engine-share-v2.jpg";
  const imageUrl = `https://waveenginemusic.com/${imagePath}`;
  const metadata = await sharp(path.join(root, imagePath)).metadata();
  assert.equal(metadata.format, "jpeg");
  assert.equal(metadata.width, 1200);
  assert.equal(metadata.height, 630);
  assert.ok(fs.statSync(path.join(root, imagePath)).size < 1024 * 1024);

  for (const page of [
    "index.html", "about.html", "album-generator.html", "apparel.html", "artist.html",
    "blog.html", "contact.html", "jonas-weeks.html", "music.html", "stream.html", "legal/policies.html"
  ]) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    for (const tag of [
      `property="og:image" content="${imageUrl}"`,
      `name="twitter:image" content="${imageUrl}"`,
      'property="og:image:type" content="image/jpeg"',
      'property="og:image:width" content="1200"',
      'property="og:image:height" content="630"',
      'name="twitter:card" content="summary_large_image"'
    ]) {
      assert.ok(html.includes(tag), `${page} is missing ${tag}`);
    }
  }
});

test("homepage sharing descriptions use the Wave Engine tagline", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /property="og:description"\s+content="CINEMATIC\. PATRIOTIC\. INDEPENDENT\."/);
  assert.match(html, /name="twitter:description"\s+content="CINEMATIC\. PATRIOTIC\. INDEPENDENT\."/);
});
