import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconcilerModule, {
  Button, DynamicTable, Heading, Inline, Link, LoadingButton, Lozenge, SectionMessage, Stack, Strong, Text, Textfield, Toggle,
} from '@forge/react';
import { call, Loading, ErrorBox, Muted, Card } from './common.jsx';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

/** "jira:LVG,LVG2;confluence:LVG" → "the Jira projects LVG and LVG2 and the Confluence space LVG". */
function scopeWords(raw) {
  const list = (keys) => (keys.length > 1 ? `${keys.slice(0, -1).join(', ')} and ${keys[keys.length - 1]}` : keys[0]);
  const parts = String(raw)
    .split(';')
    .map((p) => p.split(':'))
    .filter(([product, keys]) => product && keys)
    .map(([product, keys]) => {
      const k = keys.split(',').map((x) => x.trim()).filter(Boolean);
      // In Last Day "space" always means a Confluence space; Jira has projects (DECISIONS 18).
      const what = product.trim() === 'confluence' ? 'Confluence space' : 'Jira project';
      return `the ${what}${k.length > 1 ? 's' : ''} ${list(k)}`;
    });
  return parts.length ? parts.join(' and ') : String(raw);
}

const DONE_CHECK = {
  on: { label: 'On', appearance: 'success' },
  stale: { label: 'Broken', appearance: 'removed' },
  missing: { label: 'Not added', appearance: 'moved' },
  none: { label: 'No done step found', appearance: 'default' },
  unknown: { label: 'Unknown', appearance: 'default' },
};

function RequestTypes({ s, act, busy }) {
  const rows = (s.requestTypes || []).map((t) => {
    const dc = t.doneCheck ? DONE_CHECK[t.doneCheck.state] || DONE_CHECK.unknown : null;
    return {
      key: `${t.projectId}:${t.requestTypeId}`,
      cells: [
        { key: 'p', content: <Text>{t.projectName.includes(`(${t.projectKey})`) ? t.projectName : `${t.projectName} (${t.projectKey})`}</Text> },
        { key: 't', content: <Text>{t.name}</Text> },
        {
          key: 'w',
          content: (
            <Toggle
              label={`Watch ${t.name}`}
              isChecked={t.watched}
              isDisabled={busy}
              onChange={() => act('setWatched', { projectId: t.projectId, requestTypeId: t.requestTypeId, on: !t.watched })}
            />
          ),
        },
        {
          key: 'd',
          content:
            dc && (t.watched || ['on', 'stale'].includes(t.doneCheck.state)) ? (
              <Inline space="space.100" alignBlock="center">
                <Lozenge appearance={dc.appearance}>{dc.label}</Lozenge>
                {t.watched && ['missing', 'stale'].includes(t.doneCheck.state) ? (
                  <LoadingButton spacing="compact" isLoading={busy} onClick={() => act('addDoneCheck', { projectId: t.projectId, requestTypeId: t.requestTypeId })}>
                    {t.doneCheck.state === 'stale' ? 'Repair' : 'Add Done check'}
                  </LoadingButton>
                ) : null}
                {['on', 'stale'].includes(t.doneCheck.state) ? (
                  <LoadingButton spacing="compact" appearance="subtle" isLoading={busy} onClick={() => act('removeDoneCheck', { projectId: t.projectId, requestTypeId: t.requestTypeId })}>
                    Remove
                  </LoadingButton>
                ) : null}
              </Inline>
            ) : (
              <Muted>Watch it first</Muted>
            ),
        },
      ],
    };
  });
  return (
    <Card>
      <Stack space="space.150">
        <Heading as="h3" size="small">
          Offboarding requests
        </Heading>
        <Text>
          When one of these requests is raised, Last Day finds what the person owns and plans a new owner for each thing. Nothing changes until a Jira admin schedules the
          handover on the request.
        </Text>
        <DynamicTable
          head={{
            cells: [
              { key: 'p', content: 'Service project' },
              { key: 't', content: 'Request type' },
              { key: 'w', content: 'Watch' },
              { key: 'd', content: 'Done check' },
            ],
          }}
          rows={rows}
          emptyView="No offboarding request types found. Add an “Offboard an employee” request type to an HR service project."
        />
        <Muted>
          The Done check stops a request Last Day is tracking from being marked Done while anything the person owned still has no new owner. Other work items in the same
          workflow close as usual. Last Day adds it to the request type's workflow, on the transitions into Done, and takes it off again when you remove it or stop watching.
          Remove it before you uninstall Last Day: Jira keeps an app's check in the workflow after the app is gone, and then refuses those transitions. "Broken" means a check
          left by an earlier install; Repair or Remove fixes it.
        </Muted>
      </Stack>
    </Card>
  );
}

function RunTime({ s, act, busy }) {
  const [time, setTime] = useState(s.runTime || '17:30');
  return (
    <Card>
      <Stack space="space.150">
        <Heading as="h3" size="small">
          When handovers run
        </Heading>
        <Text>At this time on the person's last working day, in their own time zone (from their Atlassian profile).</Text>
        <Inline space="space.100" alignBlock="end">
          <Textfield label="Time" name="run-time" value={time} onChange={(e) => setTime(e.target.value)} width={120} />
          <Button isDisabled={busy || time === s.runTime} onClick={() => act('setRunTime', { time })}>
            Save
          </Button>
        </Inline>
      </Stack>
    </Card>
  );
}

function Recent({ s }) {
  if (!s.recent || !s.recent.length) return null;
  return (
    <Card>
      <Stack space="space.150">
        <Heading as="h3" size="small">
          Recent handovers
        </Heading>
        <DynamicTable
          head={{ cells: [{ key: 'r', content: 'Request' }, { key: 'p', content: 'Person' }, { key: 's', content: 'Status' }, { key: 'd', content: 'Last working day' }] }}
          rows={s.recent.map((r) => ({
            key: r.issueId,
            cells: [
              { key: 'r', content: <Link href={`/browse/${r.issueKey}`}>{r.issueKey}</Link> },
              { key: 'p', content: <Text>{r.leaver ? r.leaver.name : 'Not known yet'}</Text> },
              { key: 's', content: <Lozenge appearance={r.appearance}>{r.stateLabel}</Lozenge> },
              { key: 'd', content: <Text>{r.lastDay || ''}</Text> },
            ],
          }))}
        />
      </Stack>
    </Card>
  );
}

function App() {
  const [s, setS] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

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

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Text>
          Hands over what a leaver owns (project and component leads, shared filters and dashboards, Confluence pages and spaces, pending approvals) at the end of their
          last working day, checks each change, and keeps the offboarding request open until nothing is left.
        </Text>
      </Stack>
      <ErrorBox error={error} />
      {!s && !error ? <Loading text="Loading settings…" /> : null}
      {s ? (
        <>
          {s.demoScope ? (
            <SectionMessage appearance="warning" title="Demo scope">
              <Text>{`This development build only changes things in ${scopeWords(s.demoScope)}. Production builds work on the whole site.`}</Text>
            </SectionMessage>
          ) : null}
          <RequestTypes s={s} act={act} busy={busy} />
          <RunTime s={s} act={act} busy={busy} />
          <Recent s={s} />
          <SectionMessage appearance="information" title="Showing the panel">
            <Text>
              The <Strong>Ownership handover</Strong> panel appears on requests Last Day is tracking. On the first one, open the panel's ••• menu and choose Show for all
              work items, so everyone sees it without adding it.
            </Text>
          </SectionMessage>
        </>
      ) : null}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
