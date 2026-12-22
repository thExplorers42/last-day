import React, { useCallback, useEffect, useRef, useState } from 'react';
import { events } from '@forge/bridge';
import ForgeReconcilerModule, {
  Box, Button, ButtonGroup, Checkbox, DynamicTable, EmptyState, Frame, Inline, Link, LoadingButton, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle,
  ModalTransition, ProgressBar, ProgressTracker, SectionMessage, Spinner, Stack, Strong, Tab, TabList, TabPanel, Tabs, Text, User, UserPicker, xcss,
} from '@forge/react';
import { call, Loading, ErrorBox, Muted, Person, panelTop, row } from './common.jsx';
import { Spot, useTour } from './tour.jsx';
import { MANUAL, NEEDS, OTHERS, canRunNow, firstName, headline, mapData, mapHeight, openWorkLine, plural, primaryAction, stepsFor, tableItems } from './model.js';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const STATUS = {
  'needs-owner': { label: 'Needs a new owner', appearance: 'moved' },
  failed: { label: 'Not changed', appearance: 'removed' },
  gone: { label: 'No longer theirs', appearance: 'default' },
};

const BUSY = new Set(['preparing', 'running']);
const wide = xcss({ width: '100%' });
const PAGE = 10;

const TOUR_ADMIN = [
  { id: 'progress', title: 'Follow the handover', text: 'Five steps take this request from a plan to closed. The current one is highlighted.' },
  { id: 'map', title: 'See who takes over what', text: 'Each ribbon leads to a new owner. Select a name to see only what they take over.' },
  { id: 'action', title: 'Schedule it once', text: 'The handover runs at the end of the last working day. If that date changes, so does the run.' },
  { id: 'details', title: 'Adjust the details', text: 'Change any new owner, tick off the manual checks, and see everything that happened. The request can close when nothing is left.' },
];
const TOUR_VIEWER = [
  { id: 'progress', title: 'Follow the handover', text: 'Five steps take this request from a plan to closed. The current one is highlighted.' },
  { id: 'amount', title: 'See how much is done', text: 'The bar fills as things get a new owner and manual checks are ticked.' },
  { id: 'managed', title: 'Who runs it', text: 'Jira admins choose the new owners and schedule the handover. The request can close when nothing is left.' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "21 Dec, 07:28 UTC" (the panel cannot know the viewer's zone, so it says UTC). */
const stamp = (iso) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
};

/** The map is a Frame. If it has not answered after a few seconds, the same totals show as a list. */
function HandoverMap({ v, selected, onSelect }) {
  const data = mapData(v);
  const [ready, setReady] = useState(false);
  const [late, setLate] = useState(false);
  const latest = useRef(null);
  latest.current = { data, selected };
  const send = () => events.emit('lastday.map.data', latest.current).catch(() => {});
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const subs = [
      events.on('lastday.map.ready', () => {
        setReady(true);
        send();
      }),
      events.on('lastday.map.select', (p) => select.current((p && p.id) || null)),
    ];
    const t = setTimeout(() => setLate(true), 6000);
    return () => {
      clearTimeout(t);
      subs.forEach((s) => s.then((x) => x.unsubscribe()).catch(() => {}));
    };
  }, []);

  const key = JSON.stringify([data, selected]);
  useEffect(() => {
    if (ready) send();
  }, [key, ready]);

  if (!data) return null;
  return (
    <Stack space="space.100">
      {late && !ready ? data.targets.map((t) => <Text key={t.id}>{`${t.name}: ${t.count} (${t.detail})`}</Text>) : null}
      <Box xcss={wide}>
        <Frame resource="handover-map" height={late && !ready ? '1px' : `${mapHeight(data)}px`} width="100%" />
      </Box>
    </Stack>
  );
}

const reasonFor = (item) => {
  if (['done', 'failed', 'gone'].includes(item.status)) return (item.result && item.result.text) || '';
  return (item.successor ? item.successor.reason : item.noOwner) || '';
};

function OwnerCell({ item }) {
  const st = STATUS[item.status];
  if (item.successor && item.status !== 'gone' && item.status !== 'failed') return <User accountId={item.successor.accountId} />;
  return (
    <Stack space="space.050">
      {item.successor && item.status !== 'gone' ? <User accountId={item.successor.accountId} /> : null}
      {st ? (
        <Inline>
          <Lozenge appearance={st.appearance}>{st.label}</Lozenge>
        </Inline>
      ) : null}
    </Stack>
  );
}

function HandoverTable({ v, owner, clearOwner, onChange }) {
  const canChange = !['running', 'done', 'canceled'].includes(v.state);
  const items = tableItems(v, owner);
  const acts = canChange && items.some((i) => !['done', 'gone'].includes(i.status));
  const from = owner === NEEDS ? 'things that need a new owner' : owner === OTHERS ? 'the smaller shares' : `what goes to ${((v.groups || []).find((g) => g.accountId === owner) || {}).name}`;
  return (
    <Stack space="space.100">
      {owner ? (
        <Inline space="space.100" alignBlock="center">
          <Text>{`Showing ${from}`}</Text>
          <Button appearance="subtle" spacing="compact" onClick={clearOwner}>
            Show all
          </Button>
        </Inline>
      ) : null}
      <DynamicTable
        key={`${owner || 'all'} ${items.map((i) => i.status).join()}`} // a fresh table when a row changes: UI Kit reverses the rows it updates
        label="Handover"
        rowsPerPage={items.length > PAGE + 5 ? PAGE : undefined}
        head={{ cells: [{ key: 'thing', content: 'Owns', width: 34 }, { key: 'owner', content: 'New owner', width: 24 }, { key: 'why', content: v.lastRun ? 'Result' : 'Why', width: acts ? 28 : 42 }, ...(acts ? [{ key: 'act', content: '', width: 14 }] : [])] }}
        rows={items.map((i) => ({
          key: i.id,
          cells: [
            {
              key: 'thing',
              content: (
                <Stack space="space.050">
                  {i.url ? (
                    <Link href={i.url} openNewTab>
                      {i.title}
                    </Link>
                  ) : (
                    <Text>{i.title}</Text>
                  )}
                  <Inline space="space.075" alignBlock="center">
                    <Muted>{i.kindLabel}</Muted>
                    {i.isNew ? <Lozenge appearance="inprogress">New</Lozenge> : null}
                  </Inline>
                </Stack>
              ),
            },
            { key: 'owner', content: <OwnerCell item={i} /> },
            { key: 'why', content: <Muted>{reasonFor(i)}</Muted> },
            ...(acts
              ? [
                  {
                    key: 'act',
                    content: ['done', 'gone'].includes(i.status) ? (
                      <Text>{''}</Text>
                    ) : (
                      <Button appearance="subtle" spacing="compact" onClick={() => onChange(i)}>
                        {i.successor ? 'Change' : 'Choose'}
                      </Button>
                    ),
                  },
                ]
              : []),
          ],
        }))}
        emptyView={<EmptyState header="Nothing to hand over" headingLevel={4} description={`${firstName(v.leaver.name)} owns nothing in Jira or Confluence that other people depend on.`} />}
      />
    </Stack>
  );
}

function Manual({ v, act }) {
  if (!v.manual || !v.manual.length) return <EmptyState header="No manual checks" headingLevel={4} description="Automation flows and hardware to return appear here." />;
  return (
    <Box xcss={wide}>
      {v.manual.map((i) => (
        <Box key={i.id} xcss={row}>
          <Stack space="space.050">
            <Inline spread="space-between" alignBlock="center" space="space.100">
              <Checkbox label={i.title} isChecked={i.status === 'checked'} onChange={(e) => act('tick', { itemId: i.id, checked: e.target.checked })} />
              {i.url ? (
                <Link href={i.url} openNewTab>
                  {i.kind === 'automation' ? 'Open automation' : 'Open in Assets'}
                </Link>
              ) : null}
            </Inline>
            <Muted>{i.result && i.result.text ? i.result.text : i.why}</Muted>
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

const Fact = ({ label, children }) => (
  <Stack space="space.050">
    <Muted>{label}</Muted>
    {children}
  </Stack>
);

function Activity({ v }) {
  return (
    <Box xcss={wide}>
      <Stack space="space.200">
        <Inline space="space.400" shouldWrap rowSpace="space.150">
          <Fact label="Leaving">
            <User accountId={v.leaver.accountId} />
            {v.leaverHow ? <Muted>{v.leaverHow}</Muted> : null}
          </Fact>
          <Fact label="Last working day">
            <Text>{v.request.lastDayText ? `${v.request.lastDayText}${v.leaver.zone ? ` (${v.leaver.zone})` : ''}` : 'Not set'}</Text>
          </Fact>
          <Fact label="Manager">
            <Text>{v.manager ? v.manager.name : 'Not found'}</Text>
            {v.manager ? <Muted>{v.manager.source === 'assets' ? 'From Assets' : 'From the request'}</Muted> : null}
          </Fact>
        </Inline>
        <Box xcss={wide}>
          {(v.history || []).map((h, n) => (
            <Box key={`${h.at}-${n}`} xcss={row}>
              <Stack space="space.025">
                <Text>{h.text}</Text>
                <Muted>{stamp(h.at)}</Muted>
              </Stack>
            </Box>
          ))}
        </Box>
      </Stack>
    </Box>
  );
}

function ChangeOwnerModal({ item, onClose, onSave }) {
  const [pick, setPick] = useState(null);
  const others = (item.candidates || []).filter((c) => !item.successor || c.accountId !== item.successor.accountId);
  const [saving, setSaving] = useState(false);
  const save = async (accountId) => {
    setSaving(true);
    try {
      await onSave(item, accountId);
      onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal onClose={onClose} width="medium">
      <ModalHeader>
        <ModalTitle>{`New owner for ${item.title}`}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {item.why ? <Text>{item.why}</Text> : null}
          {item.successor ? (
            <Fact label="Selected">
              <Person accountId={item.successor.accountId}>{item.successor.reason}</Person>
            </Fact>
          ) : null}
          {others.length ? (
            <Fact label="Suggested">
              {others.map((c) => (
                <Inline key={c.accountId} space="space.100" alignBlock="center" spread="space-between">
                  <Person accountId={c.accountId}>{c.reason}</Person>
                  <Button spacing="compact" onClick={() => save(c.accountId)} isDisabled={saving}>
                    Select
                  </Button>
                </Inline>
              ))}
            </Fact>
          ) : null}
          <UserPicker label={others.length || item.successor ? 'Someone else' : 'New owner'} name="new-owner" onChange={(u) => setPick(u ? u.id : null)} />
        </Stack>
      </ModalBody>
      <ModalFooter>
        <ButtonGroup>
          <Button appearance="subtle" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton appearance="primary" isDisabled={!pick} isLoading={saving} onClick={() => save(pick)}>
            Select
          </LoadingButton>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}

function ConfirmModal({ v, mode, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const schedule = mode === 'schedule';
  const groups = (v.groups || []).map((g) => ({ ...g, left: g.items.filter((i) => i.status !== 'done') })).filter((g) => g.left.length);
  return (
    <Modal onClose={onClose} width="medium">
      <ModalHeader>
        <ModalTitle>{schedule ? 'Schedule handover' : 'Hand over now'}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {schedule ? (
            <Fact label="Runs">
              <Text>
                <Strong>{v.plannedInPast ? 'Within 5 minutes (the last working day has passed)' : v.plannedRunText}</Strong>
              </Text>
            </Fact>
          ) : null}
          <DynamicTable
            label="New owners"
            head={{ cells: [{ key: 'owner', content: 'New owner', width: 70 }, { key: 'n', content: 'Takes over', width: 30 }] }}
            rows={groups.map((g) => ({
              key: g.accountId,
              cells: [
                { key: 'owner', content: <User accountId={g.accountId} /> },
                { key: 'n', content: <Text>{plural(g.left.length, 'thing')}</Text> },
              ],
            }))}
          />
          {v.moreWords && v.lastRun ? <Text>{`Also the next ${v.moreWords} ${firstName(v.leaver.name)} still owns, with new owners chosen by the same rules.`}</Text> : null}
          <Muted>Everything is checked again before it changes. A receipt is added to this request as an internal comment.</Muted>
        </Stack>
      </ModalBody>
      <ModalFooter>
        <ButtonGroup>
          <Button appearance="subtle" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton
            appearance="primary"
            isLoading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                onClose();
              } finally {
                setBusy(false);
              }
            }}
          >
            {schedule ? 'Schedule' : 'Hand over'}
          </LoadingButton>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}

function Actions({ v, act, onConfirm, onChange }) {
  if (v.progress) return null;
  const primary = primaryAction(v);
  const retry = v.state === 'needs-attention' && (v.counts.planned > 0 || v.counts.failed > 0);
  const buttons = [];
  if (primary === 'choose') {
    buttons.push(
      <Button key="o" appearance="primary" onClick={() => onChange(v.needsOwner[0])}>
        Choose new owner
      </Button>,
    );
  }
  if (primary === 'schedule') {
    buttons.push(
      <Button key="s" appearance="primary" isDisabled={!v.plannedRunText} onClick={() => onConfirm('schedule')}>
        Schedule handover
      </Button>,
    );
  }
  if (canRunNow(v)) {
    buttons.push(
      <Button key="r" appearance={primary === 'now' ? 'primary' : 'default'} onClick={() => onConfirm('now')}>
        {retry ? 'Try again' : 'Hand over now'}
      </Button>,
    );
  }
  if (v.state === 'scheduled') {
    buttons.push(
      <Button key="u" appearance="subtle" onClick={() => act('unschedule')}>
        Cancel schedule
      </Button>,
    );
  }
  if (['ready', 'needs-attention'].includes(v.state)) {
    buttons.push(
      <Button key="c" appearance="subtle" onClick={() => act('recheck')}>
        Check again
      </Button>,
    );
  }
  if (!buttons.length) return null;
  return <ButtonGroup>{buttons}</ButtonGroup>;
}

function ChooseLeaver({ v, act }) {
  const [pick, setPick] = useState(null);
  return (
    <Stack space="space.150">
      {(v.notes || []).map((n) => (
        <Text key={n}>{n}</Text>
      ))}
      {(v.leaverCandidates || []).map((u) => (
        <Inline key={u.accountId} space="space.200" alignBlock="center">
          <User accountId={u.accountId} />
          <Button spacing="compact" onClick={() => act('chooseLeaver', { accountId: u.accountId })}>
            Select
          </Button>
        </Inline>
      ))}
      <UserPicker label="Who is leaving?" name="leaver" onChange={(u) => setPick(u ? u.id : null)} />
      <Inline>
        <Button appearance="primary" isDisabled={!pick} onClick={() => act('chooseLeaver', { accountId: pick })}>
          Start handover
        </Button>
      </Inline>
    </Stack>
  );
}

function AdminView({ v, act, tour, setChanging, setConfirming }) {
  const [tab, setTab] = useState(0);
  const [owner, setOwner] = useState(null);
  const select = (id) => {
    setOwner(id === MANUAL ? null : id);
    setTab(id === MANUAL ? 1 : 0);
  };
  const open = v.counts.manualOpen;
  const notes = [v.more, ...(v.notes || [])].filter(Boolean);
  return (
    <Stack space="space.200">
      <Spot tour={tour} ids={['map']}>
        <HandoverMap v={v} selected={owner} onSelect={select} />
      </Spot>
      {openWorkLine(v) ? (
        <Text>
          {openWorkLine(v)}{' '}
          <Link href={v.openWork.url} openNewTab>
            {v.openWork.count === 1 ? 'Review it in Jira' : 'Review them in Jira'}
          </Link>
        </Text>
      ) : null}
      <Spot tour={tour} ids={['action']}>
        <Actions v={v} act={act} onConfirm={setConfirming} onChange={setChanging} />
      </Spot>
      {notes.length ? (
        <SectionMessage appearance="information">
          {notes.map((n) => (
            <Text key={n}>{n}</Text>
          ))}
        </SectionMessage>
      ) : null}
      <Spot tour={tour} ids={['details']}>
        <Tabs id="handover-details" selected={tab} onChange={(n) => setTab(n)}>
          <TabList>
            <Tab>{`Handover (${v.counts.auto})`}</Tab>
            <Tab>{open ? `Manual checks (${open} left)` : 'Manual checks'}</Tab>
            <Tab>Activity</Tab>
          </TabList>
          <TabPanel>
            <Box xcss={panelTop}>
              <HandoverTable v={v} owner={owner} clearOwner={() => setOwner(null)} onChange={setChanging} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={panelTop}>
              <Manual v={v} act={act} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={panelTop}>
              <Activity v={v} />
            </Box>
          </TabPanel>
        </Tabs>
      </Spot>
    </Stack>
  );
}

function ViewerView({ v, tour }) {
  const c = v.counts;
  const done = c.done + c.manual - c.manualOpen;
  return (
    <Stack space="space.200">
      <Spot tour={tour} ids={['amount']}>
        <Stack space="space.100">
          <Text>{c.total ? `${done} of ${plural(c.total, 'thing')} handed over` : 'Nothing to hand over'}</Text>
          {c.total ? <ProgressBar value={done / c.total} appearance={done === c.total ? 'success' : 'default'} ariaLabel="Handed over" /> : null}
        </Stack>
      </Spot>
      <Spot tour={tour} ids={['managed']}>
        <Muted>Jira admins manage this handover.</Muted>
      </Spot>
    </Stack>
  );
}

function App() {
  const [v, setV] = useState(null);
  const [error, setError] = useState(null);
  const [changing, setChanging] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      setV(await call('getPanel'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // While Last Day is working, refresh every few seconds.
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (v && (BUSY.has(v.state) || v.progress)) timer.current = setTimeout(load, 3000);
    return () => timer.current && clearTimeout(timer.current);
  }, [v, load]);

  const act = async (name, payload) => {
    try {
      const next = await call(name, payload);
      if (next) setV(next);
      setError(null);
      if (name === 'recheck' || name === 'runNow' || name === 'chooseLeaver') setTimeout(load, 2500);
    } catch (e) {
      setError(e.message);
    }
  };

  const showsPlan = Boolean(v && !v.untracked && v.leaver && !['unknown-person', 'preparing'].includes(v.state));
  const tour = useTour('panel', v && v.admin ? TOUR_ADMIN : TOUR_VIEWER, showsPlan);

  if (!v) return error ? <ErrorBox error={error} onRetry={load} /> : <Loading text="Loading the handover…" />;
  if (v.untracked) return <Muted>A Jira admin can turn on handovers for this request type in Jira settings &gt; Apps &gt; Last Day.</Muted>;
  const steps = v ? stepsFor(v) : null;
  const blocked = Boolean(v && v.state === 'ready' && v.counts.needsOwner);
  return (
    <Stack space="space.200">
      <ErrorBox error={error} />
      {v ? (
        <>
          <Inline space="space.100" alignBlock="center" spread="space-between">
            <Inline space="space.100" alignBlock="center" shouldWrap>
              <Lozenge appearance={blocked ? 'moved' : v.appearance} isBold>
                {blocked ? 'Needs a new owner' : v.stateLabel}
              </Lozenge>
              {BUSY.has(v.state) ? <Spinner size="small" label="Working" /> : null}
              <Text>{headline(v)}</Text>
            </Inline>
            {showsPlan ? (
              <Button appearance="subtle" spacing="compact" onClick={tour.start}>
                Take the tour
              </Button>
            ) : null}
          </Inline>
          {v.progress && !BUSY.has(v.state) ? <Loading text={v.progress} /> : null}
          {steps ? (
            <Spot tour={tour} ids={['progress']}>
              <ProgressTracker items={steps} label="Handover progress" spacing="cosy" />
            </Spot>
          ) : null}
          {v.state === 'unknown-person' && v.admin ? <ChooseLeaver v={v} act={act} /> : null}
          {showsPlan && v.admin ? <AdminView v={v} act={act} tour={tour} setChanging={setChanging} setConfirming={setConfirming} /> : null}
          {showsPlan && !v.admin ? <ViewerView v={v} tour={tour} /> : null}
          <ModalTransition>
            {changing ? (
              <ChangeOwnerModal item={changing} onClose={() => setChanging(null)} onSave={(item, accountId) => act('changeOwner', { itemId: item.id, accountId })} />
            ) : null}
            {confirming ? (
              <ConfirmModal v={v} mode={confirming} onClose={() => setConfirming(null)} onConfirm={() => act(confirming === 'schedule' ? 'schedule' : 'runNow')} />
            ) : null}
          </ModalTransition>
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
