import { OpenAISettings, PromptMetadata } from '../types';
import { DALL_E_3_MODEL_ID, DEFAULT_CHAT_GPT_MODEL, imageResolutionsPerModel, Timeout } from '../constants';

/**
 * Takes static default values, integrations settings and prompt metadata settings
 * and returns a merged object with the final values for the prompt generation.
 */
export const mergePromptMetadata = ({
  settings,
  promptMetadata,
}: {
  settings: OpenAISettings;
  promptMetadata?: PromptMetadata;
}) => {
  const countOfImages = promptMetadata?.countOfImages || settings.countOfImages || 4;
  const model = promptMetadata?.model || settings.defaultModel || DEFAULT_CHAT_GPT_MODEL;
  const imageGenerationModel =
    promptMetadata?.imageGenerationModel || settings.defaultImageModel || DALL_E_3_MODEL_ID;
  const imageResolution =
    promptMetadata?.resolution ||
    // corner case when default image resolution is set for one model in settings, but another model is selected in prompt
    imageResolutionsPerModel[imageGenerationModel].find((o) => o.label === settings.defaultImageResolution)
      ?.label ||
    imageResolutionsPerModel[imageGenerationModel][0].label;

  return {
    countOfImages,
    model,
    imageGenerationModel,
    imageResolution,
    timeout: settings.timeout ? parseInt(settings.timeout) : Timeout,
  };
};
