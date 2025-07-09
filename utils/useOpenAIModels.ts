import { useEffect, useState } from 'react';
import { Model } from 'openai/resources';
import { ValidatedSettings } from '../types';
import OpenAI from 'openai';
import { OpenAIError } from 'openai/error';
import { OpenAISettings } from '../types';
import { Timeout } from '../constants';

export const useOpenAIModels = (settings: ValidatedSettings) => {
  const [models, setModels] = useState<Model[]>([]);
  const [error, setError] = useState<OpenAIError>();

  useEffect(() => {
    if (!settings.organization || !settings.token) return;

    getModels({ organization: settings.organization, token: settings.token })
      .then((models) => {
        setModels(models);
      })
      .catch((err) => {
        setError(err as OpenAIError);
      });
  }, [settings.organization, settings.token]);

  return { models, error };
};

export const getModels = async (openAISettings: OpenAISettings | ValidatedSettings) => {
  const { organization, token } = openAISettings;

  const openai = new OpenAI({
    organization: organization,
    apiKey: token,
    dangerouslyAllowBrowser: true,
    timeout: Timeout,
  });

  const resp = await openai.models.list();

  // /v1/chat/completions
  // gpt-4 and dated model releases, gpt-4-1106-preview, gpt-4-vision-preview, gpt-4-32k and dated model releases,
  // gpt-3.5-turbo and dated model releases, gpt-3.5-turbo-16k and dated model releases, fine-tuned versions of gpt-3.5-turbo
  return resp.data.filter(
    (model) =>
      (model.id.startsWith('gpt-3.5-turbo') && !model.id.startsWith('gpt-3.5-turbo-instruct')) ||
      model.id.startsWith('gpt-4')
  );
};
