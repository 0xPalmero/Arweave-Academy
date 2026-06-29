const fs = require('fs');
const path = require('path');
const {
  REQUIRED_SECTIONS,
  REQUIRED_FIELDS,
  loadTemplate,
  parseMarkdownSections,
  extractFields,
  isFieldFilled,
  validateProfileAgainstTemplate,
  validateTemplateStructure,
} = require('../src/validators/templateChecker');

const FIXTURES_DIR = path.join(__dirname, 'fixtures', 'templates');

beforeAll(() => {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'valid-template.md'),
    `## Arweave Academy Personal File

### Personal information

- github account:
- Email:
- Arweave Address:
- ETH Address:
- Please finish this [form](https://docs.google.com/forms/d/example) to join in the talent pool.

### Introduce Yourself
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'filled-profile.md'),
    `## Arweave Academy Personal File

### Personal information

- github account: testuser
- Email: test@example.com
- Arweave Address: abc123xyz
- ETH Address: 0x1234567890abcdef

### Introduce Yourself
I am a blockchain developer interested in Arweave.
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'partial-profile.md'),
    `## Arweave Academy Personal File

### Personal information

- github account: partialuser
- Email:
- Arweave Address:
- ETH Address:

### Introduce Yourself
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'missing-sections.md'),
    `## Some Other Title

### Random Section
Some content here.
`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'broken-template.md'),
    `## Wrong Title

### Wrong Section
- wrong field: value
`
  );
});

afterAll(() => {
  fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });
});

describe('Constants', () => {
  test('REQUIRED_SECTIONS includes Personal information and Introduce Yourself', () => {
    expect(REQUIRED_SECTIONS).toContain('Personal information');
    expect(REQUIRED_SECTIONS).toContain('Introduce Yourself');
  });

  test('REQUIRED_FIELDS includes all expected fields', () => {
    expect(REQUIRED_FIELDS).toContain('github account');
    expect(REQUIRED_FIELDS).toContain('Email');
    expect(REQUIRED_FIELDS).toContain('Arweave Address');
    expect(REQUIRED_FIELDS).toContain('ETH Address');
  });
});

describe('loadTemplate', () => {
  test('loads an existing template file', () => {
    const content = loadTemplate(path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(content).toBeTruthy();
    expect(content).toContain('Arweave Academy Personal File');
  });

  test('returns null for non-existent file', () => {
    const content = loadTemplate('/tmp/nonexistent-file-xyz.md');
    expect(content).toBeNull();
  });
});

describe('parseMarkdownSections', () => {
  test('parses sections from markdown content', () => {
    const content = `## Title\n\n### Section A\nContent A\n\n### Section B\nContent B`;
    const sections = parseMarkdownSections(content);
    expect(Object.keys(sections)).toContain('Title');
    expect(Object.keys(sections)).toContain('Section A');
    expect(Object.keys(sections)).toContain('Section B');
  });

  test('handles empty content', () => {
    const sections = parseMarkdownSections('');
    expect(Object.keys(sections)).toHaveLength(0);
  });

  test('captures content lines under each section', () => {
    const content = `### My Section\nLine 1\nLine 2\n\n### Next Section\nLine 3`;
    const sections = parseMarkdownSections(content);
    expect(sections['My Section']).toContain('Line 1');
    expect(sections['My Section']).toContain('Line 2');
  });

  test('handles different header levels', () => {
    const content = `# H1\n## H2\n### H3\n#### H4`;
    const sections = parseMarkdownSections(content);
    expect(Object.keys(sections)).toContain('H1');
    expect(Object.keys(sections)).toContain('H2');
    expect(Object.keys(sections)).toContain('H3');
    expect(Object.keys(sections)).toContain('H4');
  });
});

describe('extractFields', () => {
  test('extracts fields from markdown list', () => {
    const content = `- github account: testuser\n- Email: test@example.com`;
    const fields = extractFields(content);
    expect(fields['github account']).toBe('testuser');
    expect(fields['Email']).toBe('test@example.com');
  });

  test('handles empty values', () => {
    const content = `- github account:\n- Email:`;
    const fields = extractFields(content);
    expect(fields['github account']).toBe('');
    expect(fields['Email']).toBe('');
  });

  test('handles values with colons', () => {
    const content = `- Note: some: complex: value`;
    const fields = extractFields(content);
    expect(fields['Note']).toBe('some: complex: value');
  });

  test('returns empty object for content without fields', () => {
    const fields = extractFields('No fields here\nJust text');
    expect(Object.keys(fields)).toHaveLength(0);
  });
});

describe('isFieldFilled', () => {
  test('returns true for non-empty values', () => {
    expect(isFieldFilled('testuser')).toBe(true);
    expect(isFieldFilled('test@example.com')).toBe(true);
    expect(isFieldFilled('0x123')).toBe(true);
  });

  test('returns false for empty string', () => {
    expect(isFieldFilled('')).toBe(false);
  });

  test('returns false for whitespace-only', () => {
    expect(isFieldFilled('   ')).toBe(false);
  });

  test('returns false for null/undefined', () => {
    expect(isFieldFilled(null)).toBe(false);
    expect(isFieldFilled(undefined)).toBe(false);
  });

  test('returns false for form link placeholder', () => {
    expect(isFieldFilled('[form](https://docs.google.com/forms/d/example)')).toBe(false);
  });
});

describe('validateProfileAgainstTemplate', () => {
  test('validates a fully filled profile', () => {
    const content = fs.readFileSync(path.join(FIXTURES_DIR, 'filled-profile.md'), 'utf-8');
    const result = validateProfileAgainstTemplate(content, path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.fields['github account']).toBe('testuser');
  });

  test('reports warnings for unfilled fields', () => {
    const content = fs.readFileSync(path.join(FIXTURES_DIR, 'partial-profile.md'), 'utf-8');
    const result = validateProfileAgainstTemplate(content, path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(result.valid).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some((w) => w.includes('empty'))).toBe(true);
  });

  test('reports errors for missing sections', () => {
    const content = fs.readFileSync(path.join(FIXTURES_DIR, 'missing-sections.md'), 'utf-8');
    const result = validateProfileAgainstTemplate(content, path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Missing required section'))).toBe(true);
  });

  test('reports error when template not found', () => {
    const result = validateProfileAgainstTemplate('content', '/tmp/nonexistent-xyz.md');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/template file not found/i);
  });

  test('includes parsed sections in result', () => {
    const content = fs.readFileSync(path.join(FIXTURES_DIR, 'filled-profile.md'), 'utf-8');
    const result = validateProfileAgainstTemplate(content, path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(result.sections.length).toBeGreaterThan(0);
  });
});

describe('validateTemplateStructure', () => {
  test('validates a correct template', () => {
    const result = validateTemplateStructure(path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('reports error for broken template', () => {
    const result = validateTemplateStructure(path.join(FIXTURES_DIR, 'broken-template.md'));
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  test('reports error for non-existent template', () => {
    const result = validateTemplateStructure('/tmp/nonexistent-xyz.md');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/not found/i);
  });

  test('result includes sections and fields', () => {
    const result = validateTemplateStructure(path.join(FIXTURES_DIR, 'valid-template.md'));
    expect(result.sections).toBeDefined();
    expect(result.fields).toBeDefined();
  });
});
