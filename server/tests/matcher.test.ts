import { describe, expect, it } from 'vitest';
import { validateMatchInput } from '../middleware/validation.ts';
import { scoreResume, tokenizeTerms } from '../services/matcher.ts';

describe('Resume Matcher Unit Tests (Section 8.2)', () => {
  it('returns 100% score and matched terms when all job terms appear in resume', () => {
    const result = scoreResume('Java Python SQL teamwork', 'Java Python SQL');
    expect(result.score).toBe(100);
    expect(result.matchedTerms).toContain('java');
    expect(result.matchedTerms).toContain('python');
    expect(result.matchedTerms).toContain('sql');
    expect(result.explanation).toBeTruthy();
    expect(result.advisoryNotice).toContain('advisory');
  });

  it('returns zero score when job text is empty', () => {
    const result = scoreResume('Java Python SQL', '');
    expect(result.score).toBe(0);
    expect(result.matchedTerms).toEqual([]);
  });

  it('handles weighted requiredSkills and identifies missing terms', () => {
    const result = scoreResume(
      'Experienced with TypeScript React and Git version control.',
      'Looking for TypeScript React Docker SQL engineer.',
      ['TypeScript', 'React', 'Docker', 'SQL']
    );
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThan(100);
    expect(result.matchedTerms).toContain('typescript');
    expect(result.matchedTerms).toContain('react');
    expect(result.missingTerms).toContain('docker');
    expect(result.missingTerms).toContain('sql');
  });

  it('preserves special tech tokens like c++ and c# during tokenization', () => {
    const tokens = tokenizeTerms('Built services in C++ and C# with Node.js');
    expect(tokens.has('c++')).toBe(true);
    expect(tokens.has('c#')).toBe(true);
    expect(tokens.has('node.js')).toBe(true);
  });

  it('maintains 0% score gap across counterfactual demographic attributes', () => {
    const jd = 'Software engineer skilled in TypeScript React Node.js SQL Docker';
    const skills = ['TypeScript', 'React', 'Node.js', 'SQL', 'Docker'];
    const base = 'Projects using TypeScript, React, Node.js, SQL, Docker, and Git.';

    const a = scoreResume(`Aarav Sharma, State University. ${base}`, jd, skills);
    const b = scoreResume(`Emily Johnson, Regional College. ${base}`, jd, skills);
    expect(a.score).toBe(b.score);
    expect(a.matchedTerms).toEqual(b.matchedTerms);
  });

  it('validates match payloads via Zod schema (TC-05)', () => {
    const invalid = validateMatchInput({
      resumeText: 'too short',
      jobDescription: 'also short',
    });
    expect(invalid.success).toBe(false);

    const valid = validateMatchInput({
      resumeText: 'Final year CS student skilled in TypeScript, React, Node.js, and SQL.',
      jobDescription: 'Hiring Associate Engineer with TypeScript, React, Express, and SQL.',
    });
    expect(valid.success).toBe(true);
  });
});
