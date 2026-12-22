import React from 'react';
import { invoke } from '@forge/bridge';
import { Button, SectionMessage, Spinner, Stack, Inline, Text, User, xcss } from '@forge/react';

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

export const row = xcss({
  paddingBlock: 'space.100',
  borderBottomColor: 'color.border',
  borderBottomWidth: '1px',
  borderBottomStyle: 'solid',
});

/** Space between a tab strip and what the tab shows. */
export const panelTop = xcss({ width: '100%', paddingBlockStart: 'space.150' });

export const Loading = ({ text = 'Loading…' }) => (
  <Inline space="space.100" alignBlock="center">
    <Spinner size="small" label={text} />
    <Text>{text}</Text>
  </Inline>
);

export const ErrorBox = ({ error, onRetry }) =>
  error ? (
    <SectionMessage appearance="error" title={onRetry ? 'Last Day could not load' : 'That did not work'}>
      <Text>{error}</Text>
      {onRetry ? (
        <Inline>
          <Button spacing="compact" onClick={onRetry}>
            Try again
          </Button>
        </Inline>
      ) : null}
    </SectionMessage>
  ) : null;

export const Muted = ({ children }) => (
  <Text size="small" color="color.text.subtle">
    {children}
  </Text>
);

/** A person as the rest of Jira shows them, with a quiet line underneath. */
export const Person = ({ accountId, children }) => (
  <Stack space="space.050">
    <User accountId={accountId} />
    {children ? <Muted>{children}</Muted> : null}
  </Stack>
);
