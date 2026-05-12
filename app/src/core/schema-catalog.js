const fs = require("fs");
const path = require("path");

function walkJsonFiles(rootDir, currentDir = rootDir, collector = []) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkJsonFiles(rootDir, fullPath, collector);
      continue;
    }

    if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) {
      collector.push(fullPath);
    }
  }

  return collector;
}

function loadSchemaHints(schemaRoot) {
  const hints = {};
  const jsonFiles = walkJsonFiles(schemaRoot);

  for (const filePath of jsonFiles) {
    const relativePath = path.relative(schemaRoot, filePath).replace(/\\/g, "/");
    hints[`schema/${relativePath}`] = JSON.parse(fs.readFileSync(filePath, "utf8"));
  }

  return hints;
}

module.exports = {
  loadSchemaHints
};
