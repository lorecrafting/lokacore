# size: allow 450, every whole-cartridge dialogue link check in one graph
defmodule Loka.Content.DialogueLinks do
  @moduledoc "A dialogue choice's policy and narration variants as roots, and its then and then_failed checks."
  import Loka.Content.Source, only: [diag: 2, diag: 3, at: 2]
  import Loka.Content.Refs, only: [resolve: 4]

  @doc "A dialogue's own, choice and narration variant conditions, as `{rel, steps, root}`."
  @spec conditions({String.t(), map()}) :: [{String.t(), list(), map()}]
  def conditions({rel, d}) do
    choices =
      for {c, o} <- d["choices"],
          {path, root} <- [{["policy"], o["policy"]} | variants(o)],
          root,
          do: {rel, ["choices", c | path], root}

    [{rel, ["policy"], d["policy"]} | choices]
  end

  defp variants(o) do
    for {v, i} <- Enum.with_index(Map.get(o, "narration_variants", [])),
        do: {["narration_variants", i, "when"], v["when"]}
  end

  @doc "A choice's narration variant and narrate step words, as `{steps, key}`."
  @spec variant_texts(list(), map()) :: [{list(), String.t()}]
  def variant_texts(steps, o) do
    words(steps, o, "narration_variants", "description", fn _ -> true end) ++
      words(steps, o, "steps", "text", &(&1["op"] == "narrate"))
  end

  defp words(steps, o, field, name, keep) do
    for {v, i} <- Enum.with_index(Map.get(o, field, [])),
        keep.(v),
        key = v[name],
        do: {steps ++ [field, i, name], key}
  end

  # A choice's then and then_failed: a dialogue, or `end`. A patrol leg or a quest's or riddle's
  # end closes the conversation, a keyword dialogue is reached by its word, and then_failed needs
  # a check that can fail. A target whose speaker stands elsewhere is allowed (a warning): the
  # proposal's farewell closes the talk as soon as it opens (dialogue@1).
  @spec choice(String.t(), list(), map(), map(), map()) :: [map()]
  def choice(rel, steps, o, d, ctx) do
    orphan =
      if is_map_key(o, "then_failed") and not is_map_key(o, "check"),
        do: [diag("OUTCOME_MISMATCH", at(rel, steps ++ ["then_failed"]))],
        else: []

    orphan ++
      for(
        field <- ~w(then then_failed),
        is_map_key(o, field),
        e <- link(rel, steps ++ [field], o[field], o, d, ctx),
        do: e
      )
  end

  # Talk enters a loop with no way in at its most-linking member (selection.ts), so every chain
  # has an entry and plays; a member whose speaker has no entry of their own is only reached through it: a warning.
  @doc "The members of a then loop whose speaker Talk only reaches through the loop, as warnings."
  @spec loops([{String.t(), map()}]) :: [map()]
  def loops(all) do
    {sorted, next} = graph(all)
    # a keyword dialogue is spoken, so it is no way for Talk to reach its speaker
    speakers = for({_, d} <- entries(all), !d["keyword"], do: d["npc"]) |> MapSet.new()

    sorted
    |> Enum.filter(&unreachable?(elem(&1, 1), speakers, next))
    |> Enum.map(
      &(diag("LOOP_SPEAKER", at(elem(&1, 0), ["npc"]))
        |> Map.put("severity", "warning"))
    )
  end

  # fall_through.ts GATES: what a choice can refuse or charge when taken.
  @gates ~w(accept availability check escort exchange hand_over lesson_payment patrol payment receive)
  # fall_through.ts FREE_STEPS: the steps that take nothing from the player.
  @free_steps ~w(narrate topic.grant fact.assign)

  @doc "The `entry` marker's refusals, and a warning wherever Talk's entry is a guess or a dialogue is shut out."
  @spec entry_checks([{String.t(), map()}], (term() -> boolean())) :: [map()]
  def entry_checks(all, hidden?) do
    {sorted, next} = graph(all)
    open = entries(all)

    refused(sorted) ++
      guessed(open, next, live_keys(sorted)) ++
      fall_through(open, sorted, hidden?) ++
      unused(sorted, open, next) ++
      closed(sorted, next) ++
      fall_through_spent(open, sorted) ++ sitting_spent(sorted)
  end

  defp closed(sorted, next), do: return_closed(sorted, next) ++ hub_shut(sorted, next)

  defp hub_shut(sorted, next) do
    for {rel, k, d} <- Loka.Content.Hub.shut(sorted, next),
        do: warning("HUB_SHUT", rel, ["choices", k], d)
  end

  defp live_keys(sorted), do: for({_, d} <- live(sorted), do: d["key"])

  # A hub whose every choice leaves it: the last answer closes the talk, with nothing left to pick.
  defp sitting_spent(sorted) do
    for {rel, d} <- sorted,
        choices = Map.values(d["choices"]),
        Enum.any?(choices, & &1["sitting"]),
        Enum.all?(choices, &(&1["sitting"] || Loka.Content.Hub.self_gated?(&1))) do
      warning("SITTING_SPENT", rel, ["choices"], d)
    end
  end

  # A speaker's only Talk whose every free way on shuts itself once taken: Talk is refused for good.
  defp fall_through_spent(open, sorted) do
    by_key = Map.new(sorted, fn {_, d} -> {d["key"], d} end)
    talked = for {_, d} <- open, plain_talk?(d), do: d["npc"]

    for {rel, d} <- open, spent_talk?(d, talked, by_key) do
      warning("FALL_THROUGH_SPENT", rel, ["policy"], d)
    end
  end

  defp spent_talk?(d, talked, by_key) do
    d["policy"] && plain_talk?(d) && Enum.count(talked, &(&1 == d["npc"])) == 1 &&
      only_spent_ways?(d, by_key)
  end

  defp plain_talk?(d), do: !d["keyword"] and !d["name"]

  defp only_spent_ways?(d, by_key) do
    seen = [d["key"]]

    free_links([d], by_key, seen, &free?/1) != [] and
      free_links([d], by_key, seen, &(free?(&1) and not spends_itself?(&1))) == []
  end

  # `once` lowers to this, as does `needs: not x` with `sets: x`.
  defp spends_itself?(c) do
    gates =
      case c["policy"] do
        %{"op" => "all", "items" => items} -> items
        policy -> [policy]
      end

    Enum.any?(gates, fn gate ->
      Enum.any?(when_fact(gate), fn {fact, value} -> assigns?(c, fact, value) end)
    end)
  end

  # A `then` target whose policy has failed closes the talk, so setting what a set's root reads closes it.
  defp return_closed(sorted, next) do
    by_key = Map.new(sorted, fn {_, d} -> {d["key"], d} end)

    for {rel, d} <- sorted,
        {fact, value} <- when_fact(d["policy"]),
        closes?(set_choices(d, by_key, next), d["key"], fact, value, next) do
      warning("RETURN_CLOSED", rel, ["policy"], d)
    end
  end

  # The path that sets the fact must be the one that comes back; a setter ending the talk is the fix.
  defp closes?(choices, key, fact, value, next) do
    Enum.any?(
      choices,
      &(assigns?(&1, fact, value) and key in walk(List.wrap(&1["then"]), next, MapSet.new()))
    )
  end

  defp set_choices(d, by_key, next) do
    nested = walk(next[d["key"]] || [], next, MapSet.new())
    members = [d | for(k <- nested, by_key[k]["entry"] == false, do: by_key[k])]
    Enum.flat_map(members, &Map.values(&1["choices"]))
  end

  defp when_fact(%{
         "op" => "not",
         "item" => %{"op" => "fact_compare", "fact" => f, "equals" => true}
       }),
       do: [{f, true}]

  defp when_fact(%{"op" => "fact_compare", "fact" => f, "equals" => true}), do: [{f, false}]
  defp when_fact(_), do: []

  defp assigns?(choice, fact, value) do
    Enum.any?(
      choice["steps"] || [],
      &(&1["op"] == "fact.assign" and &1["fact"] == fact and &1["value"] == value)
    )
  end

  defp unused(sorted, open, next) do
    played = walk(for({_, d} <- open, do: d["key"]), next, MapSet.new())

    linked = next |> Map.values() |> List.flatten()

    # A linked `entry: false` is a nested scene; its parent's own warning covers it.
    for {rel, d} <- sorted -- live(sorted),
        d["entry"] != false or d["key"] not in linked,
        d["key"] not in played do
      warning("ENTRY_UNUSED", rel, ["npc"], d)
    end
  end

  defp graph(all) do
    sorted = Enum.sort_by(all, &elem(&1, 1)["key"])
    {sorted, Map.new(sorted, fn {_, d} -> {d["key"], links(d)} end)}
  end

  defp refused(sorted) do
    marked = Enum.filter(sorted, &elem(&1, 1)["entry"])

    for {rel, d} <- marked,
        d["keyword"] || Enum.count(marked, &(elem(&1, 1)["npc"] == d["npc"])) > 1 do
      diag("ENTRY_INVALID", at(rel, ["entry"]))
    end
  end

  # A guess: a loop member tying another for most links, or a dialogue with no condition before another of
  # its speaker's in key order, which that other never gets past. A name makes its own Talk control.
  # As selection.ts `width`: every link counts for the ranking, one into a shut-out dialogue too, but
  # only a dialogue that can open ties.
  defp guessed(open, next, live_keys) do
    talked = Enum.reject(open, fn {_, d} -> d["entry"] || d["keyword"] end)
    looped = Enum.filter(talked, fn {_, d} -> loop_tie?(d["key"], next, live_keys) end)

    for {rel, d} <- Enum.uniq(looped ++ tied(talked)) do
      warning("ENTRY_GUESSED", rel, ["npc"], d)
    end
  end

  # fall_through.ts `onward`: a default Talk whose entries all fail opens the first dialogue of their speaker
  # that a free choice leads to, nearest first, the entries pooled. More than one is a guess; the warning
  # names, on the speaker's first shut entry, the ones it can open: each in try order up to the first that
  # always opens (no condition on its way or itself), and on through what they lead to when none does.
  defp fall_through(open, sorted, hidden?) do
    opens? = &opens?(&1, hidden?)
    by_key = Map.new(sorted, fn {_, d} -> {d["key"], d} end)
    seen = for {_, d} <- open, do: d["key"]

    for [{rel, _} | _] = group <- shut_groups(open, opens?),
        picks = guess(Enum.map(group, &elem(&1, 1)), by_key, seen, opens?),
        picks != [] do
      warning("ENTRY_GUESSED", rel, ["npc"], %{"key" => Enum.join(picks, " or ")})
    end
  end

  # The entries of each speaker that Talk can fall through from, in key order. A speaker with a policy-less
  # entry that offers a choice is out: `spokenBy` opens that one when the rest fail, and no fall-through runs.
  defp shut_groups(open, opens?) do
    always = for {_, d} <- open, opens?.(d), do: d["npc"]
    shut = for {_, d} = e <- open, shut?(d), d["npc"] not in always, do: e
    shut |> Enum.group_by(fn {_, d} -> d["npc"] end) |> Map.values()
  end

  # `spokenBy`: no policy of its own and a choice with none that `offered` keeps (it teaches no hidden
  # skill), so it always opens (a keyword or `entry: false` one never for Talk).
  defp opens?(d, hidden?) do
    !d["policy"] && !d["keyword"] && !set?(d) &&
      Enum.any?(d["choices"], fn {_, c} -> !c["policy"] && !teaches_hidden?(c, hidden?) end)
  end

  defp teaches_hidden?(c, hidden?),
    do: Enum.any?(c["steps"] || [], &(&1["op"] == "skill.acquire" && hidden?.(&1["skill"])))

  defp shut?(d), do: d["policy"] && !d["name"] && !d["keyword"]
  defp set?(d), do: d["entry"] == false

  # Down a line of shut dialogues to the first with more than one way on: the ones it can open, or `[]`.
  # `seen` (entries and shut dialogues passed) are tried already, as `tried.includes` in `spokenBy`.
  defp guess(shut, by_key, seen, opens?) do
    case free_links(shut, by_key, seen, &free?/1) do
      [_, _ | _] = links ->
        upto_sure(links, shut, by_key, seen, opens?)

      [only] ->
        if by_key[only]["policy"],
          do: guess([by_key[only]], by_key, [only | seen], opens?),
          else: []

      [] ->
        []
    end
  end

  # The links in try order up to the first that always opens: reached by a choice with no policy. With none sure,
  # `spokenBy` goes on to what the unnamed ones that may fail lead to (one behind a policy may be untried yet).
  defp upto_sure(links, shut, by_key, seen, opens?) do
    sure = free_links(shut, by_key, seen, &(free?(&1) and !&1["policy"]))
    {maybe, rest} = Enum.split_while(links, &(&1 not in sure or !opens?.(by_key[&1])))
    more = if rest == [], do: beyond(maybe, sure, by_key, seen, opens?), else: Enum.take(rest, 1)
    Enum.uniq(Enum.reject(maybe, &set?(by_key[&1])) ++ more)
  end

  defp beyond(maybe, sure, by_key, seen, opens?) do
    failed = for k <- maybe, !opens?.(by_key[k]), !by_key[k]["name"], do: by_key[k]
    seen = seen ++ Enum.filter(maybe, &(&1 in sure or !opens?.(by_key[&1])))
    deeper = free_links(failed, by_key, seen, &free?/1)
    if deeper == [], do: [], else: upto_sure(deeper, failed, by_key, seen, opens?)
  end

  # What shut dialogues fall through to, as `tried` grows in `spokenBy`: their links. An `entry: false` one never
  # opens: its links join the next level's, a named or dead-end one is dropped, a level of only those passes on.
  defp free_links(shut, by_key, seen, way?) do
    level = shut |> Enum.flat_map(&ways_on(&1, by_key, seen, way?)) |> Enum.uniq()
    seen = seen ++ level
    level = Enum.filter(level, &(!set?(by_key[&1]) or on?(by_key[&1], by_key, seen, way?)))
    all_sets? = level != [] and Enum.all?(level, &set?(by_key[&1]))
    if all_sets?, do: free_links(Enum.map(level, &by_key[&1]), by_key, seen, way?), else: level
  end

  defp on?(d, by_key, seen, way?), do: !d["name"] and free_links([d], by_key, seen, way?) != []

  defp ways_on(d, by_key, seen, way?) do
    for {_, c} <- Enum.sort(d["choices"]),
        way?.(c),
        c["then"] not in seen,
        by_key[c["then"]]["npc"] == d["npc"],
        do: c["then"]
  end

  defp free?(c) do
    not Enum.any?(@gates, &c[&1]) and Enum.all?(c["steps"] || [], &(&1["op"] in @free_steps))
  end

  defp loop_tie?(k, next, live_keys) do
    k_width = elem(rank(k, next), 0)

    Enum.any?(walk(Map.get(next, k, []), next, MapSet.new()), fn o ->
      o != k and o in live_keys and k in walk(next[o], next, MapSet.new()) and
        elem(rank(o, next), 0) == k_width
    end)
  end

  defp tied(talked) do
    talked
    |> Enum.group_by(fn {_, d} -> d["npc"] end)
    |> Enum.flat_map(fn {_, group} ->
      group
      |> Enum.reverse()
      |> Enum.drop_while(fn {_, d} -> d["name"] end)
      |> Enum.drop(1)
      |> Enum.reverse()
      |> Enum.reject(fn {_, d} -> d["policy"] end)
      |> Enum.take(1)
    end)
  end

  defp warning(code, rel, path, d) do
    diag(code, at(rel, path), %{"target" => d["key"]}) |> Map.put("severity", "warning")
  end

  defp unreachable?(d, speakers, next) do
    d["npc"] not in speakers and d["key"] in walk(next[d["key"]], next, MapSet.new())
  end

  @doc "The dialogues a talk or a word opens, as selection.ts entries: none leads to it, or marked `entry`, or a closed loop's head."
  @spec entries([{String.t(), map()}]) :: [{String.t(), map()}]
  # A head leads to the most other dialogues, first by key on a tie. A shut-out dialogue is no way into what it links to.
  def entries(all) do
    {sorted, next} = graph(all)
    live = for {_, d} <- live(sorted), do: d
    roots = roots(live, next)
    wanted = MapSet.new(roots ++ heads(live, roots, next))
    for {_, d} = e <- sorted, d["key"] in wanted, do: e
  end

  defp roots(live, next) do
    named = next |> Map.values() |> List.flatten() |> MapSet.new()
    for d <- live, d["entry"] || d["key"] not in named, do: d["key"]
  end

  # A speaker's marked dialogue shuts out their others, keyword ones aside; `entry: false` never opens by itself.
  defp live(sorted) do
    claimed = for {_, d} <- sorted, d["entry"], into: MapSet.new(), do: d["npc"]

    Enum.filter(sorted, fn {_, d} ->
      d["entry"] != false && (d["entry"] || d["keyword"] || d["npc"] not in claimed)
    end)
  end

  defp heads(live, roots, next) do
    reached = walk(roots, next, MapSet.new())
    rest = for d <- live, d["key"] not in reached, do: d["key"]
    from = Map.new(rest, &{&1, walk([&1], next, MapSet.new())})

    Enum.filter(rest, fn k ->
      Enum.all?(rest, fn o ->
        o == k or k not in from[o] or (o in from[k] and rank(k, next) < rank(o, next))
      end)
    end)
  end

  defp rank(k, next) do
    {-(next[k] |> Enum.filter(&(&1 != k and is_map_key(next, &1))) |> Enum.uniq() |> length()), k}
  end

  defp links(d) do
    for {_, c} <- d["choices"], f <- ~w(then then_failed), k = c[f], do: k
  end

  defp walk(keys, next, seen) do
    Enum.reduce(keys, seen, fn k, acc ->
      if k in acc, do: acc, else: walk(Map.get(next, k, []), next, MapSet.put(acc, k))
    end)
  end

  # Why a `then` cannot go there, in data for the writer's sentence; nil when it can.
  defp unlinkable(t, o, d) do
    into = Enum.find(~w(keyword quest riddle), &t[&1])
    out = Enum.find(~w(quest riddle), &d[&1])

    cond do
      into -> %{"why" => "then_into", "target" => t["key"], "part" => into}
      o["patrol"] -> %{"why" => "then_out_of", "part" => "patrol"}
      out -> %{"why" => "then_out_of", "part" => out}
      true -> nil
    end
  end

  defp link(rel, path, target, o, d, ctx) do
    found = Enum.find(for({_, {_, [], t}} <- ctx.defs["dialogue"], do: t), &(&1["key"] == target))

    case {target, found} do
      {"end", nil} ->
        []

      {"end", _} ->
        [diag("OUTCOME_MISMATCH", at(rel, path))]

      {_, nil} ->
        [diag("UNRESOLVED_REFERENCE", at(rel, path), %{"target" => target})]

      {_, t} ->
        case unlinkable(t, o, d) do
          nil -> elsewhere(rel, path, t, d, ctx)
          data -> [diag("OUTCOME_MISMATCH", at(rel, path), data)]
        end
    end
  end

  defp elsewhere(rel, path, t, d, ctx) do
    with {_, _, from} <- resolve(d["npc"], "npc", ctx.m, ctx.defs),
         {_, _, to} <- resolve(t["npc"], "npc", ctx.m, ctx.defs),
         true <- from["room"] != to["room"] do
      [diag("SPEAKER_ELSEWHERE", at(rel, path)) |> Map.put("severity", "warning")]
    else
      _ -> []
    end
  end
end
