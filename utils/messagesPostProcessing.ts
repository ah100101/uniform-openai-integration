export const trimJsonMessages = (message: string) => {
  const hasRootObject =
    message.indexOf('{') !== -1 &&
    message.indexOf('}') !== -1 &&
    (message.indexOf('[') === -1 || message.indexOf('{') < message.indexOf('['));
  const hasRootArray = !hasRootObject && message.indexOf('[') !== -1 && message.indexOf(']') !== -1;

  if (hasRootObject) {
    return message.substring(message.indexOf('{'), message.lastIndexOf('}') + 1);
  } else if (hasRootArray) {
    return message.substring(message.indexOf('['), message.lastIndexOf(']') + 1);
  } else {
    return message;
  }
};
