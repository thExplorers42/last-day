import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconcilerModule, {
  Box, Button, DynamicTable, EmptyState, Heading, Inline, Link, LoadingButton, Lozenge, Stack, Tab, TabList, TabPanel, Tabs, Text, Textfield, Toggle, User, xcss,
} from '@forge/react';
import { call, Loading, ErrorBox, Muted, panelTop } from './common.jsx';
import { Spot, useTour } from './tour.jsx';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const HANDOVERS = 0;
const SETTINGS = 1;

const TOUR = [
  { id: 'watch', tab: SETTINGS, title: 'Choose what to watch', text: 'Turn on Watch for your offboarding request type. Each new request then gets a handover plan. Nothing changes until an admin schedules it.' },
  { id: 'check', tab: SETTINGS, title: 'Add the Done check', text: 'It keeps an offboarding request open until everything has a new owner. Other requests in the workflow close as usual.' },
  { id: 'time', tab: SETTINGS, title: 'Set the run time', text: "Handovers run at this time on the last working day, in the leaver's own time zone." },
  { id: 'list', tab: HANDOVERS, title: 'Keep track here', text: 'Open a request to see its plan. If the Ownership handover panel is hidden, choose Show for all work items in its ••• menu.' },
];

const DONE_CHECK = {
  on: { label: 'On', appearance: 'success' },
  stale: { label: 'Broken', appearance: 'removed' },
  missing: { label: 'Off', appearance: 'default' },
  none: { label: 'No done step', appearance: 'moved' },
  unknown: { label: 'Unknown', appearance: 'default' },
};

const stat = xcss({ padding: 'space.200', width: '180px', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid', borderRadius: '8px' });
const Stat = ({ n, label }) => (
  <Box xcss={stat}>
    <Stack space="space.050">
      <Heading size="large" as="h3">
        {String(n)}
      </Heading>
      <Text color="color.text.subtle">{label}</Text>
    </Stack>
  </Box>
);

function Handovers({ s, watching, openSettings }) {
  if (!s.recent.length) {
    return watching ? (
      <EmptyState header="No handovers yet" description="When someone raises a watched offboarding request, its handover appears here." />
    ) : (
      <EmptyState
        header="Choose an offboarding request type"
        description="Last Day plans a handover for each request of the types you watch."
        primaryAction={
          <Button appearance="primary" onClick={openSettings}>
            Open settings
          </Button>
        }
      />
    );
  }
  return (
    <Stack space="space.300">
      <Inline space="space.200" shouldWrap rowSpace="space.200">
        <Stat n={s.overview.needsAdmin} label="Need an admin" />
        <Stat n={s.overview.scheduled} label="Scheduled" />
        <Stat n={s.overview.done} label="Done" />
      </Inline>
      <DynamicTable
        label="Handovers"
        rowsPerPage={s.recent.length > 10 ? 10 : undefined}
        head={{
          cells: [
            { key: 'r', content: 'Request' },
            { key: 'p', content: 'Leaving' },
            { key: 's', content: 'Status' },
            { key: 'd', content: 'Last working day' },
            { key: 'w', content: 'Runs' },
          ],
        }}
        rows={s.recent.map((r) => ({
          key: r.issueId,
          cells: [
            { key: 'r', content: <Link href={`/browse/${r.issueKey}`}>{r.issueKey}</Link> },
            { key: 'p', content: r.leaver ? <User accountId={r.leaver.accountId} /> : <Text>Not chosen</Text> },
            { key: 's', content: <Lozenge appearance={r.appearance}>{r.stateLabel}</Lozenge> },
            { key: 'd', content: <Text>{r.lastDayText || 'Not set'}</Text> },
            { key: 'w', content: <Text>{r.runText || '–'}</Text> },
          ],
        }))}
      />
    </Stack>
  );
}

function RequestTypes({ s, act, busy }) {
  const rows = (s.requestTypes || []).map((t) => {
    const dc = t.doneCheck ? DONE_CHECK[t.doneCheck.state] || DONE_CHECK.unknown : null;
    const target = { projectId: t.projectId, requestTypeId: t.requestTypeId };
    return {
      key: `${t.projectId}:${t.requestTypeId}`,
      cells: [
        { key: 'p', content: <Text>{t.projectName.includes(`(${t.projectKey})`) ? t.projectName : `${t.projectName} (${t.projectKey})`}</Text> },
        { key: 't', content: <Text>{t.name}</Text> },
        {
          key: 'w',
          content: <Toggle label={`Watch ${t.name}`} isChecked={t.watched} isDisabled={busy} onChange={() => act('setWatched', { ...target, on: !t.watched })} />,
        },
        {
          key: 'd',
          content:
            dc && (t.watched || ['on', 'stale'].includes(t.doneCheck.state)) ? (
              <Inline space="space.100" alignBlock="center">
                <Lozenge appearance={dc.appearance}>{dc.label}</Lozenge>
                {t.watched && ['missing', 'stale'].includes(t.doneCheck.state) ? (
                  <LoadingButton spacing="compact" isLoading={busy} onClick={() => act('addDoneCheck', target)}>
                    {t.doneCheck.state === 'stale' ? 'Repair' : 'Add Done check'}
                  </LoadingButton>
                ) : null}
                {['on', 'stale'].includes(t.doneCheck.state) ? (
                  <LoadingButton spacing="compact" appearance="subtle" isLoading={busy} onClick={() => act('removeDoneCheck', target)}>
                    Remove
                  </LoadingButton>
                ) : null}
              </Inline>
            ) : (
              <Text>–</Text>
            ),
        },
      ],
    };
  });
  return (
    <Stack space="space.100">
      <Heading as="h3" size="small">
        Offboarding requests
      </Heading>
      <DynamicTable
        label="Offboarding requests"
        head={{
          cells: [
            { key: 'p', content: 'Service project' },
            { key: 't', content: 'Request type' },
            { key: 'w', content: 'Watch' },
            { key: 'd', content: 'Done check' },
          ],
        }}
        rows={rows}
        emptyView={<EmptyState header="No offboarding request types" description="Add an “Offboard an employee” request type to a service project, then refresh this page." />}
      />
      <Muted>Remove the Done check before uninstalling Last Day.</Muted>
    </Stack>
  );
}

function RunTime({ s, act, busy }) {
  const [time, setTime] = useState(s.runTime || '17:30');
  return (
    <Stack space="space.100">
      <Heading as="h3" size="small">
        Run time
      </Heading>
      <Muted>On the last working day, in the leaver's time zone.</Muted>
      <Inline space="space.100" alignBlock="center">
        <Textfield aria-label="Run time" name="run-time" value={time} onChange={(e) => setTime(e.target.value)} width={120} />
        <Button isDisabled={busy || time === s.runTime} onClick={() => act('setRunTime', { time })}>
          Save
        </Button>
      </Inline>
    </Stack>
  );
}

function App() {
  const [s, setS] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState(null);

  const load = useCallback(async () => {
    try {
      setS(await call('adminStatus'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (name, payload) => {
    setBusy(true);
    try {
      setS(await call(name, payload));
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const tour = useTour('admin', TOUR, Boolean(s));
  const watching = Boolean(s && s.requestTypes.some((t) => t.watched));
  // A site that watches nothing starts on Settings; the tour opens the tab each step is about.
  const tab = tour.step ? tour.step.tab : picked !== null ? picked : watching || (s && s.recent.length) ? HANDOVERS : SETTINGS;

  if (!s) return error ? <ErrorBox error={error} /> : <Loading />;
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Text color="color.text.subtle">Ownership handovers for people who are leaving</Text>
        <Button appearance="subtle" onClick={tour.start}>
          Take the tour
        </Button>
      </Inline>
      <ErrorBox error={error} />
      <Tabs
        id="last-day-admin"
        selected={tab}
        onChange={(n) => {
          tour.end();
          setPicked(n);
        }}
      >
        <TabList>
          <Tab>Handovers</Tab>
          <Tab>Settings</Tab>
        </TabList>
        <TabPanel>
          <Box xcss={panelTop}>
            <Spot tour={tour} ids={['list']}>
              <Handovers s={s} watching={watching} openSettings={() => setPicked(SETTINGS)} />
            </Spot>
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={panelTop}>
          <Stack space="space.400">
            <Spot tour={tour} ids={['watch', 'check']}>
              <RequestTypes s={s} act={act} busy={busy} />
            </Spot>
            <Spot tour={tour} ids={['time']}>
              <RunTime s={s} act={act} busy={busy} />
            </Spot>
          </Stack>
          </Box>
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
