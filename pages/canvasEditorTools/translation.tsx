import { useEffect, useMemo, useState } from 'react';
import { Locale, bindVariables } from '@uniformdev/canvas';
import {
  VerticalRhythm,
  InputSelect,
  Button,
  LoadingIndicator,
  Callout,
  HorizontalRhythm,
} from '@uniformdev/design-system';
import { useMeshLocation } from '@uniformdev/mesh-sdk-react';

import { TranslationPayload, collectTranslationPayload } from '@uniformdev/tms-sdk';

import { APIError } from 'openai/error';
import OpenAI from 'openai';
import { trimJsonMessages } from '../../utils/messagesPostProcessing';
import { ApplyTranslationRequestPayload, CalloutMessage, OpenAISettings, SelectOption } from '../../types';
import { validateSettings, transformSettings } from '../../utils/settings';

export const SideRail = () => {
  const { value, metadata } = useMeshLocation<'canvasEditorTools'>();
  const [sourceLocale, setSourceLocale] = useState<string | undefined>();
  const [targetLocale, setTargetLocale] = useState<string | undefined>();

  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<CalloutMessage | undefined>();

  const settings = metadata.settings as OpenAISettings;

  const validatedSettings = transformSettings(settings);
  const entityLocales = value?.rootEntity?._locales;

  const sourceLocalesOptions = useMemo<SelectOption[]>(() => {
    if (!entityLocales?.length) {
      return [];
    }

    return entityLocales
      .map((locale) => metadata.locales.find((x) => x.locale === locale))
      .filter((x): x is Locale => !!x)
      .map((x) => ({ label: x.displayName, value: x.locale }));
  }, [metadata.locales, entityLocales]);

  const targetLocalesOptions = useMemo<SelectOption[]>(() => {
    if (!entityLocales?.length) {
      return [];
    }

    return entityLocales
      .map((locale) => metadata.locales.find((x) => x.locale === locale))
      .filter((x): x is Locale => !!x && x.locale !== sourceLocale)
      .map((x) => ({ label: x.displayName, value: x.locale }));
  }, [metadata.locales, entityLocales, sourceLocale]);

  // preselect source locale if only 1 available
  useEffect(() => {
    if (!sourceLocale && sourceLocalesOptions.length === 1) {
      const locale = sourceLocalesOptions[0].value;
      setSourceLocale(locale);
    }
    // we only want to run this effect on initial render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildPrompt = (translationPayload: TranslationPayload | undefined): string => {
    if (!sourceLocale || !targetLocale || !translationPayload) {
      return '';
    }

    const bindResult = bindVariables({
      variables: {
        sourceLocale: sourceLocale,
        targetLocale: targetLocale,
        payload: JSON.stringify(translationPayload),
      },
      value: validatedSettings.tmsPrompt,
    });

    return bindResult.result as string;
  };

  const handleTranslate = async () => {
    if (!sourceLocale || !targetLocale) {
      return;
    }

    setMessage(undefined);

    const { payload: translationPayload } = collectTranslationPayload({
      uniformProjectId: metadata.projectId,
      uniformSourceLocale: sourceLocale,
      uniformTargetLocale: targetLocale,
      uniformReleaseId: metadata.releaseId,
      targetLang: targetLocale,
      entity: value.rootEntity,
      entityType: value.entityType,
    });

    // eslint-disable-next-line no-console
    console.log('translationPayload', translationPayload);

    const hasContentToTranslate = translationPayload
      ? Object.keys(translationPayload.components).length > 0
      : false;

    if (!hasContentToTranslate) {
      setMessage({ type: 'info', text: 'Nothing to translate' });
      return;
    }

    const prompt = buildPrompt(translationPayload);
    if (!prompt) {
      return;
    }

    setLoading(true);
    setMessage(undefined);

    try {
      let resultPayload: TranslationPayload | undefined = undefined;

      // try generate correct format few times, just in case
      for (let i = 0; i < 5; i++) {
        const { payload } = await callOpenAIApi({
          organization: validatedSettings.organization,
          token: validatedSettings.token,
          prompt: prompt,
          model: validatedSettings.tmsModel,
          timeout: validatedSettings.timeout,
        });

        if (payload) {
          resultPayload = payload;
          break;
        }
      }

      if (resultPayload) {
        const applied = await callApplyTranslation({
          webhookUrl: validatedSettings.tmsWebhookUrl,
          translationPayload: resultPayload,
        });

        if (applied) {
          setMessage({ type: 'success', text: 'Translation has been applied' });
        } else {
          setMessage({ type: 'caution', text: 'Could not apply translation' });
        }
      } else {
        setMessage({ type: 'caution', text: 'Something went wrong' });
      }
    } catch (err) {
      if (err instanceof Error) {
        // eslint-disable-next-line no-console
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  };

  const { isValid, error } = validateSettings(settings);
  if (!isValid) {
    return <Callout type="error">{error}</Callout>;
  }

  return (
    <VerticalRhythm>
      <InputSelect
        label="Source Locale"
        defaultOption="Select locale..."
        options={sourceLocalesOptions}
        value={sourceLocale ?? ''}
        onChange={(e) => {
          setSourceLocale(e.target.value);
          if (targetLocale === e.target.value) {
            setTargetLocale(undefined);
          }
        }}
      />
      <InputSelect
        label="Target Locale"
        defaultOption="Select locale..."
        options={targetLocalesOptions}
        value={targetLocale ?? ''}
        onChange={(e) => setTargetLocale(e.target.value)}
      />
      <HorizontalRhythm align="center">
        <Button
          type="button"
          buttonType="secondary"
          onClick={handleTranslate}
          disabled={!sourceLocale || !targetLocale || loading}
        >
          Translate
        </Button>
        {loading ? <LoadingIndicator /> : null}
      </HorizontalRhythm>
      {message ? (
        <Callout type={message.type} title={message.title} css={{ margin: 'var(--spacing-sm)' }}>
          {message.text}
        </Callout>
      ) : null}
    </VerticalRhythm>
  );
};

export default SideRail;

const isTranslationPayload = (payload: unknown): payload is TranslationPayload => {
  if (!(payload && typeof payload === 'object')) {
    return false;
  }

  if (!('metadata' in payload && typeof payload.metadata === 'object')) {
    return false;
  }

  if (!('components' in payload && typeof payload.components === 'object')) {
    return false;
  }

  return true;
};

const callOpenAIApi = async ({
  organization,
  token,
  prompt,
  model,
  timeout,
}: {
  organization: string;
  token: string;
  prompt: string;
  model: string;
  timeout: number;
}): Promise<{ payload?: TranslationPayload; apiError?: APIError }> => {
  const openai = new OpenAI({
    organization: organization,
    apiKey: token,
    dangerouslyAllowBrowser: true,
    timeout,
  });

  try {
    const jsonCompletion = await openai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'Your are an API endpoint and respond with only JSON in requested format.',
        },
        { role: 'user', content: prompt },
      ],
      model,
      response_format: {
        type: 'json_object',
      },
    });

    if (jsonCompletion?.choices[0]?.message.content) {
      let parsedApiResult: unknown = {};
      try {
        parsedApiResult = JSON.parse(jsonCompletion.choices[0].message.content);
      } catch (e) {
        // Sometimes the response is not a valid JSON, so we need to handle it by trimming any kind of garbage before and after json
        const trimmedMessage = trimJsonMessages(jsonCompletion.choices[0].message.content);
        parsedApiResult = JSON.parse(trimmedMessage);
      }

      // eslint-disable-next-line no-console
      console.log('parsedApiResult', parsedApiResult);

      if (isTranslationPayload(parsedApiResult)) {
        return { payload: parsedApiResult };
      }
    }
  } catch (err) {
    if (err instanceof APIError) {
      // eslint-disable-next-line no-console
      console.error(err);
      return { apiError: err };
    } else {
      throw err;
    }
  }

  return {};
};

const callApplyTranslation = async (payload: ApplyTranslationRequestPayload): Promise<boolean> => {
  try {
    const response = await fetch('/api/apply-translation', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {
        'content-type': 'application/json',
      },
    });
    return response.ok;
  } catch (err) {
    if (err instanceof Error) {
      // eslint-disable-next-line no-console
      console.error(err);
    }
    return false;
  }
};
