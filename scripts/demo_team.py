#!/usr/bin/env python3
"""Creates the demo's Atlassian team "Payments on-call" (Ryan Lee, Kevin Campbell, Max Taylor) and links it to the
project LVG2 and the Confluence space LVG, as someone would on the team's profile. Last Day then finds it
through the Teamwork Graph (atlassianTeamsBySpace). It touches no other team.

  scripts/demo_team.py            create and link (safe to repeat)
  scripts/demo_team.py --remove   unlink and delete the team
"""
import json
import os
import sys

from prod_reset import LVG2_ID, P, SPACE_ID, site

NAME = 'Payments on-call'
MEMBERS = ['Ryan Lee', 'Kevin Campbell', 'Max Taylor']
USER = 'ari:cloud:identity::user/'


def gql(query, **variables):
    r = site('POST', '/gateway/api/graphql', {'query': query, 'variables': variables})
    if r.get('errors'):
        raise SystemExit(json.dumps(r['errors'])[:900])
    return r['data']


def done(result):
    if not result.get('success'):
        raise SystemExit(json.dumps(result)[:900])
    return result


cloud = site('GET', '/_edge/tenant_info')['cloudId']
org = gql('query LastDayTenant($c: [ID!]) { tenantContexts(cloudIds: $c) { orgId } }', c=[cloud])['tenantContexts'][0]['orgId']
ORG, SITE = f'ari:cloud:platform::org/{org}', f'ari:cloud:platform::site/{cloud}'
os.environ['SITE_HEADER'] = f'X-Query-Context: {SITE}'  # scripts/site.sh sends it; the link mutation needs it
SPACES = [f'ari:cloud:jira:{cloud}:project/{LVG2_ID}', f'ari:cloud:confluence:{cloud}:space/{SPACE_ID}']


def find():
    r = gql('query LastDayTeams($o: ID!, $s: String!, $q: String) { team { teamSearchV2(organizationId: $o, siteId: $s, first: 30, filter: {query: $q}) '
            '{ nodes { team { id displayName } } } } }', o=ORG, s=cloud, q=NAME)
    return next((n['team']['id'] for n in r['team']['teamSearchV2']['nodes'] if n['team']['displayName'] == NAME), None)


def members(team):
    r = gql('query LastDayTeam($t: ID!, $s: String!) { team { teamV2(id: $t, siteId: $s) { members(first: 50) { nodes { member { accountId } } } } } }', t=team, s=cloud)
    return {n['member']['accountId'] for n in r['team']['teamV2']['members']['nodes'] if n.get('member')}


def change_members(team, which, ids):
    if ids:
        kind = {'addMembers': 'TeamAddMembersInput', 'removeMembers': 'TeamRemoveMembersInput'}[which]
        done(gql(f'mutation LastDayMembers($i: {kind}!) {{ team {{ {which}(input: $i) @optIn(to: "Team-crud") {{ success errors {{ message }} }} }} }}',
                 i={'teamId': team, 'scopeId': SITE, 'memberIds': [USER + a for a in ids]})['team'][which])


def link(team, verb):
    name = f'graphStoreV2_{verb}AtlassianTeamLinksSpaceEntity'
    kind = f'GraphStoreV2{verb.capitalize()}AtlassianTeamLinksSpaceEntityInput'
    done(gql(f'mutation LastDayLink($i: {kind}!) {{ {name}(input: $i) @optIn(to: "GraphStoreV2TeamConnectedToContainer") {{ success errors {{ message }} }} }}',
             i={'aliases': [{'from': team, 'to': s} for s in SPACES], 'synchronousWrite': True})[name])


team = find()
if '--remove' in sys.argv:
    if team:
        link(team, 'delete')
        done(gql('mutation LastDayDelete($i: TeamDeleteTeamInput!) { team { deleteTeam(input: $i) @optIn(to: "Team-crud") { success errors { message } } } }',
                 i={'teamId': team, 'scopeId': SITE})['team']['deleteTeam'])
    print('No Payments on-call team.')
    raise SystemExit
if not team:
    r = done(gql('mutation LastDayTeam($i: TeamCreateTeamInput!) { team { createTeam(input: $i) @optIn(to: "Team-crud") { success errors { message } team { id } } } }',
                 i={'displayName': NAME, 'description': 'Runs the payments services and their runbooks.', 'membershipSettings': 'MEMBER_INVITE',
                    'scopeId': SITE, 'members': [USER + P[m] for m in MEMBERS]})['team']['createTeam'])
    team = r['team']['id']
want = {P[m] for m in MEMBERS}
have = members(team)
change_members(team, 'addMembers', want - have)
change_members(team, 'removeMembers', have - want)  # the account that creates a team joins it
link(team, 'create')
left = members(team)
print(f'Team "{NAME}": {", ".join(n for n in MEMBERS if P[n] in left)}{"" if left == want else f" and {len(left - want)} other(s)"}; linked to LVG2 and the LVG space.')
