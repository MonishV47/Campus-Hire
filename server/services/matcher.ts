import { GoogleGenAI, Type } from '@google/genai';
import type { MatchResult, SemanticAnalysis } from '../../src/types.ts';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'with', 'to', 'of', 'in', 'on', 'at',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'that', 'this', 'these', 'those', 'it', 'its', 'we', 'our', 'you', 'your',
  'will', 'can', 'may', 'must', 'should', 'have', 'has', 'had', 'do', 'does',
  'using', 'use', 'used', 'work', 'working', 'role', 'candidate', 'strong',
  'good', 'knowledge', 'skills', 'experience', 'ability', 'into', 'about',
  'more', 'than', 'such', 'also', 'other', 'all', 'not', 'but', 'who',
]);

export const ADVISORY_NOTICE =
  'This score is advisory; human recruiters make all shortlist decisions.';

export const BASELINE_MODEL_VERSION = 'baseline-overlap-v1';

/**
 * Extracts normalized unique alphanumeric/tech tokens (supports c++, c#, node.js, etc.).
 */
export function tokenizeTerms(text: string): Set<string> {
  const rawTokens = text.toLowerCase().match(/[a-z0-9+#.]+/g) || [];
  const cleaned = new Set<string>();
  for (const raw of rawTokens) {
    const token = raw.replace(/^\.+|\.+$/g, '');
    if (!token || STOP_WORDS.has(token)) {
      continue;
    }
    if (token.length === 1 && !['c', 'r'].includes(token)) {
      continue;
    }
    cleaned.add(token);
  }
  return cleaned;
}

/**
 * Transparent baseline resume-to-job scoring function (Section 7.3 & 4.3).
 * Compares normalized job terms (and optional explicit skill list) against resume terms.
 * Ignores demographic/protected fields by evaluating only job-derived tokens.
 */
export function scoreResume(
  resumeText: string,
  jobText: string,
  requiredSkills: string[] = []
): MatchResult {
  const resumeWords = tokenizeTerms(resumeText);
  const combinedJobText =
    requiredSkills.length > 0
      ? `${jobText} ${requiredSkills.join(' ')}`
      : jobText;
  const jobWords = tokenizeTerms(combinedJobText);

  if (jobWords.size === 0) {
    return {
      score: 0,
      matchedTerms: [],
      missingTerms: [],
      explanation: 'No scorable job terms provided; manual review required.',
      modelVersion: BASELINE_MODEL_VERSION,
      advisoryNotice: ADVISORY_NOTICE,
    };
  }

  const skillTokens = new Set<string>();
  for (const skill of requiredSkills) {
    for (const tok of tokenizeTerms(skill)) {
      skillTokens.add(tok);
    }
  }

  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];

  for (const term of jobWords) {
    if (resumeWords.has(term)) {
      matchedTerms.push(term);
    } else {
      missingTerms.push(term);
    }
  }

  // Prioritize explicit required skills first in matched/missing display lists
  const sortWithSkillsFirst = (a: string, b: string) => {
    const aSkill = skillTokens.has(a) ? 0 : 1;
    const bSkill = skillTokens.has(b) ? 0 : 1;
    if (aSkill !== bSkill) return aSkill - bSkill;
    return a.localeCompare(b);
  };

  matchedTerms.sort(sortWithSkillsFirst);
  missingTerms.sort(sortWithSkillsFirst);

  // If explicit requiredSkills exist, compute weighted blend: 60% explicit skill overlap + 40% full JD overlap
  let score = Math.round((matchedTerms.length / jobWords.size) * 100);
  if (skillTokens.size > 0) {
    const matchedSkillsCount = [...skillTokens].filter((t) =>
      resumeWords.has(t)
    ).length;
    const skillScore = (matchedSkillsCount / skillTokens.size) * 100;
    const fullScore = (matchedTerms.length / jobWords.size) * 100;
    score = Math.round(skillScore * 0.6 + fullScore * 0.4);
  }

  score = Math.max(0, Math.min(100, score));

  let explanation: string;
  if (score >= 70) {
    explanation = `Strong keyword overlap (${matchedTerms.length} of ${jobWords.size} job terms matched). Verify applied project depth during human review.`;
  } else if (score >= 40) {
    explanation = `Moderate keyword overlap (${matchedTerms.length} of ${jobWords.size} job terms matched). Review missing terms and equivalent phrasing.`;
  } else {
    explanation = `Limited direct keyword overlap (${matchedTerms.length} of ${jobWords.size} job terms matched). Candidate may use alternative terminology; inspect resume manually.`;
  }

  return {
    score,
    matchedTerms: matchedTerms.slice(0, 25),
    missingTerms: missingTerms.slice(0, 15),
    explanation,
    modelVersion: BASELINE_MODEL_VERSION,
    advisoryNotice: ADVISORY_NOTICE,
  };
}

/**
 * Optional server-side Gemini semantic matching analysis using @google/genai.
 * Strictly advisory and instructed to ignore names, gender, age, and institution prestige.
 */
export async function analyzeSemanticMatch(
  resumeText: string,
  jobDescription: string
): Promise<SemanticAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Baseline keyword matching remains available.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const modelName = 'gemini-4-hydrogen';

  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      'Evaluate the alignment between the following job description and candidate resume.',
      'Job Description:',
      jobDescription.slice(0, 8000),
      '',
      'Candidate Resume:',
      resumeText.slice(0, 12000),
    ].join('\n'),
    config: {
      systemInstruction: [
        'You are an objective campus recruitment matching assistant.',
        'Compare only job-relevant skills, tools, coursework, projects, and practical experience.',
        'STRICT FAIRNESS RULE: Completely ignore candidate names, pronouns, gender-coded language, age, college/university names, location, or demographic proxies.',
        'Never claim a score is a hiring probability. Provide concise, evidence-based strengths and skill gaps.',
      ].join(' '),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          semanticScore: {
            type: Type.INTEGER,
            description: 'Alignment score from 0 to 100 based strictly on job-relevant skills and evidence.',
          },
          summary: {
            type: Type.STRING,
            description: 'Concise 2-sentence advisory explanation citing concrete resume evidence and limitations.',
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Up to 4 concise evidence-backed strengths.',
          },
          gaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Up to 4 concise missing or unverified requirements.',
          },
        },
        required: ['semanticScore', 'summary', 'strengths', 'gaps'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini semantic matcher returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as {
    semanticScore: number;
    summary: string;
    strengths: string[];
    gaps: string[];
  };

  return {
    semanticScore: Math.max(0, Math.min(100, Math.round(parsed.semanticScore))),
    summary: parsed.summary,
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 5) : [],
    gaps: Array.isArray(parsed.gaps) ? parsed.gaps.slice(0, 5) : [],
    model: modelName,
  };
}
