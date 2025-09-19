export type AnswerOption = {
  value: string;
  label: string;
  score: number;
  helperText?: string;
};

export type Question = {
  id: string;
  prompt: string;
  inputType: 'radio' | 'dropdown';
  weight: number;
  options: AnswerOption[];
  domainIds: string[];
  categoryId?: string | null;
};

export type Domain = {
  id: string;
  name: string;
  description: string;
};

export type Category = {
  id: string;
  name: string;
};

export type QuestionnaireData = {
  questions: Question[];
  domains: Domain[];
  categories?: Category[];
};
