import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconcilerModule, {
  Box, Button, ButtonGroup, Checkbox, Heading, Inline, Link, LoadingButton, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle,
  ModalTransition, SectionMessage, Stack, Strong, Text, UserPicker, xcss,
} from '@forge/react';
import { call, plural, firstName, Loading, ErrorBox, Muted, Card, row } from './common.jsx';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const STATUS = {
  planned: { label: 'Planned', appearance: 'default' },
  'needs-owner': { label: 'Needs a new owner', appearance: 'moved' },
  done: { label: 'Handed over', appearance: 'success' },
  failed: { label: 'Not changed', appearance: 'removed' },
  gone: { label: 'No longer theirs', appearance: 'default' },
};

const BUSY = new Set(['preparing', 'running']);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "21 Dec, 07:28 UTC" (the panel cannot know the viewer's zone, so it says UTC). */
const stamp = (iso) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
};

/** One sentence under the lozenge: what is happening and when. */
function headline(v) {
  const name = v.leaver ? v.leaver.name : 'this person';
  const c = v.counts || {};
  switch (v.state) {
    case 'preparing':
      return `Checking what ${name} owns…`;
    case 'unknown-person':
      return 'Last Day could not tell who is leaving from this request.';
    case 'ready':
      return v.plannedRunText ? `Not scheduled yet. If you schedule it, it runs ${v.plannedRunText}.` : 'Not scheduled yet. Add the last working day to the request first.';
    case 'scheduled':
      return `Runs ${v.runText}${v.approvedBy ? `, scheduled by ${v.approvedBy}` : ''}.`;
    case 'running':
      return v.progress || 'Handing over…';
    case 'handed-over':
      return `Handed over and checked. ${plural(c.manualOpen, 'thing')} still need${c.manualOpen === 1 ? 's' : ''} a person.`;
    case 'done':
      return 'Done. Everything has a new owner, and the request can be closed.';
    case 'needs-attention':
      return c.failed + c.needsOwner > 0
        ? `${plural(c.failed + c.needsOwner, 'thing')} need${c.failed + c.needsOwner === 1 ? 's' : ''} attention.`
        : `More to hand over: the next ${v.moreWords || 'things'}.`;
    case 'canceled':
      return 'The request was canceled or declined, so nothing will run.';
    default:
      return '';
  }
}

function Summary({ v }) {
  const c = v.counts || {};
  if (!v.leaver) return null;
  const first = firstName(v.leaver.name);
  const day = v.request.lastDayText ? ` Last working day: ${v.request.lastDayText}${v.leaver.zone ? ` (${v.leaver.zone} time)` : ''}.` : '';
  return (
    <Stack space="space.050">
      {v.lastRun ? (
        <Text>
          <Strong>{v.leaver.name}</Strong>
          {` owned ${plural(c.total, 'thing')} other people depend on: ${c.done} handed over and checked${c.failed ? `, ${c.failed} not changed` : ''}${c.planned ? `, ${c.planned} still to do` : ''}, ${c.manual} for a person (${c.manual - c.manualOpen} ticked).${day}`}
        </Text>
      ) : (
        <Text>
          <Strong>{v.leaver.name}</Strong> owns {plural(c.total, 'thing')} other people depend on: {c.auto} hand over automatically, {c.manual} need{c.manual === 1 ? 's' : ''} a person.{day}
        </Text>
      )}
      <Muted>
        {v.leaverHow ? `${v.leaverHow}.` : ''}
        {v.record ? ` Assets: ${v.record.objectKey}${v.record.manager ? `, manager ${v.record.manager}` : ''}.` : ''}
        {v.manager ? ` ${first}'s manager: ${v.manager.name} (${v.manager.source === 'assets' ? 'from Assets' : 'on the request'}).` : ' No manager found.'}
      </Muted>
      {v.more ? <Text>{v.more}</Text> : null}
    </Stack>
  );
}

function ItemRow({ item, first, canChange, onChange }) {
  const st = STATUS[item.status] || null;
  return (
    <Box xcss={row}>
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center" spread="space-between">
          <Inline space="space.100" alignBlock="center" shouldWrap>
            <Text>
              <Strong>{item.kindLabel}</Strong>
            </Text>
            {item.url ? (
              <Link href={item.url} openNewTab>
                {item.title}
              </Link>
            ) : (
              <Text>{item.title}</Text>
            )}
            {item.isNew ? <Lozenge appearance="new">New</Lozenge> : null}
          </Inline>
          <Inline space="space.100" alignBlock="center">
            {st && item.status !== 'planned' ? <Lozenge appearance={st.appearance}>{st.label}</Lozenge> : null}
            {canChange ? (
              <Button appearance="subtle" spacing="compact" onClick={() => onChange(item)}>
                {item.successor ? 'Change' : 'Choose'}
              </Button>
            ) : null}
          </Inline>
        </Inline>
        <Stack space="space.025">
          {/* After the handover the "Verified" line says what is true now; the scan-time reason would read as stale. */}
          {item.why && item.status !== 'done' ? <Muted>{item.why}</Muted> : null}
          {item.noOwner ? <Muted>{item.noOwner}</Muted> : null}
          {item.successor && item.status !== 'done' ? <Muted>{`Why ${firstName(item.successor.name)}: ${item.successor.reason}`}</Muted> : null}
          {item.result && item.result.text ? <Text size="small">{item.result.text}</Text> : null}
        </Stack>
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
        <ModalTitle>{`New owner: ${item.title}`}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {item.why ? <Text>{item.why}</Text> : null}
          {item.successor ? (
            <Text>
              {'Now: '}
              <Strong>{item.successor.name}</Strong>
              {` (${item.successor.reason})`}
            </Text>
          ) : null}
          {others.length ? (
            <Stack space="space.100">
              <Text>
                <Strong>Others the evidence points to</Strong>
              </Text>
              {others.map((c) => (
                <Inline key={c.accountId} space="space.100" alignBlock="center" spread="space-between">
                  <Stack space="space.0">
                    <Text>{c.name}</Text>
                    <Muted>{c.reason}</Muted>
                  </Stack>
                  <Button spacing="compact" onClick={() => save(c.accountId)} isDisabled={saving}>
                    Choose
                  </Button>
                </Inline>
              ))}
            </Stack>
          ) : null}
          <UserPicker label={others.length || item.successor ? 'Or choose anyone' : 'Choose the new owner'} name="new-owner" onChange={(u) => setPick(u ? u.id : null)} />
        </Stack>
      </ModalBody>
      <ModalFooter>
        <ButtonGroup>
          <Button appearance="subtle" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton appearance="primary" isDisabled={!pick} isLoading={saving} onClick={() => save(pick)}>
            Save
          </LoadingButton>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}

function ConfirmModal({ v, mode, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const first = firstName(v.leaver.name);
  const when = mode === 'schedule' ? v.plannedRunText : 'now';
  return (
    <Modal onClose={onClose} width="medium">
      <ModalHeader>
        <ModalTitle>{mode === 'schedule' ? 'Schedule the handover?' : 'Hand over now?'}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          <Text>
            {mode === 'schedule'
              ? `On ${String(when).replace(/^\w+ /, (d) => d)}, Last Day checks again what ${first} owns, then hands over:`
              : `Last Day checks again what ${first} owns, then hands over now:`}
          </Text>
          {(v.groups || [])
            .filter((g) => g.items.some((i) => i.status !== 'done'))
            .map((g) => (
              <Text key={g.accountId}>
                <Strong>{g.name}</Strong>
                {`: ${g.items.filter((i) => i.status !== 'done').map((i) => i.phrase).join(', ')}`}
              </Text>
            ))}
          {v.moreWords && v.lastRun ? <Text>{`The next ${v.moreWords} ${first} still owns, with new owners chosen by the same rules.`}</Text> : null}
          {mode === 'schedule' && v.plannedInPast ? (
            <SectionMessage appearance="warning">
              <Text>The last working day has passed, so it runs within 5 minutes.</Text>
            </SectionMessage>
          ) : null}
          <Muted>
            Before it runs, Last Day checks that you are still a Jira admin. Each change is read back and checked from the new owner's side. A receipt is posted on this request as an internal comment.
          </Muted>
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
            {mode === 'schedule' ? 'Schedule handover' : 'Hand over now'}
          </LoadingButton>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}

function Actions({ v, act, onConfirm }) {
  const c = v.counts || {};
  const blocked = c.needsOwner > 0;
  const buttons = [];
  if (v.state === 'ready') {
    buttons.push(
      <Button key="s" appearance="primary" isDisabled={blocked || !v.plannedRunText} onClick={() => onConfirm('schedule')}>
        Schedule handover
      </Button>,
    );
  }
  const more = v.state === 'needs-attention' && Boolean(v.moreWords);
  if (['scheduled', 'needs-attention', 'handed-over'].includes(v.state) && (c.planned > 0 || c.failed > 0 || more)) {
    buttons.push(
      <Button key="r" appearance={v.state === 'needs-attention' ? 'primary' : 'default'} isDisabled={blocked} onClick={() => onConfirm('now')}>
        {v.state === 'needs-attention' && (c.planned > 0 || c.failed > 0) ? 'Try again now' : 'Run now'}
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
  if (!['running', 'preparing', 'canceled'].includes(v.state)) {
    buttons.push(
      <Button key="c" appearance="subtle" onClick={() => act('recheck')}>
        Check again
      </Button>,
    );
  }
  if (!buttons.length) return null;
  return (
    <Stack space="space.100">
      <Inline space="space.100" shouldWrap>
        {buttons}
      </Inline>
      {blocked ? <Muted>{`Choose a new owner for ${plural(c.needsOwner, 'thing')} before scheduling.`}</Muted> : null}
    </Stack>
  );
}

function Manual({ v, act }) {
  if (!v.manual || !v.manual.length) return null;
  return (
    <Card>
      <Stack space="space.100">
        <Heading as="h4" size="xsmall">
          For a person
        </Heading>
        {v.manual.map((i) => (
          <Box key={i.id} xcss={row}>
            <Stack space="space.050">
              <Checkbox
                label={i.title}
                isChecked={i.status === 'checked'}
                isDisabled={!v.admin}
                onChange={(e) => act('tick', { itemId: i.id, checked: e.target.checked })}
              />
              <Muted>{i.why}</Muted>
              {i.url ? (
                <Link href={i.url} openNewTab>
                  {i.kind === 'automation' ? 'Open Global automation' : 'Open in Assets'}
                </Link>
              ) : null}
              {i.result && i.result.text ? <Muted>{i.result.text}</Muted> : null}
            </Stack>
          </Box>
        ))}
      </Stack>
    </Card>
  );
}

function ChooseLeaver({ v, act }) {
  const [pick, setPick] = useState(null);
  return (
    <Stack space="space.150">
      {(v.notes || []).map((n) => (
        <Text key={n}>{n}</Text>
      ))}
      {(v.leaverCandidates || []).length ? (
        <Stack space="space.100">
          {v.leaverCandidates.map((u) => (
            <Inline key={u.accountId} space="space.100" alignBlock="center">
              <Text>{u.name}</Text>
              <Button spacing="compact" onClick={() => act('chooseLeaver', { accountId: u.accountId })}>
                This person
              </Button>
            </Inline>
          ))}
        </Stack>
      ) : null}
      <UserPicker label="Who is leaving?" name="leaver" onChange={(u) => setPick(u ? u.id : null)} />
      <Button appearance="primary" isDisabled={!pick} onClick={() => act('chooseLeaver', { accountId: pick })}>
        Use this person
      </Button>
    </Stack>
  );
}

function AdminView({ v, act, setChanging, setConfirming }) {
  const first = v.leaver ? firstName(v.leaver.name) : '';
  const canChange = !['running', 'done', 'canceled'].includes(v.state);
  return (
    <Stack space="space.200">
      <Summary v={v} />
      <Actions v={v} act={act} onConfirm={setConfirming} />
      {v.needsOwner && v.needsOwner.length ? (
        <Card>
          <Stack space="space.100">
            <Heading as="h4" size="xsmall">
              Needs a new owner
            </Heading>
            {v.needsOwner.map((i) => (
              <ItemRow key={i.id} item={i} first={first} canChange={canChange} onChange={setChanging} />
            ))}
          </Stack>
        </Card>
      ) : null}
      {(v.groups || []).map((g) => (
        <Card key={g.accountId}>
          <Stack space="space.100">
            <Heading as="h4" size="xsmall">
              {`${g.name} ${g.items.every((i) => i.status === 'done') ? 'took over' : 'takes over'} ${plural(g.items.length, 'thing')}`}
            </Heading>
            {g.items.map((i) => (
              <ItemRow key={i.id} item={i} first={first} canChange={canChange && i.status !== 'done'} onChange={setChanging} />
            ))}
          </Stack>
        </Card>
      ))}
      <Manual v={v} act={act} />
      {v.gone && v.gone.length ? (
        <Stack space="space.050">
          <Text>
            <Strong>{`No longer ${first}'s when checked again`}</Strong>
          </Text>
          {v.gone.map((i) => (
            <Muted key={i.id}>{`${i.kindLabel}: ${i.title}. ${(i.result && i.result.text) || ''}`}</Muted>
          ))}
        </Stack>
      ) : null}
      {v.notes && v.notes.length && v.state !== 'unknown-person' ? (
        <SectionMessage appearance="information">
          <Stack space="space.050">
            {v.notes.map((n) => (
              <Text key={n}>{n}</Text>
            ))}
          </Stack>
        </SectionMessage>
      ) : null}
      {v.history && v.history.length ? (
        <Stack space="space.050">
          <Text>
            <Strong>History</Strong>
          </Text>
          {v.history.map((h, n) => (
            <Muted key={`${h.at}-${n}`}>{`${stamp(h.at)} · ${h.text}`}</Muted>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}

function ViewerView({ v }) {
  return (
    <Stack space="space.150">
      <Summary v={v} />
      {v.doneCheck ? <Text>{v.doneCheck}</Text> : null}
      <Muted>Only Jira admins can see the full list and change the handover.</Muted>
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

  if (!v && !error) return <Loading text="Loading the handover…" />;
  if (v && v.untracked)
    return <Muted>{`Last Day is not watching ${v.requestTypeName ? `"${v.requestTypeName}"` : 'this kind of'} request. A Jira admin can turn it on in Jira settings > Apps > Last Day.`}</Muted>;
  return (
    <Stack space="space.200">
      <ErrorBox error={error} />
      {v ? (
        <>
          <Inline space="space.100" alignBlock="center" shouldWrap>
            <Lozenge appearance={v.appearance} isBold>
              {v.stateLabel}
            </Lozenge>
            <Text>{headline(v)}</Text>
          </Inline>
          {BUSY.has(v.state) || v.progress ? <Loading text={v.progress || 'Working…'} /> : null}
          {v.state === 'unknown-person' && v.admin ? <ChooseLeaver v={v} act={act} /> : null}
          {v.state !== 'unknown-person' && v.state !== 'preparing' ? v.admin ? <AdminView v={v} act={act} setChanging={setChanging} setConfirming={setConfirming} /> : <ViewerView v={v} /> : null}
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
