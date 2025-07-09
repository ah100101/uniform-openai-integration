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
  VariablesProvider,
  MeshDataVariableDefinition,
  InputVariables,
} from '@uniformdev/mesh-sdk-react';
import { HorizontalRhythm, VerticalRhythm, ErrorMessage } from '@uniformdev/design-system';
import { useForm, Validate } from 'react-hook-form';

import { OpenAISettings } from '../types';
import { getModels } from '../utils/useOpenAIModels';
import { DEFAULT_TMS_MODEL, DEFAULT_TMS_PROMPT } from '../constants';

const Settings = () => {
  const { value, setValue } = useMeshLocation<'settings', OpenAISettings>();
  const [models, setModels] = useState<Model[]>([]);
  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue: formSetValue,
    formState: { errors, isDirty, isSubmitting, isSubmitSuccessful, isValid },
  } = useForm<OpenAISettings>({
    mode: 'onSubmit',
    defaultValues: { tmsPrompt: DEFAULT_TMS_PROMPT, ...value },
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
            {...register('tmsModel')}
            defaultOption={`Use default - ${DEFAULT_TMS_MODEL}`}
            options={models.map((model) => ({ label: model.id }))}
            label="TMS Open AI model"
          />
        )}
        <Input
          {...register('timeout')}
          type="number"
          label="Open AI API timeout (in miliseconds)"
          defaultValue="60000"
        />
        <VariablesProvider value={TMS_PROMPT_VARIABLES} readOnly={true}>
          <InputVariables
            label="TMS Prompt"
            value={watch('tmsPrompt')}
            onChange={(value) =>
              formSetValue('tmsPrompt', value, {
                shouldDirty: true,
              })
            }
            disableInlineMenu={true}
          />
        </VariablesProvider>
        <Input
          {...register('tmsWebhookUrl', { required: 'TMS webhook url is required' })}
          label="TMS Webhook URL"
          placeholder="https://domain.com/webhook"
        />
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

const TMS_PROMPT_VARIABLES: Record<string, MeshDataVariableDefinition> = {
  sourceLocale: {
    type: 'text',
    displayName: 'Source Locale',
    default: '',
    system: true,
  },
  targetLocale: {
    type: 'text',
    displayName: 'Target Locale',
    default: '',
    system: true,
  },
  payload: {
    type: 'text',
    displayName: 'Translation Payload',
    default: '',
    system: true,
  },
};
