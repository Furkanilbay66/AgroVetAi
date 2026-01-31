export type AnalysisType = 'animal' | 'plant' | 'uncertain';
export type UrgencyLevel = 'low' | 'medium' | 'high';

export interface AlternativePrediction {
  name: string;
  confidence: number;
}

export interface AnalysisResult {
  category: AnalysisType;
  species: string;
  diagnosis: string;
  confidence: number;
  alternatives: AlternativePrediction[];
  urgency: UrgencyLevel;
  summary: string;
  recommendations: string[];
  isHealthy: boolean;
  model_version: string;
}

export interface AnalysisHistoryItem extends AnalysisResult {
  id: string;
  timestamp: number;
  imageUri: string;
}

export enum AppState {
  SPLASH = 'SPLASH',
  HOME = 'HOME',
  PREVIEW = 'PREVIEW',
  LOADING = 'LOADING',
  RESULT = 'RESULT',
  HISTORY = 'HISTORY'
}
