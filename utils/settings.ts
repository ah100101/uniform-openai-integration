import { OpenAISettings, PromptMetadata } from '../types';
import { DEFAULT_CHAT_GPT_MODEL, DEFAULT_TMS_MODEL, DEFAULT_TMS_PROMPT, Timeout } from '../constants';
import { mergePromptMetadata } from './mergePromptMetadata';

export type ImageResolution = '256x256' | '512x512' | '1024x1024' | '1792x1024' | '1024x1792';

export interface ValidatedSettings {
  organization: string;
  token: string;
  timeout: number;
  defaultModel: string;
  defaultImageModel: string;
  defaultImageResolution: ImageResolution;
  countOfImages: number;
  tmsModel: string;
  tmsPrompt: string;
  tmsWebhookUrl: string;
}

export interface ValidatedSettingsWithPrompt extends ValidatedSettings {
  model: string;
  imageGenerationModel: string;
  imageResolution: ImageResolution;
}

export const validateSettings = (settings: OpenAISettings): { isValid: boolean; error?: string } => {
  if (!settings.organization || !settings.token) {
    return {
      isValid: false,
      error:
        'It seems that the Open AI token and organization were not provided. Please check the integration configuration to make sure they are properly set up.',
    };
  }

  return { isValid: true };
};

export const transformSettings = (settings: OpenAISettings): ValidatedSettings => {
  return {
    organization: settings.organization!,
    token: settings.token!,
    timeout: settings.timeout ? parseInt(settings.timeout) : Timeout,
    defaultModel: settings.defaultModel || DEFAULT_CHAT_GPT_MODEL,
    defaultImageModel: settings.defaultImageModel || 'dall-e-3',
    defaultImageResolution: (settings.defaultImageResolution as ImageResolution) || '1024x1024',
    countOfImages: settings.countOfImages || 4,
    tmsModel: settings.tmsModel || DEFAULT_TMS_MODEL,
    tmsPrompt: settings.tmsPrompt || DEFAULT_TMS_PROMPT,
    tmsWebhookUrl: settings.tmsWebhookUrl || '',
  };
};

export const transformSettingsWithPrompt = (
  settings: OpenAISettings,
  promptMetadata?: PromptMetadata
): ValidatedSettingsWithPrompt => {
  const baseSettings = transformSettings(settings);
  const mergedMetadata = mergePromptMetadata({ settings, promptMetadata });

  return {
    ...baseSettings,
    model: mergedMetadata.model,
    imageGenerationModel: mergedMetadata.imageGenerationModel,
    imageResolution: mergedMetadata.imageResolution as ImageResolution,
  };
};
