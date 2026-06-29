const fs = require('fs');
const path = require('path');

const SUBMISSIONS_DIR = path.join(__dirname, '..', '..', 'submissions');
const VALID_TASKS = ['task1', 'task2', 'task3', 'task4', 'task5', 'task6', 'task7', 'task8', 'task9', 'task10'];
const VALID_CHALLENGES = ['challenge1', 'challenge2', 'challenge3', 'challenge4'];
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'];

function getSubmissionDirs(submissionsDir) {
  if (!fs.existsSync(submissionsDir)) {
    return [];
  }
  return fs.readdirSync(submissionsDir).filter((entry) => {
    const fullPath = path.join(submissionsDir, entry);
    return fs.statSync(fullPath).isDirectory() && !entry.startsWith('.');
  });
}

function hasProfileMarkdown(submissionDir) {
  const dirName = path.basename(submissionDir);
  const files = fs.readdirSync(submissionDir);
  return files.some((file) => {
    return file.endsWith('.md') && !file.startsWith('.');
  });
}

function getProfileMarkdownPath(submissionDir) {
  const dirName = path.basename(submissionDir);
  const expectedName = `${dirName}.md`;
  const expectedPath = path.join(submissionDir, expectedName);
  if (fs.existsSync(expectedPath)) {
    return expectedPath;
  }
  const files = fs.readdirSync(submissionDir);
  const mdFile = files.find((file) => file.endsWith('.md') && !file.startsWith('.'));
  return mdFile ? path.join(submissionDir, mdFile) : null;
}

function normalizeTaskName(name) {
  return name.toLowerCase().replace(/\s+/g, '');
}

function getTaskDirs(submissionDir) {
  const entries = fs.readdirSync(submissionDir);
  return entries.filter((entry) => {
    const fullPath = path.join(submissionDir, entry);
    const normalized = normalizeTaskName(entry);
    return fs.statSync(fullPath).isDirectory() && VALID_TASKS.includes(normalized);
  });
}

function getChallengeDirs(submissionDir) {
  const entries = fs.readdirSync(submissionDir);
  return entries.filter((entry) => {
    const fullPath = path.join(submissionDir, entry);
    const normalized = normalizeTaskName(entry);
    return fs.statSync(fullPath).isDirectory() && VALID_CHALLENGES.includes(normalized);
  });
}

function taskHasScreenshot(taskDir) {
  if (!fs.existsSync(taskDir)) {
    return false;
  }
  const files = fs.readdirSync(taskDir);
  return files.some((file) => {
    const ext = path.extname(file).toLowerCase();
    return IMAGE_EXTENSIONS.includes(ext);
  });
}

function validateSubmission(username, submissionsDir) {
  const dir = submissionsDir || SUBMISSIONS_DIR;
  const submissionDir = path.join(dir, username);
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(submissionDir)) {
    return { valid: false, errors: [`Submission directory not found: ${username}`], warnings: [] };
  }

  if (!hasProfileMarkdown(submissionDir)) {
    errors.push(`Missing profile markdown file in ${username}/`);
  } else {
    const profilePath = getProfileMarkdownPath(submissionDir);
    const dirName = path.basename(submissionDir);
    const expectedName = `${dirName}.md`;
    if (profilePath && path.basename(profilePath) !== expectedName) {
      warnings.push(`Profile markdown should be named "${expectedName}", found "${path.basename(profilePath)}"`);
    }
  }

  const tasks = getTaskDirs(submissionDir);
  for (const task of tasks) {
    const normalized = normalizeTaskName(task);
    if (task !== normalized) {
      warnings.push(`Task folder "${task}" should use lowercase without spaces: "${normalized}"`);
    }
    const taskDir = path.join(submissionDir, task);
    if (!taskHasScreenshot(taskDir)) {
      warnings.push(`Task folder "${task}" has no screenshot image`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    tasks: tasks.map(normalizeTaskName),
    challenges: getChallengeDirs(submissionDir).map(normalizeTaskName),
  };
}

function validateAllSubmissions(submissionsDir) {
  const dir = submissionsDir || SUBMISSIONS_DIR;
  const users = getSubmissionDirs(dir);
  const results = {};
  for (const user of users) {
    results[user] = validateSubmission(user, dir);
  }
  return results;
}

module.exports = {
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
};
