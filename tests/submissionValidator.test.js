const fs = require('fs');
const path = require('path');
const {
  VALID_TASKS,
  VALID_CHALLENGES,
  IMAGE_EXTENSIONS,
  getSubmissionDirs,
  hasProfileMarkdown,
  getProfileMarkdownPath,
  normalizeTaskName,
  getTaskDirs,
  getChallengeDirs,
  taskHasScreenshot,
  validateSubmission,
  validateAllSubmissions,
} = require('../src/validators/submissionValidator');

const FIXTURES_DIR = path.join(__dirname, 'fixtures', 'submissions');

function createFixtureDir(structure) {
  for (const [dirPath, files] of Object.entries(structure)) {
    const fullPath = path.join(FIXTURES_DIR, dirPath);
    fs.mkdirSync(fullPath, { recursive: true });
    if (files) {
      for (const [fileName, content] of Object.entries(files)) {
        fs.writeFileSync(path.join(fullPath, fileName), content || '');
      }
    }
  }
}

beforeAll(() => {
  fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });
  createFixtureDir({
    'validUser': {
      'validUser.md': '## Arweave Academy Personal File\n\n### Personal information\n\n- github account: validUser\n- Email: user@example.com\n- Arweave Address: abc123\n- ETH Address: 0x123',
    },
    'validUser/task1': { 'screenshot.png': '' },
    'validUser/task2': { 'result.jpg': '' },
    'validUser/task3': { 'proof.jpeg': '' },
    'noProfileUser': {},
    'noProfileUser/task1': { 'screenshot.png': '' },
    'wrongNameUser': {
      'other-name.md': '## Arweave Academy Personal File',
    },
    'mixedTaskUser': {
      'mixedTaskUser.md': '## Profile',
    },
    'mixedTaskUser/task1': { 'screenshot.png': '' },
    'mixedTaskUser/Task 2': { 'screenshot.png': '' },
    'mixedTaskUser/TASK3': {},
    'challengeUser': {
      'challengeUser.md': '## Profile',
    },
    'challengeUser/challenge1': { 'index.html': '<html></html>' },
    'challengeUser/challenge2': { 'readme.md': '# My challenge' },
    'emptyUser': {
      'emptyUser.md': '## Profile',
    },
  });
});

afterAll(() => {
  fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });
});

describe('Constants', () => {
  test('VALID_TASKS contains task1 through task10', () => {
    expect(VALID_TASKS).toHaveLength(10);
    for (let i = 1; i <= 10; i++) {
      expect(VALID_TASKS).toContain(`task${i}`);
    }
  });

  test('VALID_CHALLENGES contains challenge1 through challenge4', () => {
    expect(VALID_CHALLENGES).toHaveLength(4);
    for (let i = 1; i <= 4; i++) {
      expect(VALID_CHALLENGES).toContain(`challenge${i}`);
    }
  });

  test('IMAGE_EXTENSIONS includes common image formats', () => {
    expect(IMAGE_EXTENSIONS).toContain('.png');
    expect(IMAGE_EXTENSIONS).toContain('.jpg');
    expect(IMAGE_EXTENSIONS).toContain('.jpeg');
    expect(IMAGE_EXTENSIONS).toContain('.gif');
  });
});

describe('getSubmissionDirs', () => {
  test('returns array of submission directories', () => {
    const dirs = getSubmissionDirs(FIXTURES_DIR);
    expect(Array.isArray(dirs)).toBe(true);
    expect(dirs.length).toBeGreaterThan(0);
  });

  test('excludes hidden directories', () => {
    const dirs = getSubmissionDirs(FIXTURES_DIR);
    dirs.forEach((dir) => {
      expect(dir.startsWith('.')).toBe(false);
    });
  });

  test('returns empty array for non-existent directory', () => {
    const dirs = getSubmissionDirs('/tmp/nonexistent-dir-xyz');
    expect(dirs).toEqual([]);
  });

  test('contains expected fixture directories', () => {
    const dirs = getSubmissionDirs(FIXTURES_DIR);
    expect(dirs).toContain('validUser');
    expect(dirs).toContain('noProfileUser');
    expect(dirs).toContain('emptyUser');
  });
});

describe('hasProfileMarkdown', () => {
  test('returns true for directory with profile markdown', () => {
    const dir = path.join(FIXTURES_DIR, 'validUser');
    expect(hasProfileMarkdown(dir)).toBe(true);
  });

  test('returns false for directory without profile markdown', () => {
    const dir = path.join(FIXTURES_DIR, 'noProfileUser');
    expect(hasProfileMarkdown(dir)).toBe(false);
  });

  test('returns true for directory with differently named markdown', () => {
    const dir = path.join(FIXTURES_DIR, 'wrongNameUser');
    expect(hasProfileMarkdown(dir)).toBe(true);
  });
});

describe('getProfileMarkdownPath', () => {
  test('returns exact match path when profile name matches dir name', () => {
    const dir = path.join(FIXTURES_DIR, 'validUser');
    const result = getProfileMarkdownPath(dir);
    expect(result).toBe(path.join(dir, 'validUser.md'));
  });

  test('returns fallback md file when name does not match', () => {
    const dir = path.join(FIXTURES_DIR, 'wrongNameUser');
    const result = getProfileMarkdownPath(dir);
    expect(result).toBe(path.join(dir, 'other-name.md'));
  });

  test('returns null when no markdown file exists', () => {
    const dir = path.join(FIXTURES_DIR, 'noProfileUser');
    const result = getProfileMarkdownPath(dir);
    expect(result).toBeNull();
  });
});

describe('normalizeTaskName', () => {
  test('lowercases task name', () => {
    expect(normalizeTaskName('Task1')).toBe('task1');
    expect(normalizeTaskName('TASK1')).toBe('task1');
  });

  test('removes spaces', () => {
    expect(normalizeTaskName('task 1')).toBe('task1');
    expect(normalizeTaskName('Task 10')).toBe('task10');
  });

  test('handles already normalized names', () => {
    expect(normalizeTaskName('task1')).toBe('task1');
    expect(normalizeTaskName('challenge1')).toBe('challenge1');
  });

  test('handles multiple spaces', () => {
    expect(normalizeTaskName('task  1')).toBe('task1');
  });
});

describe('getTaskDirs', () => {
  test('returns task directories for a submission', () => {
    const tasks = getTaskDirs(path.join(FIXTURES_DIR, 'validUser'));
    expect(tasks).toContain('task1');
    expect(tasks).toContain('task2');
    expect(tasks).toContain('task3');
  });

  test('returns mixed-format task dirs', () => {
    const tasks = getTaskDirs(path.join(FIXTURES_DIR, 'mixedTaskUser'));
    expect(tasks.length).toBeGreaterThanOrEqual(2);
  });

  test('returns empty for user with no tasks', () => {
    const tasks = getTaskDirs(path.join(FIXTURES_DIR, 'emptyUser'));
    expect(tasks).toHaveLength(0);
  });
});

describe('getChallengeDirs', () => {
  test('returns challenge directories', () => {
    const challenges = getChallengeDirs(path.join(FIXTURES_DIR, 'challengeUser'));
    const normalized = challenges.map(normalizeTaskName);
    expect(normalized).toContain('challenge1');
    expect(normalized).toContain('challenge2');
  });

  test('returns empty for user with no challenges', () => {
    const challenges = getChallengeDirs(path.join(FIXTURES_DIR, 'validUser'));
    expect(challenges).toHaveLength(0);
  });
});

describe('taskHasScreenshot', () => {
  test('returns true for task directory with a PNG', () => {
    const dir = path.join(FIXTURES_DIR, 'validUser', 'task1');
    expect(taskHasScreenshot(dir)).toBe(true);
  });

  test('returns true for task directory with a JPG', () => {
    const dir = path.join(FIXTURES_DIR, 'validUser', 'task2');
    expect(taskHasScreenshot(dir)).toBe(true);
  });

  test('returns false for task directory without screenshots', () => {
    const dir = path.join(FIXTURES_DIR, 'mixedTaskUser', 'TASK3');
    expect(taskHasScreenshot(dir)).toBe(false);
  });

  test('returns false for non-existent directory', () => {
    expect(taskHasScreenshot('/tmp/nonexistent-dir-xyz')).toBe(false);
  });
});

describe('validateSubmission', () => {
  test('validates a correct submission', () => {
    const result = validateSubmission('validUser', FIXTURES_DIR);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.tasks).toContain('task1');
  });

  test('reports error for missing profile markdown', () => {
    const result = validateSubmission('noProfileUser', FIXTURES_DIR);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]).toMatch(/missing profile/i);
  });

  test('warns about misnamed profile file', () => {
    const result = validateSubmission('wrongNameUser', FIXTURES_DIR);
    expect(result.valid).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toMatch(/should be named/i);
  });

  test('warns about non-standard task folder names', () => {
    const result = validateSubmission('mixedTaskUser', FIXTURES_DIR);
    expect(result.warnings.some((w) => w.includes('lowercase'))).toBe(true);
  });

  test('returns error for non-existent submission', () => {
    const result = validateSubmission('nonExistentUser', FIXTURES_DIR);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/not found/i);
  });

  test('includes challenge list for challenge submissions', () => {
    const result = validateSubmission('challengeUser', FIXTURES_DIR);
    expect(result.challenges).toContain('challenge1');
    expect(result.challenges).toContain('challenge2');
  });
});

describe('validateAllSubmissions', () => {
  test('returns results for all submissions', () => {
    const results = validateAllSubmissions(FIXTURES_DIR);
    expect(Object.keys(results).length).toBeGreaterThan(0);
    expect(results).toHaveProperty('validUser');
    expect(results).toHaveProperty('noProfileUser');
  });

  test('each result has expected shape', () => {
    const results = validateAllSubmissions(FIXTURES_DIR);
    for (const [user, result] of Object.entries(results)) {
      expect(result).toHaveProperty('valid');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
      expect(typeof result.valid).toBe('boolean');
      expect(Array.isArray(result.errors)).toBe(true);
      expect(Array.isArray(result.warnings)).toBe(true);
    }
  });
});
