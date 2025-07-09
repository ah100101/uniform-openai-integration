import { useEffect, useState } from 'react';
import { OpenAIError } from 'openai/error';
import { Model } from 'openai/resources';
import {
  Button,
  Input,
  LoadingOverlay,
  Callout,
  useMeshLocation,
  Heading,
  InputSelect,
} from '@uniformdev/mesh-sdk-react';
import { Details, HorizontalRhythm, VerticalRhythm, ErrorMessage } from '@uniformdev/design-system';
import { useForm, Validate } from 'react-hook-form';

import { OpenAISettings } from '../types';
import { getModels } from '../utils/useOpenAIModels';
import { countOfImagesOptions, DEFAULT_CHAT_GPT_MODEL, imageResolutionsPerModel } from '../constants';
import { mergePromptMetadata } from '../utils/mergePromptMetadata';

const Settings = () => {
  const { value, setValue } = useMeshLocation<'settings', OpenAISettings>();
  const [models, setModels] = useState<Model[]>([]);
  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors, isDirty, isSubmitting, isSubmitSuccessful, isValid },
  } = useForm<OpenAISettings>({
    mode: 'onSubmit',
    defaultValues: { ...value },
  });

  const saveSettings = async (data: OpenAISettings) => {
    await setValue(() => ({ newValue: data }));
  };

  const testConnection: Validate<string | undefined, OpenAISettings> = async (_, formValues) => {
    try {
      const models = await getModels({ organization: formValues.organization, token: formValues.token });
      setModels(models);
    } catch (err) {
      if (err instanceof OpenAIError) {
        // eslint-disable-next-line no-console
        console.error(err);
        return err.message;
      } else {
        throw err;
      }
    }
  };

  useEffect(() => {
    if (value.organization && value.token) {
      getModels({ organization: value.organization, token: value.token }).then((models) => {
        setModels(models);
      });
    }
    // Only run once on initial render if credentials were set beforehand
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { imageGenerationModel: defaultImageGenerationModel, imageResolution: defaultImageResolution } =
    mergePromptMetadata({ settings: value });

  return (
    <form onSubmit={handleSubmit(saveSettings)}>
      <VerticalRhythm gap="base">
        <Heading level={3}>OpenAI connection details</Heading>
        <LoadingOverlay isActive={isSubmitting} />
        {isSubmitSuccessful ? <Callout type="success">Settings were saved successfully</Callout> : null}
        {isValid ? (
          <Callout type="success" className="container-with-bottom-margin">
            Connection to OpenAI is successful.
          </Callout>
        ) : null}
        {errors.organization && <ErrorMessage message={errors.organization.message} />}
        {errors.token && <ErrorMessage message={errors.token.message} />}
        <Input
          {...register('organization', { required: 'Organization ID is required' })}
          name="organization"
          label="Organization"
          placeholder="org-y2ktdAGX4zxc8weKJHry6dRT"
        />
        <Input
          {...register('token', { required: 'API token is required', validate: testConnection })}
          type="password"
          label="API key"
          placeholder="please add your API key here"
        />
        {models.length > 0 && (
          <InputSelect
            {...register('defaultModel')}
            defaultOption={`Use default model - ${DEFAULT_CHAT_GPT_MODEL}`}
            options={models.map((model) => ({ label: model.id }))}
            label="Default Open AI model"
          />
        )}
        <Input
          {...register('timeout')}
          type="number"
          label="Open AI API timeout (in miliseconds)"
          defaultValue="60000"
        />
        <Details summary="Image generation settings">
          <VerticalRhythm gap="base">
            <InputSelect
              {...register('countOfImages')}
              defaultOption="4 by default"
              options={countOfImagesOptions}
              label="Number of image variations"
              caption="How many image variations would you like the prompt to generate?"
            />
            <InputSelect
              {...register('defaultImageModel')}
              disabled
              defaultOption="dall-e-3"
              options={[{ label: 'dall-e-3' }]}
              label="Default Open AI model for Images"
              caption="This is the only model available at the moment."
            />
            <InputSelect
              {...register('defaultImageResolution')}
              defaultOption={`Use default - ${defaultImageResolution}`}
              options={imageResolutionsPerModel[defaultImageGenerationModel]}
              label="Image resolution"
              caption="Dall-E 3 only supports these resolution for now."
            />
          </VerticalRhythm>
        </Details>
        <HorizontalRhythm gap="base">
          <Button type="submit" buttonType="secondary" disabled={!isDirty || isSubmitting}>
            Save
          </Button>
          <Button
            type="button"
            buttonType="primary"
            onClick={() => trigger()}
            disabled={!isDirty || isSubmitting}
          >
            Test
          </Button>
        </HorizontalRhythm>
      </VerticalRhythm>
    </form>
  );
};

export default Settings;
