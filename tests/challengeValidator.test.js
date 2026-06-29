const fs = require('fs');
const path = require('path');
const {
  CHALLENGE_SCHEMA,
  getChallengeFiles,
  parseChallengeFile,
  validateChallengeFile,
  validateAllChallenges,
  validateChallengeSubmission,
} = require('../src/validators/challengeValidator');

const FIXTURES_DIR = path.join(__dirname, 'fixtures', 'challenges');
const PRACTICE_FIXTURES = path.join(FIXTURES_DIR, 'practice');
const SUBMISSION_FIXTURES = path.join(FIXTURES_DIR, 'submissions');

beforeAll(() => {
  fs.mkdirSync(PRACTICE_FIXTURES, { recursive: true });
  fs.mkdirSync(SUBMISSION_FIXTURES, { recursive: true });

  fs.writeFileSync(
    path.join(PRACTICE_FIXTURES, 'challenge1.md'),
    `### Frontend Challenge 1: File-based Routing

- **Decription**
Build a simple website with multiple HTML files that link to each other and deploy it on Arweave.
- **Why?**
This is the easiest way to build a website and fits Arweave's permanent storage model.
- **Tools**
Dragondeploy, etc.`
  );

  fs.writeFileSync(
    path.join(PRACTICE_FIXTURES, 'challenge2.md'),
    `### Frontend Challenge 2: Static Site Generation

- **Decription**
Build a simple website rendered at compile time and deploy it to Arweave.
- **Why?**
Because it fits Arweave's permanent storage model.
- **Tools**
Arx, Hexo, Eleventy, etc.`
  );

  fs.writeFileSync(
    path.join(PRACTICE_FIXTURES, 'challenge-incomplete.md'),
    `### Incomplete Challenge

- **Decription**
Some description.
`
  );

  fs.writeFileSync(
    path.join(PRACTICE_FIXTURES, 'challenge-empty.md'),
    ''
  );

  // Submission fixtures
  fs.mkdirSync(path.join(SUBMISSION_FIXTURES, 'good-submission'), { recursive: true });
  fs.writeFileSync(path.join(SUBMISSION_FIXTURES, 'good-submission', 'index.html'), '<html><body>Hello</body></html>');
  fs.writeFileSync(path.join(SUBMISSION_FIXTURES, 'good-submission', 'readme.md'), '# My Challenge');
  fs.writeFileSync(path.join(SUBMISSION_FIXTURES, 'good-submission', 'challenge1.md'), '# Challenge description');

  fs.mkdirSync(path.join(SUBMISSION_FIXTURES, 'code-only'), { recursive: true });
  fs.writeFileSync(path.join(SUBMISSION_FIXTURES, 'code-only', 'index.html'), '<html></html>');
  fs.writeFileSync(path.join(SUBMISSION_FIXTURES, 'code-only', 'style.css'), 'body {}');

  fs.mkdirSync(path.join(SUBMISSION_FIXTURES, 'empty-submission'), { recursive: true });

  fs.mkdirSync(path.join(SUBMISSION_FIXTURES, 'with-subdir', 'src'), { recursive: true });
  fs.writeFileSync(path.join(SUBMISSION_FIXTURES, 'with-subdir', 'src', 'main.js'), 'console.log("hello")');
});

afterAll(() => {
  fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });
});

describe('CHALLENGE_SCHEMA', () => {
  test('contains 4 challenges', () => {
    expect(Object.keys(CHALLENGE_SCHEMA)).toHaveLength(4);
  });

  test('each challenge has title, type, and tag', () => {
    for (const [key, challenge] of Object.entries(CHALLENGE_SCHEMA)) {
      expect(challenge.title).toBeTruthy();
      expect(challenge.type).toBe('Frontend');
      expect(challenge.tag).toBe('Arweave');
    }
  });

  test('challenges are numbered correctly', () => {
    expect(CHALLENGE_SCHEMA.challenge1).toBeDefined();
    expect(CHALLENGE_SCHEMA.challenge2).toBeDefined();
    expect(CHALLENGE_SCHEMA.challenge3).toBeDefined();
    expect(CHALLENGE_SCHEMA.challenge4).toBeDefined();
  });
});

describe('getChallengeFiles', () => {
  test('returns challenge files from practice directory', () => {
    const files = getChallengeFiles(PRACTICE_FIXTURES);
    expect(files.length).toBeGreaterThanOrEqual(2);
    expect(files).toContain('challenge1.md');
    expect(files).toContain('challenge2.md');
  });

  test('only returns files matching challenge pattern', () => {
    const files = getChallengeFiles(PRACTICE_FIXTURES);
    files.forEach((file) => {
      expect(file).toMatch(/^challenge\d+\.md$/);
    });
  });

  test('returns empty array for non-existent directory', () => {
    const files = getChallengeFiles('/tmp/nonexistent-dir-xyz');
    expect(files).toEqual([]);
  });
});

describe('parseChallengeFile', () => {
  test('parses a valid challenge file', () => {
    const result = parseChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge1.md'));
    expect(result.title).toBe('Frontend Challenge 1: File-based Routing');
    expect(result.description).toBeTruthy();
    expect(result.why).toBeTruthy();
    expect(result.tools).toBeTruthy();
  });

  test('returns null for non-existent file', () => {
    const result = parseChallengeFile('/tmp/nonexistent-xyz.md');
    expect(result).toBeNull();
  });

  test('handles incomplete file gracefully', () => {
    const result = parseChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge-incomplete.md'));
    expect(result.title).toBe('Incomplete Challenge');
    expect(result.description).toBeTruthy();
    expect(result.why).toBeNull();
    expect(result.tools).toBeNull();
  });

  test('handles empty file gracefully', () => {
    const result = parseChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge-empty.md'));
    expect(result.title).toBeNull();
    expect(result.description).toBeNull();
  });
});

describe('validateChallengeFile', () => {
  test('validates a complete challenge file', () => {
    const result = validateChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge1.md'));
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.parsed).toBeDefined();
  });

  test('detects "Decription" typo and warns', () => {
    const result = validateChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge1.md'));
    expect(result.warnings.some((w) => w.includes('Decription'))).toBe(true);
  });

  test('reports errors for incomplete challenge file', () => {
    const result = validateChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge-incomplete.md'));
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  test('reports errors for empty challenge file', () => {
    const result = validateChallengeFile(path.join(PRACTICE_FIXTURES, 'challenge-empty.md'));
    expect(result.valid).toBe(false);
  });

  test('reports error for non-existent file', () => {
    const result = validateChallengeFile('/tmp/nonexistent-xyz.md');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/not found/i);
  });
});

describe('validateAllChallenges', () => {
  test('validates all challenge files in directory', () => {
    const results = validateAllChallenges(PRACTICE_FIXTURES);
    expect(Object.keys(results).length).toBeGreaterThan(0);
    expect(results.challenge1).toBeDefined();
    expect(results.challenge2).toBeDefined();
  });

  test('each result has standard shape', () => {
    const results = validateAllChallenges(PRACTICE_FIXTURES);
    for (const [key, result] of Object.entries(results)) {
      expect(result).toHaveProperty('valid');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
    }
  });
});

describe('validateChallengeSubmission', () => {
  test('validates a good submission with code and readme', () => {
    const result = validateChallengeSubmission(path.join(SUBMISSION_FIXTURES, 'good-submission'));
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('validates submission with code only, warns about missing readme', () => {
    const result = validateChallengeSubmission(path.join(SUBMISSION_FIXTURES, 'code-only'));
    expect(result.valid).toBe(true);
    expect(result.warnings.some((w) => w.includes('readme'))).toBe(true);
  });

  test('reports error for empty submission', () => {
    const result = validateChallengeSubmission(path.join(SUBMISSION_FIXTURES, 'empty-submission'));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('source code'))).toBe(true);
  });

  test('validates submission with subdirectories', () => {
    const result = validateChallengeSubmission(path.join(SUBMISSION_FIXTURES, 'with-subdir'));
    expect(result.valid).toBe(true);
  });

  test('reports error for non-existent directory', () => {
    const result = validateChallengeSubmission('/tmp/nonexistent-dir-xyz');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/not found/i);
  });
});
