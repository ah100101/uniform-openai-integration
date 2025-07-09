import { trimJsonMessages } from '../messagesPostProcessing';

describe('trimJsonMessages', () => {
  it('should trim json messages even if there is no extra stuff', () => {
    const message = `{
      "data": {
        "text": "hello"
      }
    }`;
    const result = trimJsonMessages(message);
    expect(result).toEqual(`{
      "data": {
        "text": "hello"
      }
    }`);
  });

  it('should trim json messages out of some extra markup from openai', () => {
    const message = `\`\`\`json
    {
      "data": {
        "text": "hello"
      }
    }
    \`\`\``;
    const result = trimJsonMessages(message);
    expect(result).toEqual(`{
      "data": {
        "text": "hello"
      }
    }`);
  });

  it('should trim json messages out of some extra markup from openai. Only prefix', () => {
    const message = `\`\`\`json
    {
      "data": {
        "text": "hello"
      }
    }`;
    const result = trimJsonMessages(message);
    expect(result).toEqual(`{
      "data": {
        "text": "hello"
      }
    }`);
  });
  it('should trim json messages out of some extra markup from openai. Only suffix', () => {
    const message = `{
      "data": {
        "text": "hello"
      }
    }
    \`\`\``;
    const result = trimJsonMessages(message);
    expect(result).toEqual(`{
      "data": {
        "text": "hello"
      }
    }`);
  });
  it('should trim json messages out of some extra markup from openai. Root array', () => {
    const message = `\`\`\`json
    [
      {
        "text": "hello1"
      },
      {
        "text": "hello2"
      }
    ]
    \`\`\``;
    const result = trimJsonMessages(message);
    expect(result).toEqual(`[
      {
        "text": "hello1"
      },
      {
        "text": "hello2"
      }
    ]`);
  });
});
