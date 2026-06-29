const fs = require('fs');
const path = require('path');

const TEMPLATE_PATH = path.join(__dirname, '..', '..', 'template.md');

const REQUIRED_SECTIONS = ['Personal information', 'Introduce Yourself'];
const REQUIRED_FIELDS = [
  'github account',
  'Email',
  'Arweave Address',
  'ETH Address',
];

function loadTemplate(templatePath) {
  const filePath = templatePath || TEMPLATE_PATH;
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.readFileSync(filePath, 'utf-8');
}

function parseMarkdownSections(content) {
  const sections = {};
  let currentSection = null;
  const lines = content.split('\n');

  for (const line of lines) {
    const headerMatch = line.match(/^#{1,6}\s+(.+)$/);
    if (headerMatch) {
      currentSection = headerMatch[1].trim();
      sections[currentSection] = [];
    } else if (currentSection) {
      sections[currentSection].push(line);
    }
  }

  return sections;
}

function extractFields(content) {
  const fields = {};
  const lines = content.split('\n');

  for (const line of lines) {
    const fieldMatch = line.match(/^-\s+(.+?):\s*(.*)$/);
    if (fieldMatch) {
      const key = fieldMatch[1].trim();
      const value = fieldMatch[2].trim();
      fields[key] = value;
    }
  }

  return fields;
}

function isFieldFilled(value) {
  if (!value || value.trim() === '') {
    return false;
  }
  if (value.startsWith('[') && value.includes('form')) {
    return false;
  }
  return true;
}

function validateProfileAgainstTemplate(profileContent, templatePath) {
  const template = loadTemplate(templatePath);
  const errors = [];
  const warnings = [];

  if (!template) {
    errors.push('Template file not found');
    return { valid: false, errors, warnings };
  }

  const profileSections = parseMarkdownSections(profileContent);
  const templateSections = parseMarkdownSections(template);

  for (const section of REQUIRED_SECTIONS) {
    if (!Object.keys(profileSections).some((s) => s.includes(section))) {
      errors.push(`Missing required section: "${section}"`);
    }
  }

  const profileFields = extractFields(profileContent);

  for (const field of REQUIRED_FIELDS) {
    const matchingKey = Object.keys(profileFields).find(
      (k) => k.toLowerCase() === field.toLowerCase()
    );
    if (!matchingKey) {
      errors.push(`Missing required field: "${field}"`);
    } else if (!isFieldFilled(profileFields[matchingKey])) {
      warnings.push(`Field "${field}" appears to be empty or unfilled`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    fields: profileFields,
    sections: Object.keys(profileSections),
  };
}

function validateTemplateStructure(templatePath) {
  const template = loadTemplate(templatePath);
  if (!template) {
    return { valid: false, errors: ['Template file not found'], warnings: [] };
  }

  const errors = [];
  const sections = parseMarkdownSections(template);

  if (!template.includes('## Arweave Academy Personal File')) {
    errors.push('Template missing main title "## Arweave Academy Personal File"');
  }

  for (const section of REQUIRED_SECTIONS) {
    if (!Object.keys(sections).some((s) => s.includes(section))) {
      errors.push(`Template missing required section: "${section}"`);
    }
  }

  const fields = extractFields(template);
  for (const field of REQUIRED_FIELDS) {
    const matchingKey = Object.keys(fields).find(
      (k) => k.toLowerCase() === field.toLowerCase()
    );
    if (!matchingKey) {
      errors.push(`Template missing required field placeholder: "${field}"`);
    }
  }

  return { valid: errors.length === 0, errors, sections: Object.keys(sections), fields };
}

module.exports = {
  REQUIRED_SECTIONS,
  REQUIRED_FIELDS,
  loadTemplate,
  parseMarkdownSections,
  extractFields,
  isFieldFilled,
  validateProfileAgainstTemplate,
  validateTemplateStructure,
};
