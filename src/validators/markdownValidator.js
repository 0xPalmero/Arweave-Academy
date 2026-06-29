const fs = require('fs');
const path = require('path');

function extractLinks(content) {
  const linkPattern = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
  const links = [];
  let match;

  while ((match = linkPattern.exec(content)) !== null) {
    links.push({
      text: match[1],
      url: match[2],
      fullMatch: match[0],
    });
  }

  return links;
}

function extractImages(content) {
  const imagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g;
  const images = [];
  let match;

  while ((match = imagePattern.exec(content)) !== null) {
    images.push({
      alt: match[1],
      src: match[2],
      fullMatch: match[0],
    });
  }

  return images;
}

function extractHeaders(content) {
  const headerPattern = /^(#{1,6})\s+(.+)$/gm;
  const headers = [];
  let match;

  while ((match = headerPattern.exec(content)) !== null) {
    headers.push({
      level: match[1].length,
      text: match[2].trim(),
    });
  }

  return headers;
}

function extractTables(content) {
  const lines = content.split('\n');
  const tables = [];
  let currentTable = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      if (!currentTable) {
        currentTable = { startLine: i + 1, rows: [] };
      }
      currentTable.rows.push(line);
    } else {
      if (currentTable && currentTable.rows.length >= 2) {
        currentTable.endLine = i;
        tables.push(currentTable);
      }
      currentTable = null;
    }
  }

  if (currentTable && currentTable.rows.length >= 2) {
    currentTable.endLine = lines.length;
    tables.push(currentTable);
  }

  return tables;
}

function validateLocalLinks(content, basePath) {
  const links = extractLinks(content);
  const errors = [];

  for (const link of links) {
    if (link.url.startsWith('http://') || link.url.startsWith('https://') || link.url.startsWith('#')) {
      continue;
    }
    const decodedUrl = decodeURIComponent(link.url);
    const resolvedPath = path.resolve(basePath, decodedUrl);
    if (!fs.existsSync(resolvedPath)) {
      errors.push({
        type: 'broken_link',
        text: link.text,
        url: link.url,
        resolvedPath,
      });
    }
  }

  return errors;
}

function validateLocalImages(content, basePath) {
  const images = extractImages(content);
  const errors = [];

  for (const image of images) {
    if (image.src.startsWith('http://') || image.src.startsWith('https://')) {
      continue;
    }
    const decodedSrc = decodeURIComponent(image.src);
    const resolvedPath = path.resolve(basePath, decodedSrc);
    if (!fs.existsSync(resolvedPath)) {
      errors.push({
        type: 'broken_image',
        alt: image.alt,
        src: image.src,
        resolvedPath,
      });
    }
  }

  return errors;
}

function validateHeaderHierarchy(content) {
  const headers = extractHeaders(content);
  const warnings = [];

  for (let i = 1; i < headers.length; i++) {
    const prev = headers[i - 1];
    const curr = headers[i];
    if (curr.level > prev.level + 1) {
      warnings.push({
        type: 'skipped_header_level',
        header: curr.text,
        expectedLevel: prev.level + 1,
        actualLevel: curr.level,
      });
    }
  }

  return warnings;
}

function validateMarkdownFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return { valid: false, errors: [{ type: 'file_not_found', path: filePath }], warnings: [] };
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const basePath = path.dirname(filePath);

  const brokenLinks = validateLocalLinks(content, basePath);
  const brokenImages = validateLocalImages(content, basePath);
  const headerWarnings = validateHeaderHierarchy(content);

  const errors = [...brokenLinks, ...brokenImages];

  return {
    valid: errors.length === 0,
    errors,
    warnings: headerWarnings,
    stats: {
      links: extractLinks(content).length,
      images: extractImages(content).length,
      headers: extractHeaders(content).length,
      tables: extractTables(content).length,
    },
  };
}

module.exports = {
  extractLinks,
  extractImages,
  extractHeaders,
  extractTables,
  validateLocalLinks,
  validateLocalImages,
  validateHeaderHierarchy,
  validateMarkdownFile,
};
