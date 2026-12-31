defmodule Loka.Content.Lint do
  @moduledoc """
  Author-time lints for a story cartridge's source (pass-1 analysis rows 1, 3, 5, 6 and 7, with fill sources, plus the label rules: no final period on a
  choice or action label, lowercase status labels, no sentence that opens with a colon label;
  docs/CHECKS.md). Each finding is one line naming the file and key. The loader never runs
  these: a sampler may break them on purpose.
  """

  alias Loka.Content.{DialogueLinks, LintLabels, LintLayout, LintSource, Source}

  @writes ~w(status.apply status.cure fact.assign fact.adjust fact.stamp resource.adjust)
  @always %{"op" => "all", "items" => []}
  @play [source: "nothing puts it in play", sink: "nothing takes it out of play"]

  @doc "The findings for the source directory `dir`."
  @spec run(Path.t()) :: [String.t()]
  def run(dir), do: lint(dir, &findings/1, &LintLayout.run/1)

  @doc "`run/1` without the hints and the rooms no way leads to: what Build's Checks shows (docs/system/build/strip.md)."
  @spec faults(Path.t()) :: [String.t()]
  def faults(dir), do: lint(dir, &(findings(&1) -- hints(&1)), &LintLayout.astray/1)

  @doc "Only the label findings for the source directory `dir` (samplers are checked for these too)."
  @spec labels(Path.t()) :: [String.t()]
  def labels(dir),
    do: lint(dir, &LintLabels.run(&1, Map.get(&1, "text.json", %{})), fn _ -> [] end)

  defp lint(dir, find, layout) do
    {files, _} = Source.load(dir)

    # A missing folder or the parent cartridges folder loads no manifest and would lint clean.
    if !Enum.any?(files, &match?({"cartridge.json", _, %{}}, &1)),
      do: raise(ArgumentError, "#{dir}: no cartridge.json loaded; give a cartridge source folder")

    # ponytail: a bundled definition lints and prints under its root address; upgrade: Source.at/2.
    root = for {rel, kind, v} <- files, is_map(v), into: %{}, do: {lint_rel(rel, kind), v}

    LintLayout.at_real(find.(root), files, dir) ++ layout.(files)
  end

  defp lint_rel(_, {_, key, [dir, _]}), do: dir <> "/" <> key <> ".json"
  # A copy of a bundled behaviour's rule sits at [behaviours, name, reactions, rule].
  defp lint_rel(_, {:reaction, key, p}) when length(p) in [0, 4], do: "reactions/#{key}.json"
  defp lint_rel(rel, _), do: Regex.replace(~r{^areas/[^/]+/(?=[^/]+/)}, rel, "")

  @doc "The findings for decoded source files, keyed by their path relative to the cartridge."
  @spec findings(%{String.t() => map()}) :: [String.t()]
  def findings(files) do
    text = Map.get(files, "text.json", %{})

    files
    |> Enum.sort()
    |> Enum.flat_map(fn {rel, v} -> file(LintLabels.parts(rel), rel, v) ++ always(rel, v, []) end)
    |> Kernel.++(talk(files, text))
    |> Kernel.++(LintLabels.run(files, text))
    |> Kernel.++(items(files, @play))
    |> Kernel.++(same_words(files))
    |> Kernel.++(fills(files))
    |> Kernel.++(Loka.Content.LintPages.run(files, text))
    |> Kernel.++(Loka.Content.LintStory.run(files))
  end

  # Common, and often meant: an item the player may keep, and a rule that says nothing.
  defp hints(files) do
    items(files, Keyword.take(@play, [:sink])) ++
      for {rel, r} <- files,
          ["reactions", _] = parts <- [LintLabels.parts(rel)],
          f <- file(parts, rel, r),
          do: f
  end

  defp file(["actions", _], rel, %{"policy" => p} = r)
       when p != @always and not is_map_key(r, "reason") and not is_map_key(r, "command"),
       do: ["#{rel}: policy refuses with no reason"]

  defp file(["reactions", _], rel, %{"steps" => steps} = r) do
    ops = Enum.map(steps, & &1["op"])

    if Enum.any?(ops, &(&1 in @writes)) and "narrate" not in ops and r["silent"] != true,
      do: ["#{rel}: writes state with no narrate step and no \"silent\": true"],
      else: []
  end

  defp file(["rooms", _], rel, room) do
    titles =
      for {key, %{"readable" => r}} <- Enum.sort(room["details"] || %{}),
          !is_map_key(r, "title"),
          do: "#{rel}: readable details.#{key} has no title"

    details =
      for {key, d} <- Enum.sort(room["details"] || %{}),
          f <- shadowed("#{rel} details.#{key}", d["variants"] || []),
          do: f

    titles ++ shadowed(rel, room["variants"] || []) ++ details
  end

  defp file(["resources.json"], rel, %{"resources" => rs}),
    do: for({key, %{"bands" => b}} <- Enum.sort(rs), top(b), do: "#{rel}: #{key} bands #{top(b)}")

  defp file(["cartridge.json"], rel, %{"world" => %{"bands" => b}}),
    do: if(top(b), do: ["#{rel}: world.bands #{top(b)}"], else: [])

  defp file(_, _, _), do: []

  # Absent is the only way to write "always" for a gate; an optional trigger (hostile) keeps it.
  defp always(rel, %{} = v, at) do
    Enum.flat_map(v, fn
      {k, @always} when k in ~w(policy when qualification) ->
        ["#{rel}: #{Enum.join(at ++ [k], ".")} always holds; omit it"]

      {k, x} ->
        always(rel, x, at ++ [k])
    end)
  end

  defp always(rel, v, at) when is_list(v),
    do: v |> Enum.with_index() |> Enum.flat_map(fn {x, i} -> always(rel, x, at ++ [i]) end)

  defp always(_, _, _), do: []

  # The kernel draws the first band whose cut the percentage reaches, so a lone normal cut at 100
  # shows any value below the maximum in the next band's colour (pass-1 UK).
  defp top([_ | _] = bands) do
    if match?(%{"tone" => "normal"}, Enum.find(bands, &(&1["at_percent"] < 100))),
      do: nil,
      else: "have no normal band below 100%"
  end

  defp top(_), do: nil

  # First match wins, so an earlier variant whose guard terms (an all-guard's items, else the
  # guard itself) are a subset of a later one's always wins over it. ponytail: terms compare by
  # equality, so equivalent but differently written guards pass; a guard evaluator is the upgrade.
  defp shadowed(rel, variants) do
    indexed = Enum.with_index(variants)

    for({v, i} <- indexed, !is_map_key(v, "when"), do: "#{rel}: variants[#{i}] has no when") ++
      for {a, i} <- indexed,
          {b, j} <- indexed,
          i < j,
          Enum.all?(conds(a), &(&1 in conds(b))),
          do: "#{rel}: variants[#{j}] is shadowed by variants[#{i}]"
  end

  defp conds(%{"when" => %{"op" => "all", "items" => items}}), do: items
  defp conds(%{"when" => w}), do: [w]
  # No `when` always holds, so it shadows every later variant.
  defp conds(_), do: []

  # Row 7 (M8c): an item nothing places, stocks, drops or yields never enters play; one nothing
  # eats, consumes, buys back, takes in escrow or asks for never leaves it. Read by field: an id
  # named elsewhere (a guard, a key) is neither.
  defp items(files, kinds) do
    refs = Enum.flat_map(files, fn {rel, v} -> refs(LintLabels.parts(rel), v) end)

    for {"items/" <> name, _} <- Enum.sort(files),
        id = Path.rootname(name),
        {kind, text} <- kinds,
        {kind, id} not in refs,
        do: "items/#{name}: #{text}"
  end

  # Two items in one room whose drawn words match cannot be told apart when the author clicks a
  # line or opens a field: the Book binds words to a key, and two keys claiming them bind to none
  # (`bind/3`; docs/rnd/line-key-binding-2026-11-15.md). Measured over the showcase: 12 such
  # wordings, every one an item variant family, which is nearly always a copy-paste slip.
  # A `room = get_in(...)` clause is itself a filter in a comprehension, so a held item (nil room)
  # drops out before `is_binary(room)` is reached; that guard only catches a malformed room.
  @spec same_words(%{String.t() => map()}) :: [String.t()]
  def same_words(files) do
    files
    |> placed(files)
    |> Enum.group_by(fn {_, room, words} -> {room, words} end)
    |> Enum.flat_map(fn
      {_, [_]} ->
        []

      {{room, words}, same} ->
        names =
          same |> Enum.map(fn {rel, _, _} -> Path.rootname(Path.basename(rel)) end) |> Enum.sort()

        [
          "items/#{hd(names)}.json: draws #{inspect(words)} like " <>
            "#{Enum.join(tl(names), ", ")} in room #{room}"
        ]
    end)
    |> Enum.sort()
  end

  # Each room-placed item with the words it draws: a held item draws no room line, so it cannot
  # collide, and an item whose name is not a text key, or not written yet, draws nothing.
  defp placed(items, files) do
    text = Map.get(files, "text.json", %{})

    for {"items/" <> _ = rel, i} <- items,
        room = get_in(i, ["location", "room"]),
        words = text[i["name"]],
        is_binary(room) and is_binary(words) and String.trim(words) != "~",
        do: {rel, room, words}
  end

  defp refs(["items", name], i) do
    id = Path.rootname(name)
    in_play = i["location"]["in"] != "template"
    for {kind, true} <- [source: in_play, sink: is_map_key(i, "edible")], do: {kind, id}
  end

  defp refs(["replenish", _], r), do: tag(:source, r["items"])

  defp refs(["actions", _], %{"craft" => c}),
    do: tag(:source, c["yield"]["items"]) ++ tag(:sink, c["consume"]["items"])

  defp refs(["npcs", _], n) do
    offers = get_in(n, ["shop", "offers"]) || []
    drops = for d <- n["drops"] || [], do: d["item"]

    # Every offer sells (ShopOffer.sell is required), and the kernel buys back any stocked instance.
    stock = Enum.flat_map(offers, &[&1["item"] | &1["stock"]["items"] || []])
    tag(:source, drops ++ stock) ++ tag(:sink, stock)
  end

  defp refs(["populations", _], p), do: tag(:source, [p["item"], p["corpse"]])

  defp refs(["cartridge.json"], %{"world" => %{"death" => d}}),
    do: tag(:source, [d["player_corpse"], d["npc_corpse"]])

  defp refs(["services", _], %{"benefit" => %{"escrow" => e}}),
    do: tag(:sink, e["items"]) ++ tag(:source, [e["output"]])

  defp refs(["dialogues", _], d),
    do: tag(:sink, for({_, %{"hand_over" => h}} <- d["choices"] || %{}, do: h["item"]))

  defp refs(_, _), do: []

  defp tag(kind, ids), do: for(id <- List.wrap(ids), do: {kind, id})

  # Row 7 fill sources (M8c): a liquid a use or drink service wants needs a vessel that starts
  # with it or a room detail that gives it; a fuel supply a lamp burns only ever drains, so it
  # must start above 0.
  defp fills(files) do
    have = MapSet.new(scan(files, &filled/2))

    for {want, users} <-
          Enum.sort(Enum.group_by(scan(files, &wants/2), &elem(&1, 0), &elem(&1, 1))),
        want not in have,
        do: fill_line(want, users |> Enum.uniq() |> Enum.sort() |> Enum.join(", "))
  end

  defp scan(files, fun),
    do: Enum.flat_map(files, fn {rel, v} -> fun.(LintLabels.parts(rel), v) end)

  defp fill_line({:liquid, id}, users),
    do: "liquids/#{id}.json: #{users} want it; no vessel starts with it and no detail gives it"

  defp fill_line({:fuel, id}, users),
    do: "items/#{id}.json: #{users} burn it; it starts empty and nothing fills it"

  defp filled(["items", _], %{"vessel" => %{"initial" => %{"kind" => k, "quantity" => q}}})
       when q > 0,
       do: [{:liquid, k}]

  defp filled(["items", name], %{"fuel" => %{"kind" => "supply", "initial" => n}}) when n > 0,
    do: [{:fuel, Path.rootname(name)}]

  defp filled(["rooms", _], r),
    do: for({_, %{"liquid_source" => k}} <- r["details"] || %{}, do: {:liquid, k})

  defp filled(_, _), do: []

  defp wants(["actions", name], %{"target" => %{"tool" => %{"liquid" => l}}}),
    do: [{{:liquid, l}, Path.rootname(name)}]

  defp wants(["services", _], %{"benefit" => %{"op" => "drink", "liquid" => l, "vessel" => v}}),
    do: [{{:liquid, l}, v}]

  defp wants(["items", name], %{"fuel" => %{"kind" => "source", "supply" => s}}),
    do: [{{:fuel, s}, Path.rootname(name)}]

  defp wants(_, _), do: []

  # A dialogue with no name of its own is offered as the kernel's default action.talk (UH); a keyword dialogue
  # (speech@1) is spoken, and one an answer leads to is not offered.
  defp talk(files, text) do
    all =
      for {key, rel, d} <- LintSource.units(files, "dialogues"),
          do: {rel, Map.merge(%{"choices" => %{}}, Map.put(d, "key", key))}

    for {rel, d} <- DialogueLinks.entries(all),
        !d["name"] and !d["keyword"] and text["action.talk"] in [nil, ""],
        do: "#{rel}: has no name, and text.json has no action.talk to offer it by"
  end
end
