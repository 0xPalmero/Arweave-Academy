const {
  COURSE_STRUCTURE,
  getAllTasks,
  getTaskModule,
  getModuleTasks,
  getActiveModules,
  calculateSubmissionProgress,
  getModuleProgress,
  validateReadmeCourseLinks,
} = require('../src/validators/courseValidator');

describe('COURSE_STRUCTURE', () => {
  test('has level1', () => {
    expect(COURSE_STRUCTURE.level1).toBeDefined();
    expect(COURSE_STRUCTURE.level1.title).toBe('Level 1 Introduction to Arweave and AO');
  });

  test('level1 has 4 modules', () => {
    expect(Object.keys(COURSE_STRUCTURE.level1.modules)).toHaveLength(4);
  });

  test('module1 has 3 tasks', () => {
    expect(COURSE_STRUCTURE.level1.modules.module1.tasks).toEqual(['task1', 'task2', 'task3']);
  });

  test('module2 has 7 tasks', () => {
    expect(COURSE_STRUCTURE.level1.modules.module2.tasks).toEqual([
      'task4', 'task5', 'task6', 'task7', 'task8', 'task9', 'task10',
    ]);
  });

  test('module3 and module4 are TBD', () => {
    expect(COURSE_STRUCTURE.level1.modules.module3.status).toBe('TBD');
    expect(COURSE_STRUCTURE.level1.modules.module4.status).toBe('TBD');
  });

  test('TBD modules have empty tasks', () => {
    expect(COURSE_STRUCTURE.level1.modules.module3.tasks).toHaveLength(0);
    expect(COURSE_STRUCTURE.level1.modules.module4.tasks).toHaveLength(0);
  });
});

describe('getAllTasks', () => {
  test('returns all 10 tasks', () => {
    const tasks = getAllTasks();
    expect(tasks).toHaveLength(10);
  });

  test('contains task1 through task10', () => {
    const tasks = getAllTasks();
    for (let i = 1; i <= 10; i++) {
      expect(tasks).toContain(`task${i}`);
    }
  });

  test('returns tasks in order', () => {
    const tasks = getAllTasks();
    expect(tasks[0]).toBe('task1');
    expect(tasks[9]).toBe('task10');
  });
});

describe('getTaskModule', () => {
  test('returns correct module for task1', () => {
    const result = getTaskModule('task1');
    expect(result.level).toBe('level1');
    expect(result.module).toBe('module1');
    expect(result.moduleTitle).toBe('Understanding Arweave');
  });

  test('returns correct module for task5', () => {
    const result = getTaskModule('task5');
    expect(result.level).toBe('level1');
    expect(result.module).toBe('module2');
    expect(result.moduleTitle).toBe('Basic development on Arweave');
  });

  test('returns correct module for task10', () => {
    const result = getTaskModule('task10');
    expect(result.module).toBe('module2');
  });

  test('returns null for non-existent task', () => {
    const result = getTaskModule('task99');
    expect(result).toBeNull();
  });

  test('returns null for empty string', () => {
    const result = getTaskModule('');
    expect(result).toBeNull();
  });
});

describe('getModuleTasks', () => {
  test('returns tasks for module1', () => {
    const tasks = getModuleTasks('level1', 'module1');
    expect(tasks).toEqual(['task1', 'task2', 'task3']);
  });

  test('returns tasks for module2', () => {
    const tasks = getModuleTasks('level1', 'module2');
    expect(tasks).toHaveLength(7);
    expect(tasks).toContain('task4');
    expect(tasks).toContain('task10');
  });

  test('returns empty for TBD module', () => {
    const tasks = getModuleTasks('level1', 'module3');
    expect(tasks).toHaveLength(0);
  });

  test('returns empty for non-existent level', () => {
    const tasks = getModuleTasks('level99', 'module1');
    expect(tasks).toHaveLength(0);
  });

  test('returns empty for non-existent module', () => {
    const tasks = getModuleTasks('level1', 'module99');
    expect(tasks).toHaveLength(0);
  });
});

describe('getActiveModules', () => {
  test('returns only non-TBD modules', () => {
    const active = getActiveModules();
    expect(active).toHaveLength(2);
    active.forEach((mod) => {
      expect(mod.status).not.toBe('TBD');
    });
  });

  test('active modules include module1 and module2', () => {
    const active = getActiveModules();
    const moduleNames = active.map((m) => m.module);
    expect(moduleNames).toContain('module1');
    expect(moduleNames).toContain('module2');
  });

  test('active modules have tasks', () => {
    const active = getActiveModules();
    active.forEach((mod) => {
      expect(mod.tasks.length).toBeGreaterThan(0);
    });
  });
});

describe('calculateSubmissionProgress', () => {
  test('returns 0% for no completed tasks', () => {
    const result = calculateSubmissionProgress([]);
    expect(result.percentage).toBe(0);
    expect(result.completed).toBe(0);
    expect(result.total).toBe(10);
  });

  test('returns 100% for all tasks completed', () => {
    const allTasks = ['task1', 'task2', 'task3', 'task4', 'task5', 'task6', 'task7', 'task8', 'task9', 'task10'];
    const result = calculateSubmissionProgress(allTasks);
    expect(result.percentage).toBe(100);
    expect(result.completed).toBe(10);
    expect(result.remainingTasks).toHaveLength(0);
  });

  test('calculates partial progress', () => {
    const result = calculateSubmissionProgress(['task1', 'task2', 'task3']);
    expect(result.percentage).toBe(30);
    expect(result.completed).toBe(3);
    expect(result.remainingTasks).toHaveLength(7);
  });

  test('handles case-insensitive and space-normalized task names', () => {
    const result = calculateSubmissionProgress(['Task1', 'TASK2', 'task 3']);
    expect(result.completed).toBe(3);
  });

  test('ignores invalid task names', () => {
    const result = calculateSubmissionProgress(['task1', 'invalidtask', 'task2']);
    expect(result.completed).toBe(2);
  });

  test('lists remaining tasks', () => {
    const result = calculateSubmissionProgress(['task1']);
    expect(result.remainingTasks).toContain('task2');
    expect(result.remainingTasks).not.toContain('task1');
  });
});

describe('getModuleProgress', () => {
  test('returns 0% for module with no completed tasks', () => {
    const result = getModuleProgress([], 'level1', 'module1');
    expect(result.percentage).toBe(0);
    expect(result.total).toBe(3);
  });

  test('returns 100% for fully completed module', () => {
    const result = getModuleProgress(['task1', 'task2', 'task3'], 'level1', 'module1');
    expect(result.percentage).toBe(100);
    expect(result.completed).toBe(3);
  });

  test('calculates partial module progress', () => {
    const result = getModuleProgress(['task4', 'task5'], 'level1', 'module2');
    expect(result.percentage).toBe(29);
    expect(result.completed).toBe(2);
    expect(result.total).toBe(7);
  });

  test('returns 0% for TBD module', () => {
    const result = getModuleProgress(['task1'], 'level1', 'module3');
    expect(result.percentage).toBe(0);
    expect(result.total).toBe(0);
  });

  test('handles case-insensitive task names', () => {
    const result = getModuleProgress(['Task1', 'TASK2'], 'level1', 'module1');
    expect(result.completed).toBe(2);
  });
});

describe('validateReadmeCourseLinks', () => {
  test('validates README with all task links', () => {
    const readmeContent = Array.from({ length: 10 }, (_, i) =>
      `[task${i + 1}](https://openbuild.xyz/quiz/20250108${i + 1})`
    ).join('\n');
    const result = validateReadmeCourseLinks(readmeContent);
    expect(result.errors).toHaveLength(0);
    expect(Object.keys(result.foundTaskLinks)).toHaveLength(10);
  });

  test('reports missing task links', () => {
    const readmeContent = '[task1](https://openbuild.xyz/quiz/202501081)';
    const result = validateReadmeCourseLinks(readmeContent);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.some((e) => e.includes('Missing task link'))).toBe(true);
  });

  test('reports wrong URL for task links', () => {
    const readmeContent = '[task1](https://wrong-site.com/quiz/1)';
    const result = validateReadmeCourseLinks(readmeContent);
    expect(result.errors.some((e) => e.includes('does not point to openbuild.xyz'))).toBe(true);
  });

  test('returns found task links mapping', () => {
    const readmeContent = '[task1](https://openbuild.xyz/quiz/202501081)\n[task2](https://openbuild.xyz/quiz/202501082)';
    const result = validateReadmeCourseLinks(readmeContent);
    expect(result.foundTaskLinks.task1).toBe('https://openbuild.xyz/quiz/202501081');
    expect(result.foundTaskLinks.task2).toBe('https://openbuild.xyz/quiz/202501082');
  });

  test('handles empty README', () => {
    const result = validateReadmeCourseLinks('');
    expect(result.errors.length).toBe(10);
    expect(Object.keys(result.foundTaskLinks)).toHaveLength(0);
  });
});
