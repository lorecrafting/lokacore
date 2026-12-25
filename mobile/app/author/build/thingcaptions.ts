// The captions of what no other page names, in plain words (docs/design/builder-words.md; slice 20): a room's inner fields, a
// person's, a conversation's, and a door's, service's, restock's, fact's, topic's, emote's and behaviour's. By the names on the way
// to each field, an author's own key or a direction as `*`.
import type { Step } from './formwrite.ts';
import { ANY } from './itemcaptions.ts';
import { ROOM, RULE, TALK } from './order.ts';

const CUES = { cues: 'Noticed from rooms nearby' };
const AMBIENT = { ambient: 'Ambient lines' };
const PLACE: Record<string, string> = {
  from: 'From',
  to: 'To',
};
for (const end of ['from', 'to'])
  Object.assign(PLACE, {
    [`${end}.in`]: 'Where',
    [`${end}.room`]: 'Room',
    [`${end}.npc`]: 'Person',
    [`${end}.item`]: 'Item it is in',
  });

const OWN: Record<string, Record<string, string>> = {
  rooms: {
    ...ROOM,
    ...AMBIENT,
    ...CUES,
    name: 'Name',
    description: 'Description',
    exits: 'Exits',
    'exits.*.to': 'Leads to',
    'exits.*.barrier': 'Door',
    'exits.*.locks': 'Who can go through',
    'exits.*.locks.traverse': 'Only if',
    'exits.*.climb': 'A climb',
    'exits.*.climb.item': 'Item needed to climb',
    'exits.*.climb.damage': 'Hit points a fall costs',
    'exits.*.climb.fell': 'Words as they fall',
    'exits.*.hidden_until': 'Hidden until',
    'exits.*.hidden_until.fact': 'Fact',
    'exits.*.hidden_until.equals': 'Is',
    'exits.*.corpse_ingress': 'Closed, but to reach their own corpse',
    'exits.*.corpse_ingress.fact': 'While fact',
    'exits.*.corpse_ingress.equals': 'Is',
    'exits.*.knock': 'Knocking',
    'exits.*.knock.npc': 'Who answers',
    'exits.*.knock.room': 'While they are in',
    'exits.*.knock.answered': 'Words when they answer',
    'exits.*.knock.unanswered': 'Words when nobody does',
    'locks.enter': 'Only if',
    'actions.op': 'How they join the usual ones',
    'actions.actions': 'Actions',
    'site.directions': 'Ways a new room can stand',
    'site.structures': 'Buildings that can be built',
    'variants.description': 'Description',
    'details.*.aliases': 'Words that name it',
    'details.*.title': 'Title of its page',
    'details.*.description': 'Description',
    'details.*.variants': 'Other descriptions',
    'details.*.variants.description': 'Description',
    'details.*.cues': 'Noticed from rooms nearby',
    'details.*.rating': 'How hard it is to beat',
    'details.*.readable': 'Can be read',
    'details.*.readable.label': 'Words the player presses',
    'details.*.readable.title': 'Title',
    'details.*.readable.text': 'Text',
    'details.*.bed': 'A bed',
    'details.*.bed.title': 'Title of its page',
    'details.*.bed.entitlement': 'Fact that lets them sleep here',
    'details.*.liquid_source': 'Vessels are filled here with',
    'details.*.notice_board': 'A notice board',
    'details.*.notice_board.title': 'Title',
    'details.*.notice_board.notices': 'Notices, in order',
    'details.*.notice_board.notices.title': 'Title',
    'details.*.notice_board.notices.detail': 'Thing here to read',
    'details.*.perception': 'Seen in the dark',
    'details.*.perception.self_luminous': 'It shines',
    'details.*.perception.title': 'Title of its page',
    'details.*.transport': 'Boards a transport',
    'details.*.transport.route': 'Transport',
    'details.*.transport.title': 'Title of its page',
    'details.*.harvest': 'Things are gathered here',
    'details.*.harvest.items': 'Items',
    'details.*.harvest.label': 'Words the player presses',
    'details.*.harvest.title': 'Title of its page',
    'details.*.harvest.narration': 'Words as they gather',
    'details.*.harvest.tool': 'Tool needed',
    'details.*.harvest.tool.tag': 'Tag it must have',
    'details.*.harvest.careful': 'A slower way, for several at once',
    'details.*.harvest.careful.action': 'Action',
    'details.*.harvest.careful.skill': 'Skill needed',
    'details.*.harvest.careful.count': 'Items at once',
    'details.*.harvest.careful.narration': 'Words as they gather',
  },
  npcs: {
    ...AMBIENT,
    ...CUES,
    name: 'Name',
    description: 'Description',
    room: 'Room they start in',
    room_line: 'Line in the room',
    room_line_variants: 'Other lines in the room',
    'room_line_variants.description': 'Line',
    keywords: 'Words that name them',
    words: 'Name inside a sentence',
    'name_variants.description': 'Name',
    'name_variants.words': 'Name inside a sentence',
    'ambient.emotes': 'Emotes',
    ask: 'What they say when asked',
    'ask.answers': 'Answers',
    'ask.answers.topic': 'About',
    'ask.answers.text': 'Words',
    'ask.answers.grants': 'Topic it teaches',
    'ask.unknown': 'Words when they do not know',
    attributes: 'Attributes',
    'attributes.attribute': 'Attribute',
    'attributes.value': 'Is',
    behaviours: 'Behaviours',
    capacity: 'Most items they hold',
    locks: 'Who can take what they hold',
    'locks.get': 'Only if',
    mount: 'Can be ridden',
    'mount.terrain': 'Ground they can cross',
    'mount.cost_percent': 'Cost of a move (%)',
    perception: 'Hidden until',
    'perception.discovered': 'Fact',
    spawn_template: 'Only comes by a spawn',
    unattackable: 'Cannot be attacked',
  },
  items: {
    name: 'Name',
    description: 'Description',
    location: 'Where it starts',
    'location.in': 'Where',
    'location.room': 'Room',
    'location.npc': 'Person',
    'location.item': 'Item it is in',
  },
  barriers: {
    name: 'Name',
    initial: 'Starts',
    opens_when: 'Opens only if',
    key_item: 'Key',
    keywords: 'Words that name it',
    tags: 'Tags',
  },
  services: {
    name: 'Name',
    provider: 'Who gives it',
    price: 'Price',
    currency: 'Paid in',
    benefit: 'What it gives',
    narration: 'Words as it is given',
    action: 'Action that asks for it',
  },
  replenish: {
    items: 'Items',
    ...PLACE,
    every: 'Every (game seconds)',
    count: 'Most at a time',
    cap: 'Until there are',
  },
  facts: {
    'facts.*.meaning': 'What it means',
    'facts.*.scopes': 'Whose it is',
    'facts.*.value_type': 'Kind of value',
    'facts.*.value_type.type': 'Kind',
    'facts.*.value_type.default': 'Starts as',
    'facts.*.value_type.values': 'Words it can be',
    'facts.*.value_type.minimum': 'Lowest',
    'facts.*.value_type.maximum': 'Highest',
    'facts.*.per_subject': 'One for each person or thing',
    'facts.*.npc_pair': 'One for each person toward another',
    'facts.*.version': 'Version',
    facts: 'Facts',
  },
  topics: { name: 'Name', fact: 'Fact: the player knows it' },
  emotes: {
    others: 'Words everyone reads',
    to: 'Done to someone',
    'to.you': 'Words that one reads',
    'to.others': 'Words the others read',
  },
  // its rules are drawn as the file has them: a value it takes may stand anywhere in one
  behaviours: {
    params: 'Values it takes',
    reactions: 'Rules',
    'reactions.*.on': 'When',
    'reactions.*.when': 'Only if',
    'reactions.*.steps': 'Then',
    ...Object.fromEntries(Object.entries(RULE).map(([k, v]) => [`reactions.*.${k}`, v])),
  },
  outline: {
    parts: 'Parts',
    'parts.title': 'Title',
    'parts.minutes': 'Minutes to play',
    'parts.beats': 'Beats',
    'parts.beats.n': 'Number',
    'parts.beats.title': 'Title',
    'parts.beats.nodes': 'Things in it',
    'parts.beats.seeds': 'Sets up',
    'parts.beats.pays': 'Pays off',
  },
  dialogues: {
    ...Object.fromEntries(['prompt', 'choices', 'entry', 'keyword', 'riddle', 'quest'].map((k) => [k, TALK[k]!])), // prettier-ignore
    name: 'Words the player presses',
    npc: 'Who speaks',
    policy: 'Only if',
    'riddle.answer': 'Answer',
    'riddle.bank': 'Letters they can use',
    'riddle.choice_id': 'Key of the answer it stands for',
    'riddle.wrong': 'Words when wrong',
    'riddle.wrong_limit': 'Wrong answers allowed',
    roles: 'People and items it names',
    'roles.*.role': 'Kind',
    'roles.*.npc': 'Person',
    'roles.*.item': 'Item',
    ...Object.fromEntries(Object.entries(TALK).filter(([k]) => !['prompt', 'choices', 'entry', 'keyword', 'riddle'].includes(k)).map(([k, v]) => [`choices.*.${k}`, v])), // prettier-ignore
    'choices.*.policy': 'Only if',
    'choices.*.steps': 'Then',
    'choices.*.then': 'Goes to',
    'choices.*.then_failed': 'If the test fails, goes to',
    'choices.*.narration_variants.description': 'Words',
    'choices.*.availability.from': 'From (game seconds)',
    'choices.*.availability.through': 'Until (game seconds)',
    'choices.*.check.kind': 'Kind of test',
    'choices.*.check.key': 'Key',
    'choices.*.check.chance': 'Chance (%)',
    'choices.*.check.difficulty': 'Needs at least',
    'choices.*.check.resource': 'Pool',
    'choices.*.check.attribute': 'Attribute',
    'choices.*.check.skill': 'Skill',
    'choices.*.check.npc': 'Against',
    'choices.*.check.rating': 'Needs at least',
    'choices.*.check.plan': 'Tracks of spawn',
    'choices.*.check.failure': 'Words when it fails',
    'choices.*.payment.amount': 'Amount',
    'choices.*.payment.resource': 'Paid in',
    'choices.*.payment.from': 'Who pays',
    'choices.*.lesson_payment.amount': 'Amount',
    'choices.*.lesson_payment.resource': 'Paid in',
    'choices.*.lesson_payment.to': 'Who is paid',
    'choices.*.hand_over.item': 'Item',
    'choices.*.hand_over.to': 'To',
    'choices.*.receive.item': 'Item',
    'choices.*.receive.from': 'From',
  },
};
// an answer that has someone follow the player or walk a patrol
for (const lead of ['escort', 'patrol'])
  Object.assign(OWN.dialogues!, {
    [`choices.*.${lead}.npc`]: 'Who',
    [`choices.*.${lead}.quest`]: 'For quest',
    [`choices.*.${lead}.transition`]: 'What it does',
  });
/** The fields whose own fields are an author's keys, or directions. */
const KEYED = ['exits', 'details', 'choices', 'roles', 'facts', 'reactions'];
const ONES: Record<string, string> = { items: 'item', 'site.structures': 'structure' };

/** The caption of the field at `path` of one of these kinds; none for an author's own key. */
export function thingCaption(
  kind: string,
  path: Step[],
  value: unknown,
  named: (kind: string, v: unknown) => string,
) {
  const own = OWN[kind];
  if (!own) return undefined;
  const names = path.filter((s) => typeof s === 'string');
  if (KEYED.includes(names[0]!) && own[names[0]!] !== undefined && names.length > 1) {
    if (names.length === 2)
      return kind === 'rooms' && names[0] === 'exits' ? up(names[1]!) : undefined;
    names[1] = '*';
  }
  const at = names.join('.');
  if (typeof path.at(-1) !== 'number') return own[at] ?? ANY.find(([is]) => is.test(at))?.[1];
  return kind === 'replenish' || kind === 'rooms' ? ONES[at] && named(ONES[at], value) : undefined;
}
const up = (w: string) => w[0]!.toUpperCase() + w.slice(1);
