const fs = require('fs');
const path = require('path');

const COURSE_STRUCTURE = {
  level1: {
    title: 'Level 1 Introduction to Arweave and AO',
    modules: {
      module1: {
        title: 'Understanding Arweave',
        tasks: ['task1', 'task2', 'task3'],
        courses: [
          'Intro to Arweave',
          'Storing Data on Arweave',
        ],
      },
      module2: {
        title: 'Basic development on Arweave',
        tasks: ['task4', 'task5', 'task6', 'task7', 'task8', 'task9', 'task10'],
        courses: [
          'Access Data on Arweave',
          'Building a static website on Arweave',
          'Build a Dapp on Arweave',
        ],
      },
      module3: {
        title: 'Introduction to AO',
        tasks: [],
        courses: [],
        status: 'TBD',
      },
      module4: {
        title: 'Connecting Arweave and AO',
        tasks: [],
        courses: [],
        status: 'TBD',
      },
    },
  },
};

function getAllTasks() {
  const tasks = [];
  for (const level of Object.values(COURSE_STRUCTURE)) {
    for (const mod of Object.values(level.modules)) {
      tasks.push(...mod.tasks);
    }
  }
  return tasks;
}

function getTaskModule(taskName) {
  for (const [levelKey, level] of Object.entries(COURSE_STRUCTURE)) {
    for (const [modKey, mod] of Object.entries(level.modules)) {
      if (mod.tasks.includes(taskName)) {
        return { level: levelKey, module: modKey, moduleTitle: mod.title };
      }
    }
  }
  return null;
}

function getModuleTasks(levelKey, moduleKey) {
  const level = COURSE_STRUCTURE[levelKey];
  if (!level) return [];
  const mod = level.modules[moduleKey];
  if (!mod) return [];
  return mod.tasks;
}

function getActiveModules() {
  const active = [];
  for (const [levelKey, level] of Object.entries(COURSE_STRUCTURE)) {
    for (const [modKey, mod] of Object.entries(level.modules)) {
      if (mod.status !== 'TBD') {
        active.push({ level: levelKey, module: modKey, ...mod });
      }
    }
  }
  return active;
}

function calculateSubmissionProgress(completedTasks) {
  const allTasks = getAllTasks();
  if (allTasks.length === 0) return { percentage: 0, completed: 0, total: 0 };

  const normalizedCompleted = completedTasks.map((t) => t.toLowerCase().replace(/\s+/g, ''));
  const completed = allTasks.filter((t) => normalizedCompleted.includes(t));

  return {
    percentage: Math.round((completed.length / allTasks.length) * 100),
    completed: completed.length,
    total: allTasks.length,
    completedTasks: completed,
    remainingTasks: allTasks.filter((t) => !normalizedCompleted.includes(t)),
  };
}

function getModuleProgress(completedTasks, levelKey, moduleKey) {
  const moduleTasks = getModuleTasks(levelKey, moduleKey);
  if (moduleTasks.length === 0) return { percentage: 0, completed: 0, total: 0 };

  const normalizedCompleted = completedTasks.map((t) => t.toLowerCase().replace(/\s+/g, ''));
  const completed = moduleTasks.filter((t) => normalizedCompleted.includes(t));

  return {
    percentage: Math.round((completed.length / moduleTasks.length) * 100),
    completed: completed.length,
    total: moduleTasks.length,
    completedTasks: completed,
    remainingTasks: moduleTasks.filter((t) => !normalizedCompleted.includes(t)),
  };
}

function validateReadmeCourseLinks(readmeContent) {
  const errors = [];
  const taskLinkPattern = /\[task(\d+)\]\(([^)]+)\)/g;
  let match;

  const foundTaskLinks = {};
  while ((match = taskLinkPattern.exec(readmeContent)) !== null) {
    const taskNum = parseInt(match[1], 10);
    const url = match[2];
    const taskName = `task${taskNum}`;
    foundTaskLinks[taskName] = url;

    if (!url.startsWith('https://openbuild.xyz/quiz/')) {
      errors.push(`Task link for ${taskName} does not point to openbuild.xyz: ${url}`);
    }
  }

  const allTasks = getAllTasks();
  for (const task of allTasks) {
    if (!foundTaskLinks[task]) {
      errors.push(`Missing task link in README for ${task}`);
    }
  }

  return { errors, foundTaskLinks };
}

module.exports = {
  COURSE_STRUCTURE,
  getAllTasks,
  getTaskModule,
  getModuleTasks,
  getActiveModules,
  calculateSubmissionProgress,
  getModuleProgress,
  validateReadmeCourseLinks,
};
