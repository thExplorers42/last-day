// Development-only safety net for the shared demo site (DECISIONS 15).
//
// LD_DEMO_SCOPE limits what Last Day may touch, e.g. "jira:LVG,LVG2;confluence:LVG". Items outside
// those projects and spaces are dropped from plans and refused by the executors. LD_DEMO_PROTECT lists
// account ids that are never treated as leavers (the shared account all hackathon apps use).
// Neither variable is set in production, where Last Day works on the whole site.
import { isManual } from '../engine/model.js';

function parseScope(raw) {
  if (!raw) return null;
  const scope = { jira: new Set(), confluence: new Set() };
  for (const part of String(raw).split(';')) {
    const [product, keys] = part.split(':');
    if (!scope[product?.trim()]) continue;
    for (const k of String(keys || '').split(',')) if (k.trim()) scope[product.trim()].add(k.trim().toUpperCase());
  }
  return scope;
}

export const demoScope = () => parseScope(process.env.LD_DEMO_SCOPE);

export const isProtected = (accountId) =>
  String(process.env.LD_DEMO_PROTECT || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(accountId);

const issueProject = (key) => String(key || '').split('-')[0].toUpperCase();

/** Is this item inside the demo scope? Always true when no scope is set. */
export function inScope(item, scope = demoScope()) {
  if (!scope) return true;
  if (isManual(item)) return true;
  const f = item.facts || {};
  switch (item.kind) {
    case 'project-lead':
    case 'project-admin':
    case 'component-lead':
      return scope.jira.has(String(item.container?.key || '').toUpperCase());
    case 'filter':
    case 'dashboard':
      return (f.projectKeys || []).some((k) => scope.jira.has(String(k).toUpperCase()));
    case 'approval':
      return scope.jira.has(issueProject(f.issueKey || item.title));
    case 'page':
    case 'space-admin':
      return scope.confluence.has(String(item.container?.key || '').toUpperCase());
    default:
      return false;
  }
}

export function assertInScope(item) {
  if (!inScope(item)) throw new Error(`Outside the demo scope (LD_DEMO_SCOPE): ${item.kind} ${item.title}`);
}
