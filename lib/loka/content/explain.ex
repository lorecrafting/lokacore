# size: allow 423, one row per refusal a writer can meet; the table reads together (PLACEHOLDER_TILDE, loka-vduxr.69)
defmodule Loka.Content.Explain do
  @moduledoc """
  Diagnostics in plain words: one line each, `severity: file:line what to do`
  (docs/system/cartridge.md, Author preview). Tool text keyed by diagnostic code; `data` fills it,
  and the source files give the line (a JSON path index, a scene's own lines). Read only after a
  compile, so the compile itself never pays for it.
  """

  alias Loka.Content.Explain.Place
  alias Loka.Content.SourceLines

  # One row per line: key | what is wrong | what to do. A key is a code, a schema `error`, a scene
  # line's `why` or a named case. {name} is a `data` key, or `field` (the path's last step).
  @words """
         asked_key_taken | `asked` here would make the fact `{key}`, and that fact already exists. | Rename that fact, or this choice.
         asked_key_long | `asked` here would make the fact `{key}`, longer than 64 characters. | Shorten the choice's key or the dialogue's.
         asked_on_riddle | `asked` here is on a riddle's typed answer, which the Book draws as letter tiles with no label to dim. | Remove `asked` from this choice.
         ranged_swings | A ranged weapon shoots once a round, so its attack may not swing more than once. | Set `attacks` to 1 or remove it, or remove `ranged`.
         tiers_unordered | This row's `at_percent` is not below the row before it. | List the rows from the highest `at_percent` down, each smaller than the one above.
         INVALID_JSON | This file is not valid JSON. | Close the bracket or quote at this point, or remove the stray comma.
         DUPLICATE_KEY | `{field}` appears twice in one object. | Keep one of them.
         UNKNOWN_FIELD | `{field}` is not a field here. | Remove it or fix its name.
         SCHEMA_VIOLATION | `{field}` is not valid here. | The full shape is in schemas/source/defs.schema.json.
         MISSING_MANIFEST | There is no cartridge.json. | Run `bin/loka new cartridge <name>`, or point the tool at the cartridge's folder.
         DUPLICATE_DEFINITION | This name or key is already taken. | Rename it. If no other file uses it, it is a built-in word such as a command (look, talk).
         FACT_NAME_COLLISION | Fact `{field}` maps to the same key as another fact. | Rename one of them.
         FACT_DEFAULT_INVALID | Fact `{field}` has a default its type does not allow. | Change the default or the fact's type.
         UNRESOLVED_REFERENCE | Nothing is called `{target}`. | Add it to text.json (or under this file's roles), or change the name.
         UNREACHABLE_DETAIL | No room text ever mentions the detail `{field}`. | Link to it from the description or another detail, or remove it.
         CONTAINMENT_CYCLE | These things contain each other. | Change one location so the chain ends in a room.
         CONDITION_CYCLE | These conditions read each other, so none of them can be worked out. | Remove one `named` or `quest_ready` so the chain ends at a condition written out in full.
         CAPACITY_EXCEEDED | This container holds {held} but has room for {capacity}. | Raise its capacity or start it with less.
         TOUCH_LINK_MISSING | This line has no link to `{target}`, so a phone player cannot tap it. | Link it in the text: `[words](key)`.
         UNKNOWN_COMMAND | `{field}` names a command this cartridge may not use. | Use a command from the action reference in docs/system/cartridge.md.
         FACT_TYPE_MISMATCH | This value does not fit the fact's type. | Change the value, or the fact's type in facts.json.
         UNKNOWN_CAPABILITY | This capability does not exist. | Fix its name under requires.capabilities in cartridge.json.
         SERVER_ONLY_CAPABILITY | This capability works only on a server, and this cartridge runs offline. | Remove it from requires.capabilities in cartridge.json.
         KERNEL_API_RANGE_INVALID | The kernel_api range is not a valid range. | Set requires.kernel_api to the range the other cartridges use.
         PINNED_VERSION_UNSUPPORTED | This capability version is not one the engine has. | Change the number under requires.capabilities in cartridge.json.
         UNDECLARED_CAPABILITY | This needs a capability the cartridge does not lock{capability_named}. | Add it under requires.capabilities in cartridge.json.
         NESTING_TOO_DEEP | This is nested deeper than {maximum} levels. | Flatten it.
         ARTIFACT_TOO_LARGE | The compiled cartridge is over the size limit. | Split or remove content.
         UNKNOWN_FORMAT | This artifact's format is not one this engine reads. | Recompile it with `mix loka.compile`.
         CONTENT_HASH_MISMATCH | The artifact's content does not match its hash. | Recompile it with `mix loka.compile`; do not edit artifacts by hand.
         ARTIFACT_DEFINITION_KEY_MISMATCH | A definition's key differs from its map key in the artifact. | Recompile it with `mix loka.compile`; do not edit artifacts by hand.
         LOCK_MANIFEST_MISMATCH | The artifact's lock does not match its manifest. | Recompile it with `mix loka.compile`; do not edit artifacts by hand.
         CAPABILITY_NOT_INSTALLED | This engine does not have a capability the cartridge locks. | Update the engine or lock another version in cartridge.json.
         KERNEL_API_UNSUPPORTED | This engine's kernel_api is outside the cartridge's range. | Update requires.kernel_api in cartridge.json.
         FACT_SCOPE_UNSUPPORTED | This fact's scope cannot be used here. | Use a fact with another scope, or change this fact's scope in facts.json.
         CLIENT_FEATURE_UNSUPPORTED | This app does not support a feature the cartridge requires. | Remove it from requires.client_features in cartridge.json.
         EMPTY_TIME_WINDOW | This time window can never be open. | Widen its hours or days.
         quest_ready | This waits for the goal of a quest whose goal is not set, or which ends by itself. | Set the quest's goal, or remove this condition.
         quest_ends_itself | The game ends this quest itself, when its expedition, patrol or exchange is done. A rule that completes it sooner stops the player's move, or the clock. | Remove this step. For what comes after the quest, use a rule on `quest_resolved`; to end an expedition early, use `quest.fail`.
         OUTCOME_MISMATCH | This outcome does not fit the choice or story point it belongs to. | Keep one effect on the choice and name an outcome its story point declares.
         RESOURCE_SPEC_INVALID | A resource must have minimum <= start <= maximum. | Fix these numbers.
         BODY_BELOW_ZERO | A body with hp below 0 could never die from a blow. | Set this hp's `minimum` and `start` to 0 or more.
         REACTION_DRAINS_BODY | A rule that lowers a body's pool skips death, so the body could stand at 0. | Hurt it with combat, a status tick or a bleed; give this rule a positive `by`.
         BARRIER_MISMATCH | The two sides of this barrier disagree. | Name the same barrier on both, and check its rooms and direction.
         BARRIER_UNREACHABLE_KEY | The key to this barrier is out of reach without passing it. | Place the key on the near side.
         RESERVED_FACT | The engine owns the fact name `{reserved}`. | Rename your fact.
         INVALID_TIME_POLICY | This needs a time policy the cartridge does not have, or does not fit it. | Fix time_policy in cartridge.json, or remove this.
         VISITS_UNRECORDED | A visits check can never pass, because nothing records visits. | Add `knowledge` under requires.capabilities in cartridge.json.
         SPEAKER_ELSEWHERE | This `then` leads to a speaker in another room, so the talk ends as it reaches them. | Move the speaker, or end the talk here.
         LOOP_SPEAKER | Talk opens this `then` loop at its member with the most links, so this speaker is only reached through the loop. | Give the speaker a dialogue of their own if the player should start here.
         ENTRY_INVALID | A speaker takes one `entry` dialogue, and never a keyword one. | Keep `entry: true` on one dialogue Talk can open.
         ENTRY_GUESSED | Talk opens `{target}` here only by inference: it ties another member of its loop for most links, it comes first by key with no condition, or the dialogues with a condition that can fail lead to several, and it opens the first of these whose condition holds or, when none holds, what they lead to. | Mark the dialogue Talk should open with `entry: true`, or leave one way on.
         RETURN_CLOSED | A choice in `{target}` sets the fact its `when:` reads, so going back to these choices closes the talk. | Nothing to do if that is meant; otherwise set the fact on a choice with `then: end`.
         FALL_THROUGH_SPENT | `{target}` has a `when:`, and its only free way on shuts itself once taken (`once`, or `needs:` of the fact it sets), so once it is taken and the `when:` fails, the speaker's Talk is refused. | Add a free choice that leads on and can always be taken, or a second dialogue for Talk to open.
         SITTING_SPENT | Every choice in `{target}` goes away once taken, so the last answer closes the talk until the next Talk. | Nothing to do if that is meant; otherwise add a choice with no `once` that stays.
         HUB_SHUT | `{target}`'s answer here makes its own `when` fail, so the hub reopens with every choice refused and only closing works. | Add `then: end` (or a `then` elsewhere) to the answer.
         ENTRY_UNUSED | `{target}` never opens: its speaker has an `entry` dialogue and no dialogue that opens leads here. | Link to it from one that opens, or remove it.
         TIMERS_CROWDED | {timers} things here run on a timer from the start (restocks, daily routines, populations), and the game holds {limit} timers at most, counting those play adds. Past that, time in the game could not move. | Join restocks with the same places and time into one, or remove some of the restocks, routines or populations.
         ALLY_ENGAGE_UNUSED | This ally has a `disposition.engage` line, and an ally only strikes the opponent, so the line never plays. | Remove the engage line and the `hostile` rule with it (a hostile attacker needs `engage` unless it is `unattackable: true`), or keep `hostile` and set `unattackable: true` before removing engage.
         HOSTILE_QUEST_SPEAKER | This quest speaker can turn hostile, which refuses the talk. | Choose another speaker or keep the standing up.
         SITE_EXIT_CONFLICT | This site names direction `{field}`, where the room has no exit. | Name a direction the room has an exit in.
         invalid_type | `{field}` must be {expected}{fields_named}.
         missing_property | `{field}` is required here and is missing.
         not_in_enum | `{field}` must be one of: {allowed}.
         too_few_items | `{field}` needs at least one entry.
         wrong_speaker | Line `{text}`: only `{npc}:` or a `with:` speaker may speak here (`npc: {npc}`). | Change the speaker to `{npc}`, add `with: <npc>` at the top, or move this into its own scene.
         gives_speaker | Line `{text}`: a scene cannot give an item named like its speaker. | Rename the item, or write this as `dialogues/<key>.json`.
         gives_key | Line `{text}`: an item's key takes lowercase letters, digits and underscores. | Fix the name after `gives:`.
         repeated_choice | Line `{text}` repeats a choice or has no words to key it by. | Reword the choice.
         gives_outside_choice | Line `{text}`: `gives:` belongs under a choice. | Move it under a `- ` line.
         scene_entry | Line `{text}`: a scene header takes no `entry`. | Put `{"entry": true}` in `dialogues/<key>.json` beside the scene.
         misplaced_header | Line `{text}`: `npc:` comes first, then `when:` and `with:`, before any choice. | Move it to the top of the file.
         no_npc | Line `{text}` comes before the speaker is named. | Start the file with `npc: <key>`.
         scene_when | `when:` needs a true/false fact, and `{fact}` is {type}. | Name a fact whose type is `bool` in facts.json, or write this test as `policy` in `dialogues/<key>.json`.
         scene_needs | `needs:` needs a true/false fact, and `{fact}` is {type}. | Name a fact whose type is `bool` in facts.json, or write this test as `policy` in `dialogues/<key>.json`.
         placeholder_text | Words here are still `~`, a place held for them. | Write the words, or compile with `--allow-placeholders` while the cartridge is unfinished.
         PLACEHOLDER_TILDE | A line starts with `~` and has words after it, so they ship as written. | Remove the `~` if you meant prose, or leave the line as a bare `~` if it is still to write.
         no_prompt | {npc} says nothing before the first choice. | Write what {npc} says first, on a line `{npc}: words` above the first `- ` line.
         no_choices | This scene gives the player nothing to choose. | Add a `- ` choice line under what {npc} says.
         not_a_line | Line `{text}` is not scene format. | Use `npc:`, `when:`, `with:`, `<npc>: words`, `* words`, `- choice`, `gives:`, `sets:`, `quest:`, `needs:`, `once` or `then:` (docs/guides/writing-the-game.md).
         file_name | This file's name cannot be a key. | Rename it with lowercase letters, digits and underscores.
         area_name | This area folder's name cannot be a key. | Rename the folder with lowercase letters, digits and underscores.
         area_empty | The area `{area}` has no room. | Add a room under areas/{area}/rooms/, or move its files to the root folders of their kinds.
         area_crossing | `{target}` belongs to the area `{area}`, and only that area and the root may name it. | Move {target} to the root folder of its kind, or move this file into areas/{area}/. Any file may name a room.
         outside_choice | Line `{text}` belongs under a choice. | Move it under a `- ` line.
         bad_indent | Line `{text}` does not line up under a choice. | Indent with spaces: a nested `- ` goes deeper than its choice, its lines deeper still, and a choice lines up with the ones beside it.
         bad_needs | Line `{text}` is not `needs: <fact>` or `needs: not <fact>`, or repeats a `needs:`. | Give a choice one `needs:` naming one fact by its key; `~` holds the place of words, not of a fact. Anything richer goes in `policy` in `dialogues/<key>.json`.
         needs_outside_choice | Line `{text}`: `needs:` belongs under a choice. | Move it under a `- ` line, or use `when:` for the whole scene.
         unreachable | Line `{text}` may never be true here: the `when:` or a choice above it needs the opposite and this file never sets that fact, and the compiler cannot see another file or a reaction changing it. | Nothing to do if something else changes that fact; otherwise remove the line or move this choice out from under that one.
         bad_once | Line `{text}` is not `once` or `once: sitting`, or repeats one. | Write one of them, one time, under the choice.
         bad_asked | Line `{text}` is not `asked`, or repeats it. | Write the one word `asked`, one time, under the choice.
         choice_order_written | A choice's `order` is the compiler's mark of a scene's written order, not a field to write. | Remove it: a scene's choices show as written, a JSON dialogue's by key.
         once_outside_choice | Line `{text}`: `once` belongs under a choice. | Move it under a `- ` line.
         once_key_taken | `once` here would make the fact `{key}`, and that fact already exists. | Rename that fact, or this choice's words.
         once_key_long | `once` here would make the fact `{key}`, longer than 64 characters. | Shorten this choice's words or the scene's key.
         bad_then | Line `{text}` is not `then: <key>` or `then: end`, or repeats a `then:`. | Name one dialogue by its key, or `end`; `~` holds the place of words, not of a key.
         then_outside_choice | Line `{text}`: `then:` belongs under a choice. | Move it under a `- ` line.
         then_and_nested | Line `{text}`: this choice already goes on to its nested choices. | Remove the `then:`, or remove the nested choices.
         nested_key_long | Line `{text}` opens the dialogue `{key}`, longer than 64 characters. | Shorten this choice's words or the ones above it.
         nested_key_taken | Line `{text}` opens the dialogue `{key}`, and another choice in this scene already does. | Change the words of one of the two choices.
         scene_key_taken | Two scenes make the dialogue `{key}`. | Rename the scene file, or the nested choice that opens it.
         resolve_nested | Line `{text}`: a scene with nested choices cannot resolve a quest. | Give the resolve its own scene, and lead to it with `then:`.
         nested_no_reply | Line `{text}` has no reply above it to open on. | Add the speaker's reply under the choice above, before its first nested `- `.
         unknown_dialogue | `then` names `{target}`, and no dialogue has that key. | Add `scenes/{target}.scene`, fix the spelling, or write `then: end`.
         scene_overlap | `{written}` is also written in the scene `{key}`, and this file would replace it. | Remove it from this file and keep it in the scene.
         bad_sets | Line `{text}` is not `sets: <fact> [<value>]`. | A fact is a key (lowercase letters, digits, underscores); a value is `true`, `false`, a whole number or a key. `~` holds the place of words, not of these.
         bad_quest | Line `{text}` is not `quest: accept <key>` or `quest: resolve <key>`, or repeats an accept. | Write one `quest:` line per choice with one of those forms; a quest is a key (lowercase letters, digits, underscores). `~` holds the place of words, not of a key.
         resolve_not_all | Line `{text}`: `quest: resolve` needs every choice in the scene to resolve the same quest. | Add the same line under every choice, or remove it.
         bad_with | Line `{text}` is not `with: <npc>`. | Name one NPC per `with:` line, by its key (lowercase letters, digits, underscores).
         cut_end | Line `{text}`: a cutscene is paragraphs, then one `---` as its last line. | Keep one `---`, at the end, under at least one paragraph.
         cut_no_trigger | This cutscene has nothing to start it. | Add `scenes/{key}.json` beside it with `on` (what starts it) and `"control": "modal"`.
         cut_steps | `steps` here would replace every word of `scenes/{key}.cut`. | Remove `steps` and keep the words in the `.cut`, or delete the `.cut`.
         cut_scene_line | Line `{text}` looks like a `.scene` line, but a cutscene is only paragraphs, so the player would read it as written. | Move it to a `.scene` file, or reword it if it is meant as words.
         not_utf8 | Line `{text}` is not valid UTF-8 (the odd character marks the byte). | Save the file as UTF-8.
         arrival_never_attacks | `{rel}` attacks when they walk in, but never attacks anyone. | Give them an attack, a `hostile` condition and an `engage` line instead of an arrest, or remove `disposition.attacks_on_arrival`.
         unattackable_engage | `{rel}` is `unattackable` and has a `disposition.engage` line, which would never play. | Remove `disposition.engage`, or remove `unattackable`.
         unattackable_foe | `{rel}` is `unattackable`, so no one can fight it, and a population's members and a death credit's NPC are there to be fought. | Remove `unattackable`, or name another NPC.
         template_schedule | `npcs/{key}` is a spawn template, so nothing it would schedule exists to walk. | Remove `daily_schedule`, or remove `spawn_template`.
         wait_outside | `wait` only works in a reaction's `steps`. | Move these steps into a reaction, or remove `wait`.
         wait_seconds | A `wait` takes whole `seconds` of at least 1 and nothing else, and a rule's `after` and waits add up to at most 2147483647. | Fix `seconds`.
         wait_empty | Nothing runs after this `wait`. | Put a step after it, or remove it.
         wait_event | This step reads the event that started the rule, and that event is gone after a `wait`. | Move the step above the first `wait`.
         wait_inside_action | This rule can start inside a timed action, and the game cannot tell how long that action takes, so two or more waits could land in one second, in any order. | Start the rule from `action_completed` and name the `action`. That event never fires when the action's check fails: for a failure, use `check_failed` (its parts run right after the action, order not sure) or a single `wait`.
         wait_subject | A rule with a `wait` reads `when` again when each stretch runs, and the event's `subject` is gone by then. | Read the actor instead, or split the rule by hand.
         duration_status | An action with a duration cannot apply a status that ticks or ends. | Remove `duration`, or remove `status.apply`.
         layout_same_spot | Rooms {rooms} share the spot x {x}, y {y}, z {z}. | Give each its own x, y, z in layout.json.
         layout_stale | layout.json must place every room exactly once, and it does not. | Run `bin/loka new layout layout <cartridge dir>` again, then place the new rooms.
         gives_holder | `gives: {item}` hands over nothing until `{holder}` holds `{item}`: the choice stays hidden. | Set the item's location to `{"in": "npc", "npc": "{holder}"}`, or move it there in play.
         stock_weight | `{target}` weighs nothing, so it cannot be stock here. | Give `{target}` a `mass_grams` above 0.
         gives_receive | `gives:` (`receive`) needs the `item_acquired` event, which `{capability}` owns, and the cartridge does not lock it. | Add `"{capability}": 1` under requires.capabilities in cartridge.json; the NPC must hold the item too.
         sitting_no_return | A `sitting` choice only goes away when the talk comes back to these choices, and this choice or dialogue never does: it has a `then`, a story point, a `once`, a check or a patrol, a quest or riddle, is the only choice, is a `then` target, or sits in a scene with nested choices. | Remove `sitting`, or move the choice to a dialogue nothing leads to.
         chapter_no_quest | A chapter counts its story point by a dialogue's quest, and this choice's dialogue has no quest, so the chapter would never come. | Give the dialogue a `quest`, or point the chapter at a story point reached by a quest or a scene.
         story_point_repeats | This choice has no quest to end it, so the player could reach the story point again on every Talk. | Add `once` under the choice in a scene; in JSON, `"once": true`, or a policy `equals false` on a fact the choice's steps set to true.
         story_point_two_outcomes | This story point has two outcomes on choices with no quest, so taking one leaves the other open and the point could come twice. | Give the dialogue a `quest` that ends it, give every outcome's choice a policy `equals false` on one fact its steps set to true and no step of the dialogue sets back, or give the point one outcome.
         end_talk_event | `end_talk` closes the talk of the player who acted, and this event may have no such player: it may be about an NPC or come with the clock. | React to `choice_resolved`, `choice_opened`, `check_passed`, `check_failed`, `action_completed` or `story_point_reached`.
         end_story_event | Only something the player does can end the story, and what this rule waits for may come without them: from an NPC, a rule or the clock. | Let the rule wait for "the player does anything", "the player passes any check", "the player fails any check" or "the player picks any answer". In JSON: `action_completed`, `check_passed`, `check_failed` or `choice_resolved` (schemas/source/defs.schema.json).
         command_action | A rule cannot wait for this action: it is a built-in command. | Let the rule wait for an action with its own steps, or remove `{field}` to wait for any.
         end_story_no_ending | This step ends the story for good, and the world has no ending for it to open. | Add the ending in World settings, or remove the step.
         afterword_link | Only a web address can be a link here, written `[words](https://...)`. | Write the full `https://` address, with `%28` and `%29` for any round brackets in it, or remove the square brackets.
         topic_used_by_itself | This topic is used as soon as it is known, so nobody would ever see it. | Name another fact in `used_when`, one that is true once the player has acted on the topic.
         story_point_then | An answer that reaches a story point ends the talk, so it cannot also have a `then` or lead to nested choices. | Remove the `then`, or put the story point on a choice that has none.
         gift_repeats | Picking this choice gives or starts something, and the dialogue can come back to it, so the player could take it again. | Add `once` under the choice in a scene; in JSON, gate it on a fact its steps set.
         then_into | A `then` cannot lead to `{target}`, which has a `{part}`: that dialogue only opens its own way. | Remove the `then`, or remove `{part}` from `{target}`.
         then_out_of | A `then` cannot leave from here: `{part}` already decides where this goes next. | Remove the `then`, or remove the `{part}`.
         stray_file | This file is in no folder the compiler reads. | Move it into a kind's folder (docs/system/cartridge.md), or out of the cartridge.
         unknown_fact | Nothing defines the fact `{target}`. | Add it to facts.json or fix the spelling.
         story_ended | Only the engine reads and writes the fact `story_ended`. | Remove this, and react to what the player does to end the story.
         unknown_kind | Nothing defines the {kind} `{target}`. | Create it or fix the spelling.
         not_carried | `{npc}` does not carry `{item}`, so their shop cannot sell it. | Start `{item}` with `{npc}`, or offer something they start with.
         unheld | Nobody carries `{unheld}`, so it cannot be sold here as stolen. | Start `{unheld}` with a person, or offer something a person starts with.
         unknown_ref | This reference names nothing that exists. | Create it or fix the spelling.
         """
         |> String.split("\n", trim: true)
         |> Map.new(fn row ->
           [key | words] = String.split(row, " | ")
           {key, List.to_tuple(words)}
         end)

  @fact_types %{"int" => "a number", "enum" => "one of a list of words"}

  @doc "Each diagnostic as its one line, against the source tree at `dir`."
  @spec lines([map()], Path.t()) :: [String.t()]
  def lines(diags, dir) do
    diags
    |> entries(dir)
    |> Enum.map(&String.replace_invalid("#{&1["severity"]}: #{Place.text(&1)} #{&1["words"]}"))
    |> Enum.uniq()
  end

  @doc "Each diagnostic split for `--json`: severity, code, path, rel, line, column (invalid JSON), words, capability."
  @spec entries([map()], Path.t()) :: [map()]
  # mutate-skip: the empty clause only spares a clean compile the file scan; same answer
  def entries([], _), do: []

  def entries(diags, dir) do
    index = SourceLines.index(dir)

    diags
    |> Enum.map(&scene_fact(&1, index, dir))
    |> without_follow_ons()
    # Errors first: readers (Build) take the first line for the build's state.
    |> Enum.sort_by(&(&1["severity"] != "error"))
    |> Enum.map(&row(&1, index))
    |> Enum.uniq()
  end

  defp row(d, index) do
    d
    |> Map.take(~w(severity code path))
    |> Map.merge(Place.of(d, index))
    |> Map.put("words", words(d))
    |> Map.merge(Map.take(d["data"] || %{}, ["capability"]))
    |> Map.new(fn {k, v} -> {k, if(is_binary(v), do: String.replace_invalid(v), else: v)} end)
  end

  # A scene's `when:` or `needs:` names its fact last on its line; facts.json gives its type.
  defp scene_fact(%{"code" => "FACT_TYPE_MISMATCH", "path" => path} = d, index, dir) do
    with {file, n} <- index[Place.prefix(path, index)],
         true <- String.ends_with?(file, ".scene"),
         {:ok, facts} <- facts(dir) do
      fact = last_word(Path.join(dir, file), n)
      words = %{"fact" => fact, "type" => fact_type(facts, fact)}
      Map.update(d, "data", words, &Map.merge(&1, words))
    else
      _ -> d
    end
  end

  defp scene_fact(d, _, _), do: d

  defp facts(dir) do
    with {:ok, text} <- File.read(Path.join(dir, "facts.json")), do: JSON.decode(text)
  end

  # A dotted name in facts.json is keyed with `_` (cartridge.md, facts.json row).
  defp fact_type(facts, fact) do
    Enum.find_value(facts["facts"] || %{}, fn {name, spec} ->
      if String.replace(name, ".", "_") == String.replace(fact, ".", "_"),
        do: get_in(spec, ["value_type", "type"])
    end)
  end

  defp last_word(file, n),
    do:
      file
      |> File.read!()
      |> String.split("\n")
      |> Enum.at(n - 1)
      |> String.split()
      |> List.last()

  defp without_follow_ons(diags) do
    # A refused scene line leaves its part unset; "missing" would only repeat that line's error.
    refused = for %{"path" => path, "data" => %{"why" => _}} <- diags, do: path
    # A bad file name is one rename: its fields and text keys fail the same pattern.
    named = for %{"path" => path} = d <- diags, file_name?(d), do: path

    diags
    |> Enum.reject(
      &(&1["data"]["error"] == "pattern_mismatch" and renamed?(&1["path"], named, diags))
    )
    |> Enum.reject(
      &(&1["data"]["error"] == "missing_property" and String.starts_with?(&1["path"], refused))
    )
  end

  # Only a file's name reaches a pattern at the root: a file's content is never a bare string.
  defp file_name?(%{"data" => %{"error" => "pattern_mismatch"}, "path" => path}),
    do: path =~ ~r/^"[^"]*"$/

  defp file_name?(_), do: false

  defp renamed?(path, named, diags) do
    Enum.any?(named, fn root ->
      key = root |> String.trim("\"") |> Path.rootname() |> Path.basename()
      field = String.replace_prefix(path, root <> ".", "")

      # A field holds a text key built from the name when that key fails too (room_line's ends
      # .room, so `room` itself holds none). Any other field fault is the author's own.
      text_key = if field == "room_line", do: "room", else: field

      (field not in [path, "room"] and
         Enum.any?(diags, &String.ends_with?(&1["path"], "." <> key <> "." <> text_key <> "\"]"))) or
        (String.starts_with?(path, "text[") and String.contains?(path, "." <> key <> "."))
    end)
  end

  defp words(%{"code" => code, "data" => data} = d) do
    {what, fix} = entry(code, d)
    # RESERVED_FACT names the fact, which is not the path's last step (`...fact`).
    vars = Map.put(vars(d), "reserved", data["field"] || data["key"] || field(d["path"]))
    # A root-level fault has no field to name: the file itself is at fault.
    String.replace(
      "#{fill(what, vars)} #{fill(fix, vars)}#{extra(code, data, vars["field"])}",
      "`` ",
      "This file "
    )
  end

  defp entry("SCHEMA_VIOLATION", %{"path" => "layout", "data" => data}) when data == %{},
    do: @words["layout_stale"]

  defp entry("SCHEMA_VIOLATION", %{"data" => %{"why" => why}}), do: @words[why]

  defp entry("OUTCOME_MISMATCH", %{"data" => %{"why" => why}}), do: @words[why]

  defp entry("OUTCOME_MISMATCH", %{"data" => %{"holder" => _}}),
    do: @words["gives_holder"]

  defp entry("UNDECLARED_CAPABILITY", %{"path" => path, "data" => %{"capability" => _}} = d) do
    if String.ends_with?(path, ".receive"),
      do: @words["gives_receive"],
      else: Map.fetch!(@words, d["code"])
  end

  # A scene's `when:` and `needs:` read a fact as true or false (docs/system/cartridge.md, Scene files).
  defp entry("FACT_TYPE_MISMATCH", %{"path" => path}) do
    cond do
      not (String.contains?(path, ".scene\"") and String.contains?(path, ".policy")) ->
        @words["FACT_TYPE_MISMATCH"]

      String.contains?(path, ".choices.") ->
        @words["scene_needs"]

      true ->
        @words["scene_when"]
    end
  end

  defp entry("UNKNOWN_FIELD", %{"path" => path}) do
    if not String.contains?(path, [".", "["]) or path =~ ~r/^".*"$/,
      do: @words["stray_file"],
      else: @words["UNKNOWN_FIELD"]
  end

  defp entry("UNRESOLVED_REFERENCE", %{"path" => path, "data" => %{"target" => t}}) do
    case target(t) do
      %{"kind" => "fact", "target" => "story_ended"} ->
        @words["story_ended"]

      %{"kind" => "fact"} ->
        @words["unknown_fact"]

      %{"kind" => _} ->
        @words["unknown_kind"]

      _ ->
        if String.ends_with?(path, [".then", ".then_failed"]),
          do: @words["unknown_dialogue"],
          else: @words["UNRESOLVED_REFERENCE"]
    end
  end

  defp entry("UNRESOLVED_REFERENCE", %{"data" => %{"npc" => _}}), do: @words["not_carried"]
  defp entry("UNRESOLVED_REFERENCE", %{"data" => %{"unheld" => _}}), do: @words["unheld"]

  defp entry("UNRESOLVED_REFERENCE", _),
    do: @words["unknown_ref"]

  defp entry("SCHEMA_VIOLATION", %{"data" => %{"error" => error}} = d) do
    if file_name?(d) do
      @words["file_name"]
    else
      {what, fix} = @words["SCHEMA_VIOLATION"]
      {elem(Map.get(@words, error, {what}), 0), fix}
    end
  end

  defp entry(code, _), do: Map.fetch!(@words, code)

  defp vars(%{"path" => path, "data" => data}) do
    data
    |> Map.put("field", field(path))
    |> Map.update("expected", "the right type", &article/1)
    |> Map.update("type", nil, &(@fact_types[&1] || &1))
    |> Map.put(
      "fields_named",
      if(data["fields"], do: " with fields: #{data["fields"]}", else: "")
    )
    |> Map.put(
      "capability_named",
      if(data["capability"], do: " (`#{data["capability"]}`)", else: "")
    )
    |> Map.merge(target(data["target"]))
  end

  # The path's last step as written: `a.b` of `text["a.b"]`, `keywords[0]`, `name`; "" for a bare file.
  defp field(path) do
    case Regex.run(
           ~r/\["([^"]+)"\]$|(?:^|\.)([^."\[\]]+(?:\[\d+\])+)$|\.([^."\[\]]+)$|(\[\d+\])$/,
           path
         ) do
      nil -> ""
      match -> List.last(match)
    end
  end

  defp article(type),
    do: if(type =~ ~r/^(object|array|integer)/, do: "an #{type}", else: "a #{type}")

  # A long-form reference reads as its kind and key; a bare target is a text key or role name.
  defp target(nil), do: %{}
  defp target(%{"kind" => kind, "key" => key}), do: %{"target" => key, "kind" => kind}
  # A site can pass the authored value itself, when the file gave a non-string there.
  defp target(t) when not is_binary(t), do: %{"target" => JSON.encode!(t)}

  defp target(t) do
    case Regex.run(~r{^[^:]+:(\w+)/(.+)$}, t) do
      [_, kind, key] -> %{"target" => key, "kind" => kind}
      nil -> %{"target" => t}
    end
  end

  defp fill(template, vars) do
    Regex.replace(~r/\{(\w+)\}/, template, fn _, k -> to_string(Map.get(vars, k, "?")) end)
  end

  # What the sentence does not carry: a field's valid names.
  defp extra("UNKNOWN_FIELD", %{"valid" => valid}, field) do
    near =
      valid |> String.split(", ") |> Enum.max_by(&String.jaro_distance(field, &1), fn -> "" end)

    guess = if String.jaro_distance(field, near) > 0.75, do: " Did you mean `#{near}`?", else: ""
    "#{guess} Valid here: #{valid}."
  end

  defp extra(_, _, _), do: ""
end
