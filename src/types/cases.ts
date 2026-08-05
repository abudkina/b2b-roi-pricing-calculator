import type { Answers } from '../types';

export interface CaseStudy {
  id: string;
  title: string;
  industryLabel: string;
  companyLabel: string;
  summary: string;
  highlight: string;
  answers: Answers;
}
