const fs = require('fs');
const path = require('path');
const {
  extractLinks,
  extractImages,
  extractHeaders,
  extractTables,
  validateLocalLinks,
  validateLocalImages,
  validateHeaderHierarchy,
  validateMarkdownFile,
} = require('../src/validators/markdownValidator');

const FIXTURES_DIR = path.join(__dirname, 'fixtures', 'markdown');

beforeAll(() => {
  fs.mkdirSync(path.join(FIXTURES_DIR, 'images'), { recursive: true });

  fs.writeFileSync(path.join(FIXTURES_DIR, 'images', 'logo.png'), '');

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'valid.md'),
    `# Title

## Section 1

Some text with a [link](https://example.com) and a [local link](./other.md).

![Logo](./images/logo.png)

### Subsection

| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |
`
  );

  fs.writeFileSync(path.join(FIXTURES_DIR, 'other.md'), '# Other file');

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'broken-links.md'),
    `# Page

[Broken link](./nonexistent.md)
[External link](https://example.com)
![Missing image](./images/missing.png)
![Valid image](./images/logo.png)
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'bad-headers.md'),
    `# Title

#### Skipped to h4

## Back to h2

##### Deep skip
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'multi-table.md'),
    `# Tables

| A | B |
|---|---|
| 1 | 2 |

Some text

| C | D | E |
|---|---|---|
| 3 | 4 | 5 |
| 6 | 7 | 8 |
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'no-links.md'),
    `# Simple

Just plain text with no links or images.
`
  );
});

afterAll(() => {
  fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });
});

describe('extractLinks', () => {
  test('extracts markdown links', () => {
    const content = '[Example](https://example.com) and [Other](./other.md)';
    const links = extractLinks(content);
    expect(links).toHaveLength(2);
    expect(links[0].text).toBe('Example');
    expect(links[0].url).toBe('https://example.com');
    expect(links[1].text).toBe('Other');
    expect(links[1].url).toBe('./other.md');
  });

  test('returns empty array for content without links', () => {
    const links = extractLinks('No links here');
    expect(links).toHaveLength(0);
  });

  test('handles links with empty text', () => {
    const links = extractLinks('[](https://example.com)');
    expect(links).toHaveLength(1);
    expect(links[0].text).toBe('');
  });

  test('handles multiple links on the same line', () => {
    const content = '[A](a.md) [B](b.md) [C](c.md)';
    const links = extractLinks(content);
    expect(links).toHaveLength(3);
  });

  test('does not extract image references as links', () => {
    const content = '![Image](image.png)';
    const links = extractLinks(content);
    expect(links).toHaveLength(0);
  });
});

describe('extractImages', () => {
  test('extracts markdown images', () => {
    const content = '![Logo](./logo.png) and ![Banner](./banner.jpg)';
    const images = extractImages(content);
    expect(images).toHaveLength(2);
    expect(images[0].alt).toBe('Logo');
    expect(images[0].src).toBe('./logo.png');
  });

  test('returns empty array for content without images', () => {
    const images = extractImages('No images here');
    expect(images).toHaveLength(0);
  });

  test('handles images with empty alt text', () => {
    const images = extractImages('![](./image.png)');
    expect(images).toHaveLength(1);
    expect(images[0].alt).toBe('');
  });
});

describe('extractHeaders', () => {
  test('extracts headers with levels', () => {
    const content = '# H1\n## H2\n### H3';
    const headers = extractHeaders(content);
    expect(headers).toHaveLength(3);
    expect(headers[0]).toEqual({ level: 1, text: 'H1' });
    expect(headers[1]).toEqual({ level: 2, text: 'H2' });
    expect(headers[2]).toEqual({ level: 3, text: 'H3' });
  });

  test('handles headers with extra whitespace', () => {
    const content = '##   Spaced Header  ';
    const headers = extractHeaders(content);
    expect(headers).toHaveLength(1);
    expect(headers[0].text).toBe('Spaced Header');
  });

  test('returns empty array for content without headers', () => {
    const headers = extractHeaders('Just text\nMore text');
    expect(headers).toHaveLength(0);
  });
});

describe('extractTables', () => {
  test('extracts tables from markdown', () => {
    const content = fs.readFileSync(path.join(FIXTURES_DIR, 'multi-table.md'), 'utf-8');
    const tables = extractTables(content);
    expect(tables).toHaveLength(2);
  });

  test('returns empty array when no tables', () => {
    const tables = extractTables('No tables here\nJust text');
    expect(tables).toHaveLength(0);
  });

  test('captures table rows', () => {
    const content = '| A | B |\n|---|---|\n| 1 | 2 |';
    const tables = extractTables(content);
    expect(tables).toHaveLength(1);
    expect(tables[0].rows).toHaveLength(3);
  });
});

describe('validateLocalLinks', () => {
  test('returns no errors for valid local links', () => {
    const content = '[Other](./other.md)';
    const errors = validateLocalLinks(content, FIXTURES_DIR);
    expect(errors).toHaveLength(0);
  });

  test('returns error for broken local link', () => {
    const content = '[Broken](./nonexistent.md)';
    const errors = validateLocalLinks(content, FIXTURES_DIR);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe('broken_link');
    expect(errors[0].text).toBe('Broken');
  });

  test('skips external links', () => {
    const content = '[External](https://example.com)';
    const errors = validateLocalLinks(content, FIXTURES_DIR);
    expect(errors).toHaveLength(0);
  });

  test('skips anchor links', () => {
    const content = '[Anchor](#section)';
    const errors = validateLocalLinks(content, FIXTURES_DIR);
    expect(errors).toHaveLength(0);
  });

  test('handles URL-encoded paths', () => {
    const content = '[Image](./images/logo.png)';
    const errors = validateLocalLinks(content, FIXTURES_DIR);
    expect(errors).toHaveLength(0);
  });
});

describe('validateLocalImages', () => {
  test('returns no errors for valid local images', () => {
    const content = '![Logo](./images/logo.png)';
    const errors = validateLocalImages(content, FIXTURES_DIR);
    expect(errors).toHaveLength(0);
  });

  test('returns error for missing local image', () => {
    const content = '![Missing](./images/missing.png)';
    const errors = validateLocalImages(content, FIXTURES_DIR);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe('broken_image');
  });

  test('skips external images', () => {
    const content = '![External](https://example.com/image.png)';
    const errors = validateLocalImages(content, FIXTURES_DIR);
    expect(errors).toHaveLength(0);
  });
});

describe('validateHeaderHierarchy', () => {
  test('returns no warnings for proper hierarchy', () => {
    const content = '# H1\n## H2\n### H3';
    const warnings = validateHeaderHierarchy(content);
    expect(warnings).toHaveLength(0);
  });

  test('warns about skipped header levels', () => {
    const content = '# H1\n#### H4 skipped';
    const warnings = validateHeaderHierarchy(content);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].type).toBe('skipped_header_level');
    expect(warnings[0].actualLevel).toBe(4);
  });

  test('handles going back to higher level', () => {
    const content = '# H1\n## H2\n### H3\n## H2 again';
    const warnings = validateHeaderHierarchy(content);
    expect(warnings).toHaveLength(0);
  });
});

describe('validateMarkdownFile', () => {
  test('validates a valid markdown file', () => {
    const result = validateMarkdownFile(path.join(FIXTURES_DIR, 'valid.md'));
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.stats.links).toBeGreaterThan(0);
    expect(result.stats.headers).toBeGreaterThan(0);
  });

  test('reports broken links and images', () => {
    const result = validateMarkdownFile(path.join(FIXTURES_DIR, 'broken-links.md'));
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  test('reports header hierarchy warnings', () => {
    const result = validateMarkdownFile(path.join(FIXTURES_DIR, 'bad-headers.md'));
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  test('returns error for non-existent file', () => {
    const result = validateMarkdownFile('/tmp/nonexistent-file-xyz.md');
    expect(result.valid).toBe(false);
    expect(result.errors[0].type).toBe('file_not_found');
  });

  test('includes stats in result', () => {
    const result = validateMarkdownFile(path.join(FIXTURES_DIR, 'no-links.md'));
    expect(result.stats).toBeDefined();
    expect(result.stats.links).toBe(0);
    expect(result.stats.images).toBe(0);
    expect(result.stats.headers).toBe(1);
    expect(result.stats.tables).toBe(0);
  });

  test('counts tables correctly', () => {
    const result = validateMarkdownFile(path.join(FIXTURES_DIR, 'multi-table.md'));
    expect(result.stats.tables).toBe(2);
  });
});
