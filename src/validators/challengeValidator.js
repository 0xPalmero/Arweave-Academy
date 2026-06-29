const fs = require('fs');
const path = require('path');

const PRACTICE_DIR = path.join(__dirname, '..', '..', 'practice');

const CHALLENGE_SCHEMA = {
  challenge1: {
    title: 'Frontend Challenge 1: File-based Routing',
    type: 'Frontend',
    tag: 'Arweave',
  },
  challenge2: {
    title: 'Frontend Challenge 2: Static Site Generation',
    type: 'Frontend',
    tag: 'Arweave',
  },
  challenge3: {
    title: 'Frontend Challenge 3: Client-Side Rendering',
    type: 'Frontend',
    tag: 'Arweave',
  },
  challenge4: {
    title: 'Frontend Challenge 4: Hash-Based SPA Routing',
    type: 'Frontend',
    tag: 'Arweave',
  },
};

function getChallengeFiles(practiceDir) {
  const dir = practiceDir || PRACTICE_DIR;
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs.readdirSync(dir).filter((file) => file.match(/^challenge\d+\.md$/));
}

function parseChallengeFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const result = {
    title: null,
    description: null,
    why: null,
    tools: null,
  };

  const titleMatch = content.match(/^###\s+(.+)$/m);
  if (titleMatch) {
    result.title = titleMatch[1].trim();
  }

  const descMatch = content.match(/\*\*Decription\*\*\s*\n(.+)/);
  if (descMatch) {
    result.description = descMatch[1].trim();
  }

  const whyMatch = content.match(/\*\*Why\?\*\*\s*\n(.+)/);
  if (whyMatch) {
    result.why = whyMatch[1].trim();
  }

  const toolsMatch = content.match(/\*\*Tools\*\*\s*\n(.+)/);
  if (toolsMatch) {
    result.tools = toolsMatch[1].trim();
  }

  return result;
}

function validateChallengeFile(filePath) {
  const parsed = parseChallengeFile(filePath);
  const errors = [];
  const warnings = [];

  if (!parsed) {
    return { valid: false, errors: ['Challenge file not found'], warnings: [] };
  }

  if (!parsed.title) {
    errors.push('Missing challenge title (### heading)');
  }

  if (!parsed.description) {
    errors.push('Missing description section');
  }

  if (!parsed.why) {
    errors.push('Missing "Why?" section');
  }

  if (!parsed.tools) {
    errors.push('Missing "Tools" section');
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  if (content.includes('Decription')) {
    warnings.push('Typo: "Decription" should be "Description"');
  }

  return { valid: errors.length === 0, errors, warnings, parsed };
}

function validateAllChallenges(practiceDir) {
  const dir = practiceDir || PRACTICE_DIR;
  const files = getChallengeFiles(dir);
  const results = {};

  for (const file of files) {
    const name = path.basename(file, '.md');
    results[name] = validateChallengeFile(path.join(dir, file));
  }

  return results;
}

function validateChallengeSubmission(submissionDir) {
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(submissionDir)) {
    return { valid: false, errors: ['Challenge submission directory not found'], warnings: [] };
  }

  const files = fs.readdirSync(submissionDir);
  const hasCode = files.some((f) => {
    const ext = path.extname(f).toLowerCase();
    return ['.js', '.ts', '.html', '.css', '.jsx', '.tsx', '.vue', '.svelte', '.lua'].includes(ext);
  });

  const hasReadme = files.some((f) => f.toLowerCase() === 'readme.md');
  const hasChallengeDoc = files.some((f) => f.match(/^challenge\d+\.md$/));

  if (!hasCode && !files.includes('package.json')) {
    const hasSubdirs = files.some((f) => {
      const fullPath = path.join(submissionDir, f);
      return fs.statSync(fullPath).isDirectory() && f !== 'node_modules';
    });
    if (!hasSubdirs) {
      errors.push('Challenge submission should contain source code files');
    }
  }

  if (!hasReadme && !hasChallengeDoc) {
    warnings.push('Challenge submission should include a readme.md or challenge description');
  }

  return { valid: errors.length === 0, errors, warnings };
}

module.exports = {
  CHALLENGE_SCHEMA,
  getChallengeFiles,
  parseChallengeFile,
  validateChallengeFile,
  validateAllChallenges,
  validateChallengeSubmission,
};
