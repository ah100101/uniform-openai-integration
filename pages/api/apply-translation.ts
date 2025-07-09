import { NextApiRequest, NextApiResponse } from 'next';
import { ApplyTranslationRequestPayload, TranslationRequestPayload } from '../../types';

export default async (req: NextApiRequest, res: NextApiResponse) => {
  const payload = req.body as ApplyTranslationRequestPayload;

  const webhookUrl = payload.webhookUrl;
  const translationPayload = payload.translationPayload;

  if (!webhookUrl || !translationPayload) {
    // eslint-disable-next-line no-console
    console.error('invalid payload');

    res.status(500).json({ done: false });
    return;
  }

  const body: TranslationRequestPayload = {
    translationPayload,
  };

  const response = await fetch(webhookUrl, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: {
      'content-type': 'application/json',
    },
  });

  res.status(response.status).json({ done: true });
};
