import { css } from '@emotion/react';

export const ResultWrapper = css`
  background: var(--gray-50);
  border: 1px solid var(--gray-300);
  border-radius: var(--rounded-base);
  position: relative;
  transition: background-color var(--duration-fast) var(--timing-ease-out);
`;

export const ResultButtons = css`
  display: flex;
  justify-content: space-between;
  padding: var(--spacing-sm);
  border-top: 1px solid var(--gray-300);
`;

export const ParagraphMultiline = css`
  white-space: pre-wrap;
  overflow-y: scroll;
  max-height: 15rem;
`;

export const ImageResultWrapper = css`
  position: relative;

  label {
    position: absolute;
    top: var(--spacing-base);
    left: var(--spacing-base);
    z-index: var(--z-10);
    margin: 0;
    pointer-events: none;
  }
`;

export const ImageWrapper = css`
  position: relative;
  display: inline-flex;
  flex-direction: column;
  background: var(--gray-50);
  max-width: 100%;
  max-height: 100%;
  height: 100%;
  width: 100%;

  & img {
    object-fit: contain;
    max-width: 100%;
    max-height: 100%;
    margin: 0 auto;
  }
`;

export const FullSizePreview = css`
  object-fit: contain;
  width: 100%;
  max-height: 100%;
`;

export const SelectedImage = css`
  outline: 2px solid var(--accent-dark);
`;

export const ImageResultsGrid = css`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-base);
`;

export const UnsafeImageWrapper = css`
  position: relative;
  color: var(--gray-400);
  background: var(--gray-50);
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: var(--spacing-sm);
`;
