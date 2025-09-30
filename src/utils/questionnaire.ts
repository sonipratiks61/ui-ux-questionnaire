import type { Domain, Question } from '../types';

export type QuestionCountMap = Record<string, number>;
export type DomainQuestionMap = Map<string, Question[]>;

export const buildDomainLookups = (
  questions: Question[],
  domains: Domain[]
): {
  map: DomainQuestionMap;
  counts: QuestionCountMap;
} => {
  const map: DomainQuestionMap = new Map();
  const counts: QuestionCountMap = {};
  const domainIds = domains.map((domain) => domain.id);

  domainIds.forEach((domainId) => {
    map.set(domainId, []);
    counts[domainId] = 0;
  });

  questions.forEach((question) => {
    if (question.enabled !== true) {
      return;
    }
    const targetDomains = question.domainIds.length ? question.domainIds : domainIds;

    targetDomains.forEach((domainId) => {
      if (!map.has(domainId)) {
        map.set(domainId, []);
      }
      if (counts[domainId] === undefined) {
        counts[domainId] = 0;
      }
      map.get(domainId)!.push(question);
      counts[domainId]! += 1;
    });
  });

  return { map, counts };
};

export const getQuestionsForDomain = (
  domainId: string,
  map: DomainQuestionMap
): Question[] => map.get(domainId)?.slice() ?? [];

export const getInitialWeights = (questions: Question[]): Record<string, number> => {
  return questions.reduce<Record<string, number>>((acc, question) => {
    acc[question.id] = question.weight;
    return acc;
  }, {});
};


