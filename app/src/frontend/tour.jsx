// The first-run tour: an inline card next to the part it explains, with that part outlined.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonGroup, Inline, Stack, Strong, Text, xcss } from '@forge/react';
import { call } from './common.jsx';

const plain = xcss({ width: '100%' });
const outlined = xcss({
  width: '100%',
  padding: 'space.100',
  borderColor: 'color.border.discovery',
  borderWidth: 'border.width.outline',
  borderStyle: 'solid',
  borderRadius: 'border.radius.200',
});
const cardStyle = xcss({
  marginBlockStart: 'space.100',
  padding: 'space.200',
  backgroundColor: 'color.background.discovery',
  borderRadius: 'border.radius.200',
});
const dot = xcss({ width: '8px', height: '8px', borderRadius: 'border.radius.circle', backgroundColor: 'color.background.neutral' });
const dotOn = xcss({ width: '8px', height: '8px', borderRadius: 'border.radius.circle', backgroundColor: 'color.background.discovery.bold' });

/** Opens by itself the first time a person sees this screen; the backend remembers that per account. */
export function useTour(which, steps, ready) {
  const [at, setAt] = useState(null);
  const asked = useRef(false);
  useEffect(() => {
    if (!ready || asked.current) return;
    asked.current = true;
    call('openTour', { which })
      .then((r) => r && r.show && setAt(0))
      .catch(() => {});
  }, [ready, which]);
  const start = useCallback(() => setAt(0), []);
  const step = at !== null && ready ? steps[at] || null : null;
  return { step, at, total: steps.length, start, go: setAt, end: () => setAt(null) };
}

/** Wraps a part of the screen. The wrapper never changes shape, so what is inside is not remounted. */
export function Spot({ tour, ids, children }) {
  const { step, at, total } = tour;
  const on = Boolean(step && ids.includes(step.id));
  const last = at === total - 1;
  return (
    <Box xcss={plain}>
      <Box xcss={on ? outlined : plain}>{children}</Box>
      {on ? (
        <Box xcss={cardStyle}>
          <Stack space="space.150">
            <Stack space="space.050">
              <Text>
                <Strong>{step.title}</Strong>
              </Text>
              <Text>{step.text}</Text>
            </Stack>
            <Inline spread="space-between" alignBlock="center">
              <Inline space="space.075" alignBlock="center">
                {Array.from({ length: total }, (_, n) => (
                  <Box key={n} xcss={n === at ? dotOn : dot} />
                ))}
              </Inline>
              <ButtonGroup>
                {last ? null : (
                  <Button appearance="subtle" spacing="compact" onClick={tour.end}>
                    Skip
                  </Button>
                )}
                {at > 0 ? (
                  <Button spacing="compact" onClick={() => tour.go(at - 1)}>
                    Back
                  </Button>
                ) : null}
                <Button appearance="primary" spacing="compact" onClick={() => (last ? tour.end() : tour.go(at + 1))}>
                  {last ? 'Done' : 'Next'}
                </Button>
              </ButtonGroup>
            </Inline>
          </Stack>
        </Box>
      ) : null}
    </Box>
  );
}
