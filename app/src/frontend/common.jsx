import React from 'react';
import { invoke } from '@forge/bridge';
import { Box, SectionMessage, Spinner, Stack, Inline, Text, xcss } from '@forge/react';

/** Call a resolver; resolvers answer { error } for problems a person can act on. */
export async function call(name, payload) {
  let r;
  try {
    r = await invoke(name, payload);
  } catch (e) {
    throw new Error(String((e && e.message) || e).replace(/^.*?There was an error invoking the function - /, ''));
  }
  if (r && r.error) throw new Error(r.error);
  return r;
}

export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'They';

export const card = xcss({
  padding: 'space.150',
  borderRadius: 'border.radius.200',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
});

export const row = xcss({
  paddingBlock: 'space.100',
  borderBlockEndColor: 'color.border',
  borderBlockEndWidth: 'border.width',
  borderBlockEndStyle: 'solid',
});

export const Loading = ({ text = 'Loading…' }) => (
  <Inline space="space.100" alignBlock="center">
    <Spinner size="small" label={text} />
    <Text>{text}</Text>
  </Inline>
);

export const ErrorBox = ({ error, onRetry }) =>
  error ? (
    <SectionMessage appearance="error" title="Something went wrong">
      <Stack space="space.100">
        <Text>{error}</Text>
        {onRetry ? <Text>Refresh the page or try again.</Text> : null}
      </Stack>
    </SectionMessage>
  ) : null;

export const Muted = ({ children }) => (
  <Text size="small" color="color.text.subtle">
    {children}
  </Text>
);

export const Card = ({ children }) => <Box xcss={card}>{children}</Box>;
