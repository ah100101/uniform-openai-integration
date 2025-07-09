import { InputSelectProps } from '@uniformdev/design-system';
import { ImageResolutions } from './types';

export const Timeout = 60_000; // 1 minute
export const DALL_E_3_MODEL_ID = 'dall-e-3';
export const DEFAULT_CHAT_GPT_MODEL = 'gpt-3.5-turbo';

export const countOfImagesOptions: InputSelectProps['options'] = [
  {
    label: '1',
  },
  {
    label: '2',
  },
  {
    label: '3',
  },
  {
    label: '4',
  },
  {
    label: '5',
  },
  {
    label: '6',
  },
  {
    label: '7',
  },
  {
    label: '8',
  },
];

export const imageResolutionsPerModel: Record<string, { label: ImageResolutions }[]> = {
  [DALL_E_3_MODEL_ID]: [{ label: '1024x1024' }, { label: '1024x1792' }, { label: '1792x1024' }],
};

export const DEFAULT_TMS_PROMPT = `Translate the given JSON document from \${sourceLocale} locale into \${targetLocale} locale: \${payload}. Do not change the original JSON schema. Translate only 'locales.target' properties with 'string' type. Respond only with the translated JSON text, say nothing else.`;
export const DEFAULT_TMS_MODEL = 'gpt-4o-mini';
