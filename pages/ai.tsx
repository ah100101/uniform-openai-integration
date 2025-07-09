import {
  AIGenerateLocationMetadata,
  SetLocationValueDispatch,
  useMeshLocation,
  useUniformMeshSdk,
} from '@uniformdev/mesh-sdk-react';
import { APIError } from 'openai/error';
import { OpenAI } from 'openai';
import { ChatCompletionChunk } from 'openai/resources/chat/completions';
import { Stream } from 'openai/streaming';
import { ChangeEvent, useEffect, useState } from 'react';
import {
  Button,
  Icon,
  Paragraph,
  Textarea,
  LoadingIndicator,
  Callout,
  InputToggle,
  MediaCard,
  IconButton,
} from '@uniformdev/design-system';

import { OpenAISettings } from '../types';
import * as styles from '../styles/ai.styles';
import { trimJsonMessages } from '../utils/messagesPostProcessing';
import {
  validateSettings,
  transformSettingsWithPrompt,
  ValidatedSettingsWithPrompt,
  ImageResolution,
} from '../utils/settings';

const AIWrapper = () => {
  const { setValue, metadata, dialogContext } = useMeshLocation<'aiGenerate', string>();
  const settings = metadata.settings as OpenAISettings;

  if (dialogContext?.params) {
    const { previewImageUrl } = dialogContext.params as { previewImageUrl: string };
    return <img css={styles.FullSizePreview} alt={`Full size image preview`} src={previewImageUrl} />;
  }

  const { isValid, error } = validateSettings(settings);
  if (!isValid) {
    return <Callout type="error">{error}</Callout>;
  }

  if (!metadata.prompt) {
    return (
      <Callout type="error">
        The prompt text has not been provided. Please check the prompt configuration.
      </Callout>
    );
  }

  const validatedSettings = transformSettingsWithPrompt(settings, metadata.promptMetadata);

  return <AI settings={validatedSettings} metadata={metadata} setValue={setValue} />;
};

const generateText = async (
  openai: OpenAI,
  prompt: string,
  model: string,
  setResult: (result: string) => void,
  setError: (error: APIError) => void
) => {
  let chatCompletion: Stream<ChatCompletionChunk> | undefined;

  try {
    chatCompletion = await openai.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model,
      stream: true,
    });
  } catch (err) {
    if (err instanceof APIError) {
      // eslint-disable-next-line no-console
      console.error(err);
      setError(err);
      return;
    }
    throw err;
  }

  if (chatCompletion) {
    setResult('');
    let streamingResult = '';

    for await (const chunk of chatCompletion) {
      try {
        const content = chunk.choices[0]?.delta?.content || '';
        const newResult = streamingResult + content;
        setResult(newResult);
        streamingResult = newResult;
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error(error);
        setError(error);
      }
    }

    return streamingResult.trim();
  }
};

const generateImage = async (
  openai: OpenAI,
  prompt: string,
  model: string,
  resolution: ImageResolution,
  countOfImages: number,
  setImageResults: React.Dispatch<React.SetStateAction<OpenAI.ImagesResponse[]>>,
  setError: (error: APIError) => void
) => {
  const imagesPromises: Promise<void>[] = [];
  setImageResults([]);

  // For now Dall-E 3 only supports single image generation
  // @see https://cookbook.openai.com/articles/what_is_new_with_dalle_3#other-parameters
  for (let i = 0; i < countOfImages; i++) {
    const promise = openai.images
      .generate({
        model,
        prompt,
        size: resolution,
        response_format: 'b64_json',
      })
      .then((resp) => {
        setImageResults((prev: OpenAI.ImagesResponse[]) => [...prev, resp]);
      })
      .catch((err) => {
        if (err instanceof APIError && err.code === 'content_policy_violation') {
          setImageResults((prev: OpenAI.ImagesResponse[]) => [...prev, removedForSafetyImageResponse]);
        } else {
          setError(err);
        }
      });
    imagesPromises.push(promise);
  }

  await Promise.all(imagesPromises);
};

const generateJSON = async (
  openai: OpenAI,
  prompt: string,
  model: string,
  setResult: (result: string) => void,
  setError: (error: APIError) => void
) => {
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
    });

    if (jsonCompletion?.choices[0]?.message.content) {
      let parsedValues: any = {};
      try {
        parsedValues = JSON.parse(jsonCompletion.choices[0].message.content);
      } catch (e) {
        const trimmedMessage = trimJsonMessages(jsonCompletion.choices[0].message.content);
        parsedValues = JSON.parse(trimmedMessage);
      }
      setResult(JSON.stringify(parsedValues));
      return JSON.stringify(parsedValues);
    }
  } catch (err) {
    if (err instanceof APIError) {
      // eslint-disable-next-line no-console
      console.error(err);
      setError(err);
    } else {
      throw err;
    }
  }
};

const AI = ({
  settings,
  metadata,
  setValue,
}: {
  settings: ValidatedSettingsWithPrompt;
  metadata: AIGenerateLocationMetadata;
  setValue: SetLocationValueDispatch<string, string>;
}) => {
  const [result, setResult] = useState<string | null>();
  const [editResult, setEditResult] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<APIError>();
  const [imageResults, setImageResults] = useState<OpenAI.ImagesResponse[]>([]);
  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const sdk = useUniformMeshSdk();

  const isTextGeneration = metadata.promptOutputType === 'text';
  const isImageGeneration = metadata.promptOutputType === 'image';
  const isJSONGeneration = metadata.promptOutputType === 'json';

  const generate = async () => {
    setLoading(true);
    setError(undefined);

    const openai = new OpenAI({
      organization: settings.organization,
      apiKey: settings.token,
      dangerouslyAllowBrowser: true,
      timeout: settings.timeout,
    });

    try {
      let generatedValue: string | undefined;

      if (isTextGeneration) {
        generatedValue = await generateText(openai, metadata.prompt, settings.model, setResult, setError);
      } else if (isImageGeneration) {
        await generateImage(
          openai,
          metadata.prompt,
          settings.imageGenerationModel,
          settings.imageResolution,
          settings.countOfImages,
          setImageResults,
          setError
        );
      } else if (isJSONGeneration) {
        generatedValue = await generateJSON(openai, metadata.prompt, settings.model, setResult, setError);
      }

      if (generatedValue) {
        setValue(() => ({ newValue: generatedValue! }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generate();
    // initial generation on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResultChange = async (e: ChangeEvent<HTMLTextAreaElement>) => {
    setResult(e.target.value);
    await setValue(() => ({ newValue: e.target.value ?? '' }));
  };

  const handleEditResult = async () => {
    setEditResult(!editResult);
  };

  const handleCancelEditResult = async () => {
    setEditResult(!editResult);
  };

  const handleReGenerate = async () => {
    setResult('');
    await generate();
  };

  return (
    <div css={styles.ResultWrapper}>
      {error ? (
        <Callout type="error" css={{ margin: 'var(--spacing-sm)' }}>
          {error.message}
        </Callout>
      ) : null}
      {editResult ? (
        <div style={{ padding: 'var(--spacing-sm)' }}>
          <Textarea
            name="result"
            showLabel={false}
            value={result || ''}
            onChange={handleResultChange}
            className="container-with-bottom-margin"
            rows={5}
          />
        </div>
      ) : isTextGeneration ? (
        <div style={{ padding: 'var(--spacing-sm)' }}>
          <Paragraph css={styles.ParagraphMultiline}>{result}</Paragraph>
          {loading && <LoadingIndicator size="sm" />}
        </div>
      ) : loading ? (
        <div style={{ padding: 'var(--spacing-base)', textAlign: 'center' }}>
          <LoadingIndicator />
        </div>
      ) : isImageGeneration ? (
        <div style={{ padding: 'var(--spacing-base)' }}>
          <div css={styles.ImageResultsGrid}>
            {imageResults.map((imageOption, index) => {
              const title = `Generated image #${index + 1}`;
              const url = `data:image/png;base64, ${imageOption.data[0].b64_json ?? ''}`;
              const coverImage = (
                <span css={styles.ImageWrapper}>
                  <img alt={title} src={url} />
                </span>
              );

              if (!imageOption.data[0].b64_json) {
                return <RemovedForSafetyImage key={index} index={index} />;
              }

              return (
                <div css={styles.ImageResultWrapper} key={index}>
                  <InputToggle type="radio" label="" name="selectedImage" checked={selectedImage === index} />
                  <MediaCard
                    title={`Option ${index + 1}`}
                    sideSection={
                      <IconButton
                        buttonType="ghostUnimportant"
                        onClick={() => {
                          const [imageWidth] = settings.imageResolution.split('x');
                          sdk.openCurrentLocationDialog({
                            options: {
                              params: {
                                previewImageUrl: url,
                              },
                              maxWidth: `clamp(280px, calc(${imageWidth}px +  2 * var(--spacing-2xl)), 80vw)`,
                            },
                          });
                        }}
                      >
                        <Icon icon="maximize" size={16} iconColor="currentColor" />
                      </IconButton>
                    }
                    css={selectedImage === index ? styles.SelectedImage : undefined}
                    cover={coverImage}
                    onClick={async () => {
                      setSelectedImage(index);
                      await setValue(() => ({ newValue: url }));
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : isJSONGeneration ? null : null}

      <div css={styles.ResultButtons}>
        <Button
          type="button"
          onClick={handleReGenerate}
          buttonType="accent-alt-dark-outline"
          disabled={loading}
        >
          <Icon icon={'magic-wand'} iconColor="accent" size={16} />
          Regenerate
        </Button>
        {isTextGeneration && (
          <>
            {editResult ? (
              <Button type="button" onClick={handleCancelEditResult} buttonType="ghostDestructive">
                cancel
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleEditResult}
                buttonType="ghostDestructive"
                style={{ color: 'var(--gray-500)' }}
                disabled={loading}
              >
                <Icon icon={'pen'} iconColor="gray" size={16} />
                edit
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const removedForSafetyImageResponse: OpenAI.ImagesResponse = {
  created: 0,
  data: [{ b64_json: undefined }],
};

const RemovedForSafetyImage = ({ index }: { index: number }) => (
  <div css={styles.ImageResultWrapper}>
    <MediaCard
      title={`Option ${index + 1}`}
      disabled
      cover={
        <div css={styles.UnsafeImageWrapper}>
          <Icon icon="unavailable" iconColor="currentColor" size={40} />
          <Paragraph>Image was removed for safety and is not available</Paragraph>
        </div>
      }
    />
  </div>
);

export default AIWrapper;
