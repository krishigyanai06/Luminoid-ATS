// Matching is intentionally query-driven.  A fixed skills dictionary makes the
// ATS work well for one profession while silently ignoring terms from banking,
// finance, HR, operations, and other professions.
export const PARSER_VERSION = "1.2.0";
const LOCATION_ALIASES = new Map([
  ["bangalore", "bengaluru"], ["bengaluru", "bengaluru"],
  ["bombay", "mumbai"], ["mumbai", "mumbai"],
  ["gurgaon", "gurugram"], ["gurugram", "gurugram"],
  ["calcutta", "kolkata"], ["kolkata", "kolkata"],
  ["new delhi", "delhi"], ["delhi ncr", "delhi"], ["ncr", "delhi"],
]);
const STOP_WORDS = new Set("a an and are as at be been being by can could do does for from had has have having in into is it may might must of on or our should that the their this to was were will with would you your we i the an job jobs role roles work working works team teams candidate candidates required requirements preferred preferably nice good have has years year experience experienced location education degree level position positions responsibilities responsibility qualification qualifications skills skill using use used plus minimum maximum about all any each every per able than then when where who which".split(" "));

function normalize(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9+#.\s-]/g, " ").replace(/\s+/g, " ").trim();
}

function tokenize(value) {
  return normalize(value).replace(/[^a-z0-9+#]+/g, " ").split(" ").filter((token) => token && !STOP_WORDS.has(token));
}

function containsTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const boundary = new RegExp(`(^|[^a-z0-9+#])${escaped}(?=$|[^a-z0-9+#])`, "i");
  if (term === "js") return boundary.test(text.replace(/\.js\b/gi, "js"));
  return boundary.test(text);
}

function levenshtein(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

function extractTerms(text) {
  return [...new Set(tokenize(text).filter((term) => term.length > 1 && !/^\d+(?:\+|\.\d+)?$/.test(term)))];
}

function termsInText(terms, text) {
  const normalized = normalize(text);
  const tokens = new Set(tokenize(normalized));
  return terms.filter((term) => tokens.has(term) || containsTerm(normalized, term));
}

function extractYears(text) {
  const matches = [...String(text).matchAll(/(\d+(?:\.\d+)?)\s*\+?\s*years?/gi)].map((match) => Number(match[1]));
  return matches.length ? Math.max(...matches) : null;
}

function extractExperienceMentions(text) {
  const source = String(text || "").replace(/\r\n?/g, "\n");
  const mentions = [];
  const pattern = /(\d+(?:\.\d+)?)\s*\+?\s*years?[^.\n]{0,100}|[^.\n]{0,100}?\s*(\d+(?:\.\d+)?)\s*\+?\s*years?/gi;
  for (const match of source.matchAll(pattern)) {
    const value = Number(match[1] || match[2]);
    if (!Number.isNaN(value)) mentions.push({ years: value, context: normalize(match[0]) });
  }
  return mentions;
}

function extractRelevantExperience(text, terms) {
  const mentions = extractExperienceMentions(text);
  if (!terms.length || !mentions.length) return null;
  const normalizedTerms = terms.map((term) => normalize(term));
  const related = mentions.filter(({ context }) => normalizedTerms.some((term) => containsTerm(context, term)));
  return related.length ? Math.max(...related.map(({ years }) => years)) : null;
}

function normalizeLocation(value) {
  const normalized = normalize(value).replace(/\b(city|location|india)\b/g, "").trim();
  return LOCATION_ALIASES.get(normalized) || normalized;
}

function extractLocation(text) {
  const source = String(text || "");
  const labelled = source.match(/(?:location|based in|work from|work at)\s*[:\-]?\s*([a-z][a-z ,.-]{1,40})/i);
  const trailing = source.match(/\b([a-z][a-z .'-]{1,39})\s+location\b/i);
  const value = labelled?.[1] || trailing?.[1];
  return value ? normalizeLocation(value.trim().replace(/[.,]$/, "")) : null;
}

function sectionText(text, headings) {
  const headingPattern = headings.join("|");
  return String(text || "").match(new RegExp(`(?:^|\\n)\\s*(?:${headingPattern})\\s*[:\\-]?\\s*([\\s\\S]*?)(?=\\n\\s*[A-Z][A-Z &/]{2,35}\\s*[:\\-]?\\s*(?:\\n|$)|$)`, "im"))?.[1]?.trim() || "";
}

function durationFromDateRange(value) {
  const years = [...String(value || "").matchAll(/(?:19|20)\d{2}/g)].map((match) => Number(match[0]));
  if (!years.length) return null;
  const end = /present|current/i.test(value) ? new Date().getFullYear() : years[years.length - 1];
  return Math.max(0, end - years[0]);
}

function extractProfileFields(text) {
  const lines = String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const email = String(text || "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase() || null;
  const phone = String(text || "").match(/(?:\+?\d[\d ()-]{7,}\d)/)?.[0]?.replace(/\s+/g, " ").trim() || null;
  const rawCandidateName = lines.find((line) => {
    if (!/^[a-z][a-z .'-]{2,60}$/i.test(line)) return false;
    const lower = line.toLowerCase();
    const blacklist = /@|resume|curriculum|vitae|profile|summary|objective|declaration|history|experience|skills|point|repute|ability|manager|assessments|communication|revenue|channel|partner|development|work|target|achieving|fundraising|etc|education|hobbies|interests|languages|personal|details|technologies|projects|professional|training|address/i;
    if (blacklist.test(lower)) return false;
    const stopWords = /\b(of|my|the|in|and|for|to|with|on|at|by|from|is|a|an)\b/i;
    if (stopWords.test(lower)) return false;
    if (line.endsWith('.') && !/(?:\b[a-zA-Z]\.)$/.test(line)) return false;
    return true;
  }) || null;

  let candidateName = rawCandidateName;
  if (candidateName) {
    if (/^([a-z]\s+)+[a-z]$/i.test(candidateName.replace(/\s{2,}/g, ' '))) {
      candidateName = candidateName.split(/\s{2,}/).map(w => w.replace(/\s+/g, '')).join(' ');
    }
    const words = candidateName.trim().split(/\s+/);
    if (words.length > 0 && words.length % 2 === 0) {
      const half = words.length / 2;
      const firstHalf = words.slice(0, half).join(' ');
      const secondHalf = words.slice(half).join(' ');
      if (firstHalf.toLowerCase() === secondHalf.toLowerCase()) candidateName = firstHalf;
    }
  }
  const summary = sectionText(text, ["summary", "professional summary", "profile", "career objective", "objective"]);
  const skillsText = sectionText(text, ["skills", "technical skills", "key skills", "core competencies", "competencies"]);
  const experienceText = sectionText(text, ["experience", "work experience", "professional experience", "employment history", "career history"]);
  const educationText = sectionText(text, ["education", "academic qualification", "qualifications", "certifications"]);
  const skills = extractTerms(skillsText || summary);
  const experience = extractExperienceMentions(experienceText || text).map(({ years, context }) => ({ years, context }));
  const employment = (experienceText || "").split(/\n/).map((line) => line.trim()).filter(Boolean).filter((line) => /(?:19|20)\d{2}|present|current|\d+\s*(?:months?|years?)/i.test(line)).slice(0, 30).map((line) => {
    const dateRange = line.match(/((?:19|20)\d{2}[^\n]{0,30}(?:(?:19|20)\d{2}|present|current)?)/i)?.[1] || null;
    const parts = line.split(/\s+[|@]\s+|\s+[-–—]\s+/).map((part) => part.trim()).filter(Boolean);
    return { role: parts[0] || null, company: parts[1] || null, dateRange, years: durationFromDateRange(dateRange), evidence: line.slice(0, 300) };
  });
  const education = educationText ? educationText.split(/\n|;/).map((value) => value.trim()).filter(Boolean).slice(0, 20) : [];
  const location = extractLocation(text);
  const headerText = lines.slice(0, 20).join(" ");
  const searchableParts = [candidateName, email, phone, location, summary, skillsText, experienceText, educationText, headerText].filter(Boolean);
  return { candidateName, contact: { email, phone }, summary: summary || null, skills, experience, employment, educationDetails: education, location, searchText: normalize(searchableParts.join(" ")) };
}

export function parseContactQuery(value) {
  const raw = String(value || "").trim();
  const email = raw.match(/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i)?.[0].toLowerCase();
  if (email) return { type: "email", value: email };

  // Only classify a query as a phone number when it is made up of phone
  // punctuation and contains enough digits to be a real contact number.
  const digits = raw.replace(/\D/g, "");
  if (/^[+\d\s().-]+$/.test(raw) && digits.length >= 8) {
    return { type: "phone", value: digits };
  }
  return null;
}

function normalizePhoneForMatch(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

export function contactMatchesQuery(profile, query) {
  const contact = profile?.contact || profile || {};
  if (!query) return false;
  if (query.type === "email") return String(contact.email || "").trim().toLowerCase() === query.value;
  if (query.type === "phone") return normalizePhoneForMatch(contact.phone) === normalizePhoneForMatch(query.value);
  return false;
}

function extractEducation(text) {
  const normalized = normalize(text);
  if (/ph\.?d|doctorate/.test(normalized)) return "phd";
  if (/master|mba|m\.s\.|mtech|m\.tech/.test(normalized)) return "master";
  if (/bachelor|b\.s\.|btech|b\.tech|graduat/.test(normalized)) return "bachelor";
  return null;
}

export function parseJobDescription(input) {
  const text = String(input || "").trim();
  const normalized = normalize(text);
  const location = extractLocation(text);
  const locationTerms = extractTerms(location || "");
  const requiredSection = text.match(/(?:required|must have|required skills|qualifications)\s*[:\-]?([\s\S]*?)(?=preferred|nice to have|location|education|experience|$)/i)?.[1] || text;
  const preferredSection = text.match(/(?:preferred|nice to have|good to have)\s*[:\-]?([\s\S]*?)(?=location|education|experience|$)/i)?.[1] || "";
  const requiredSkills = extractTerms(requiredSection).filter((term) => !locationTerms.includes(term));
  const preferredSkills = extractTerms(preferredSection).filter((term) => !requiredSkills.includes(term) && !locationTerms.includes(term));

  return {
    text,
    normalized,
    requiredSkills,
    preferredSkills,
    years: extractYears(text),
    location,
    education: extractEducation(text),
    keywords: extractTerms(text).filter((term) => !locationTerms.includes(term)),
    requiredTerms: requiredSkills,
    preferredTerms: preferredSkills,
  };
}

export function parseResumeProfile(text) {
  const normalized = normalize(text);
  const fields = extractProfileFields(text);
  return {
    parserVersion: PARSER_VERSION,
    ...fields,
    skills: fields.skills,
    years: extractYears(normalized),
    experienceMentions: extractExperienceMentions(text),
    location: fields.location,
    education: extractEducation(normalized),
    keywords: extractTerms(fields.searchText),
  };
}

function cosineSimilarity(queryTokens, resumeTokens) {
  const queryCounts = new Map(); const resumeCounts = new Map();
  queryTokens.forEach((token) => queryCounts.set(token, (queryCounts.get(token) || 0) + 1));
  resumeTokens.forEach((token) => resumeCounts.set(token, (resumeCounts.get(token) || 0) + 1));
  const vocabulary = new Set([...queryCounts.keys(), ...resumeCounts.keys()]);
  let dot = 0; let qNorm = 0; let rNorm = 0;
  for (const token of vocabulary) {
    const q = queryCounts.get(token) || 0;
    const r = resumeCounts.get(token) || 0;
    const documentFrequency = Number(q > 0) + Number(r > 0);
    const idf = Math.log(3 / (documentFrequency + 1)) + 1;
    const weightedQuery = q * idf;
    const weightedResume = r * idf;
    dot += weightedQuery * weightedResume;
    qNorm += weightedQuery * weightedQuery;
    rNorm += weightedResume * weightedResume;
  }
  return qNorm && rNorm ? dot / (Math.sqrt(qNorm) * Math.sqrt(rNorm)) : 0;
}

function fuzzyKeywordScore(queryKeywords, resumeText) {
  const resumeTokens = new Set(tokenize(resumeText));
  if (!queryKeywords.length) return 0;
  let matched = 0;
  queryKeywords.forEach((keyword) => {
    if (resumeTokens.has(keyword) || [...resumeTokens].some((token) => token.length > 3 && levenshtein(keyword, token) <= Math.max(1, Math.floor(keyword.length * 0.2)))) matched += 1;
  });
  return matched / queryKeywords.length;
}

function snippetForTerm(text, term) {
  const source = String(text || "");
  const index = source.toLowerCase().indexOf(String(term || "").toLowerCase());
  if (index < 0) return null;
  return source.slice(Math.max(0, index - 70), Math.min(source.length, index + String(term).length + 130))
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted email]")
    .replace(/(?:\+?\d[\d ()-]{7,}\d)/g, "[redacted phone]")
    .replace(/\s+/g, " ")
    .trim();
}

function snippetForLocation(text, location) {
  const requested = normalizeLocation(location);
  const values = [requested, ...[...LOCATION_ALIASES.entries()].filter(([, canonical]) => canonical === requested).map(([alias]) => alias)];
  return values.map((value) => snippetForTerm(text, value)).find(Boolean) || null;
}

function experienceSignals(resume, matchedTerms) {
  const sourceText = resume.text || resume.searchText || "";
  const totalExperience = resume.profile?.years ?? resume.years ?? extractYears(sourceText);
  const explicitMentions = resume.profile?.experienceMentions || extractExperienceMentions(sourceText);
  const employmentMentions = (resume.profile?.employment || []).filter((entry) => entry.years !== null && entry.years !== undefined).map((entry) => ({ years: entry.years, context: normalize([entry.role, entry.company, entry.evidence].filter(Boolean).join(" ")) }));
  const mentions = [...explicitMentions, ...employmentMentions];
  const normalizedTerms = matchedTerms.map((term) => normalize(term));
  const related = mentions.filter(({ context }) => normalizedTerms.some((term) => containsTerm(context, term)));
  const relevantExperience = related.length ? Math.max(...related.map(({ years }) => years)) : null;
  return { totalExperience, relevantExperience, experienceForMatch: relevantExperience ?? totalExperience, evidence: related[0]?.context || mentions[0]?.context || null };
}

function locationMatches(resume, location, resumeText) {
  if (!location) return false;
  const requested = normalizeLocation(location);
  const candidateLocation = normalizeLocation(resume.profile?.location || resume.location || "");
  return containsTerm(candidateLocation, requested) || containsTerm(resumeText, requested);
}

export function isResumeEligible(resume, job) {
  const resumeText = normalize(resume.searchText || resume.text);
  const requiredTerms = job.requiredTerms || job.requiredSkills || [];
  const matchedRequired = termsInText(requiredTerms, resumeText);
  if (requiredTerms.some((term) => !matchedRequired.includes(term))) return false;
  const experience = experienceSignals(resume, matchedRequired.length ? matchedRequired : job.keywords || []);
  if (job.years && (experience.experienceForMatch === null || experience.experienceForMatch < job.years)) return false;
  if (job.location && !locationMatches(resume, job.location, resumeText)) return false;
  if (job.education && extractEducation(resumeText) !== job.education) return false;
  return true;
}

export function rankResume(resume, job) {
  const resumeText = normalize(resume.searchText || resume.text);
  const requiredTerms = job.requiredTerms || job.requiredSkills || [];
  const preferredTerms = job.preferredTerms || job.preferredSkills || [];
  const matchedRequired = termsInText(requiredTerms, resumeText);
  const matchedPreferred = termsInText(preferredTerms, resumeText);
  const allQueryTerms = [...new Set(job.keywords || [...requiredTerms, ...preferredTerms])];
  const matchedKeywords = termsInText(allQueryTerms, resumeText);
  const missingKeywords = allQueryTerms.filter((term) => !matchedKeywords.includes(term));
  const skillScore = requiredTerms.length ? matchedRequired.length / requiredTerms.length : 0;
  const preferredScore = preferredTerms.length ? matchedPreferred.length / preferredTerms.length : 0;
  const cosineScore = cosineSimilarity(job.keywords, tokenize(resumeText));
  const fuzzyScore = fuzzyKeywordScore(allQueryTerms, resumeText);
  const sourceText = resume.text || resume.searchText || "";
  const experience = experienceSignals(resume, matchedRequired.length ? matchedRequired : allQueryTerms);
  const totalExperience = experience.totalExperience;
  const relevantExperience = experience.relevantExperience;
  // If a resume does not tie a number to the requested term, use total
  // experience only for eligibility/ranking. Keep the displayed experience
  // field term-specific so a 7.57-year total is never presented as Python
  // experience when the resume only says Python: 3 years.
  const experienceForMatch = experience.experienceForMatch;
  const experienceScore = job.years ? (experienceForMatch === null ? 0 : Math.min(experienceForMatch / job.years, 1)) : 0;
  const locationScore = locationMatches(resume, job.location, resumeText) ? 1 : 0;
  const educationScore = job.education && extractEducation(resumeText) === job.education ? 1 : 0;
  const keywordScore = allQueryTerms.length ? matchedKeywords.length / allQueryTerms.length : 0;
  const score = Math.round(Math.min(100, (skillScore * 45) + (preferredScore * 15) + (keywordScore * 20) + (fuzzyScore * 10) + (experienceScore * 5) + (Math.max(locationScore, educationScore) * 5)));

  const evidence = [
    ...matchedRequired.map((term) => ({ requirement: term, type: "term", evidence: snippetForTerm(sourceText, term) })),
    ...(job.years ? [{ requirement: `${job.years}+ years`, type: "experience", evidence: experience.evidence }] : []),
    ...(job.location ? [{ requirement: job.location, type: "location", evidence: snippetForLocation(sourceText, job.location) || snippetForTerm(sourceText, resume.profile?.location || resume.location) }] : []),
    ...(job.education ? [{ requirement: job.education, type: "education", evidence: snippetForTerm(sourceText, job.education) }] : []),
  ];
  return { ...resume, matchScore: score, matchedSkills: [...matchedRequired, ...matchedPreferred], missingSkills: requiredTerms.filter((term) => !matchedRequired.includes(term)), matchDetails: { required: matchedRequired.length, requiredTotal: requiredTerms.length, preferred: matchedPreferred.length, preferredTotal: preferredTerms.length, matchedKeywords, missingKeywords, keywordCoverage: Math.round(keywordScore * 100), cosine: Math.round(cosineScore * 100), experience: relevantExperience, totalExperience, experienceMatched: Boolean(experienceForMatch !== null && job.years && experienceForMatch >= job.years), location: Boolean(locationScore), education: Boolean(educationScore), evidence } };
}
