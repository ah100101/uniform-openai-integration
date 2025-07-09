import { CalloutType } from '@uniformdev/design-system';
import { TranslationPayload } from '@uniformdev/tms-sdk';

export interface OpenAISettings {
  timeout?: string;
  organization?: string;
  token?: string;
  defaultModel?: string;
  countOfImages?: number;
  defaultImageModel?: string;
  defaultImageResolution?: ImageResolutions;

  tmsModel?: string;
  tmsPrompt?: string;
  tmsWebhookUrl?: string;
}

export interface PromptMetadata {
  model?: string;
  imageGenerationModel?: string;
  countOfImages?: number;
  resolution?: ImageResolutions;
}

export type ImageResolutions = '256x256' | '512x512' | '1024x1024' | '1792x1024' | '1024x1792';

export interface ValidatedSettings {
  organization: string;
  token: string;
  timeout: number;
  defaultModel: string;
  defaultImageModel: string;
  defaultImageResolution: ImageResolutions;
  countOfImages: number;
  tmsModel: string;
  tmsPrompt: string;
  tmsWebhookUrl: string;
}

export interface ValidatedSettingsWithPrompt extends ValidatedSettings {
  model: string;
  imageGenerationModel: string;
  imageResolution: ImageResolutions;
}

export type SelectOption = {
  label: string;
  value: string;
};

export type CalloutMessage = {
  type: CalloutType;
  title?: string;
  text: string;
};

export type ApplyTranslationRequestPayload = {
  webhookUrl: string;
  translationPayload: TranslationPayload;
};
export type TranslationRequestPayload = {
  translationPayload: TranslationPayload;
};
