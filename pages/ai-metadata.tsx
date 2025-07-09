import {
  Callout,
  InputSelect,
  SetLocationValueDispatch,
  PromptSettingsLocationMetadata,
  useMeshLocation,
} from '@uniformdev/mesh-sdk-react';
import { OpenAISettings, PromptMetadata } from '../types';
import React, { ChangeEvent } from 'react';
import { DALL_E_3_MODEL_ID, imageResolutionsPerModel } from '../constants';
import { useOpenAIModels } from '../utils/useOpenAIModels';
import { countOfImagesOptions } from '../constants';
import {
  validateSettings,
  transformSettingsWithPrompt,
  ValidatedSettingsWithPrompt,
} from '../utils/settings';

const AIMetadataWrapper = () => {
  const { setValue, value, metadata: settingsData } = useMeshLocation<'aiMetadata', PromptMetadata>();
  const metadata = value as PromptMetadata;
  const settings = settingsData.settings as OpenAISettings;
  const promptOutputType = settingsData.promptOutputType;

  const { isValid, error } = validateSettings(settings);
  if (!isValid) {
    return <Callout type="error">{error}</Callout>;
  }

  const validatedSettings = transformSettingsWithPrompt(settings, metadata);

  return (
    <AIMetadata
      metadata={metadata}
      settings={validatedSettings}
      promptOutputType={promptOutputType}
      setValue={setValue}
    />
  );
};

const AIMetadata = ({
  metadata,
  settings,
  promptOutputType,
  setValue,
}: {
  metadata: PromptMetadata;
  settings: ValidatedSettingsWithPrompt;
  promptOutputType: PromptSettingsLocationMetadata['promptOutputType'];
  setValue: SetLocationValueDispatch<Record<string, unknown>, Record<string, unknown>>;
}) => {
  const isTextGeneration = promptOutputType !== 'image';
  const { models, error } = useOpenAIModels(settings);

  const handleChange = async (e: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { value, name } = e.target;
    await setValue((previousValue) => ({ newValue: { ...previousValue, [name]: value } }));
  };

  return (
    <>
      {error && (
        <Callout type="error" title="Unable to connect to openai" className="container-with-bottom-margin">
          <p>Please double check the provided connection data.</p>
          <p>
            Error details:
            <br />
            <code>{error.message}</code>
          </p>
        </Callout>
      )}
      {isTextGeneration ? (
        <InputSelect
          options={models.map((model) => {
            return {
              label: model.id,
            };
          })}
          name="model"
          label="Open AI model"
          defaultOption={`Use default model - ${settings.model}`}
          onChange={handleChange}
          value={metadata.model}
          disabled={!models.length}
        />
      ) : (
        <>
          <InputSelect
            options={countOfImagesOptions}
            defaultOption={`Use default number of images - ${settings.countOfImages}`}
            required
            name="countOfImages"
            label="Number of image variations"
            onChange={handleChange}
            value={metadata.countOfImages}
            caption="How many image variations would you like the prompt to generate?"
          />
          <InputSelect
            options={[{ label: DALL_E_3_MODEL_ID }]}
            defaultOption={`Use default model - ${settings.imageGenerationModel}`}
            value={metadata.model}
            name="model"
            label="Open AI model"
            caption={`The DALL-E 3 model is the only model available for image generation`}
            disabled
          />
          <InputSelect
            options={imageResolutionsPerModel[settings.imageGenerationModel]}
            defaultOption={`Use default - ${settings.imageResolution}`}
            value={metadata.resolution}
            onChange={handleChange}
            name="resolution"
            label="Open AI image resolution"
            caption="Dall-E 3 only supports these resolution for now."
          />
        </>
      )}
    </>
  );
};

export default AIMetadataWrapper;
