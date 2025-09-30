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
  componentId?: string | null;
  measureId?: string | null;
  enabled?: boolean;
  options: AnswerOption[];
  domainIds: string[];
  categoryId?: string | null;
};

export type Component = {
  id: string;
  name: string;
};

export type Measure = {
  id: string;
  name: string;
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
  components?: Component[];
  measures?: Measure[];
};
