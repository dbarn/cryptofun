const fs = require("fs");
const path = require("path");

const artifactsDir = path.join(__dirname, "..", "artifacts");

if (!fs.existsSync(artifactsDir)) {
  fs.mkdirSync(artifactsDir, { recursive: true });
}

const artifactPath = path.join(artifactsDir, `mobile-build-${Date.now()}.txt`);
const artifactContents = `Mobile build placeholder artifact generated at ${new Date().toISOString()}`;

fs.writeFileSync(artifactPath, artifactContents, { encoding: "utf-8" });

console.log(`Created mobile artifact at ${artifactPath}`);
