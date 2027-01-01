# size: allow 406, moves (loka-yv6fu.2), a reaction's source-only once/cooldown lowering is call wiring and the write refusal joins the diagnostic list (pun_kt2b), the source schema accessors, a reaction's lint-only silent mark stripped on compile, craft consume expansion, ancestry, static map, status source, levelling settings, replenish, trail, theft, asks, speech, construction, mounts, timers wiring and the refused-bundle reference hold join the existing compiler boundary
defmodule Loka.Content.Compiler do
  @moduledoc "Validates source files and builds the CompiledCartridge (05 §3–§8, 06 §20–21)."
  alias Loka.Content.{
    Ancestries,
    Artifact,
    Resolve,
    Construction,
    Dialogues,
    Quests,
    Reactions,
    ScriptedActions,
    Replenish,
    Requires
  }

  alias Loka.Content.{
    Combat,
    Derived,
    Ending,
    Entities,
    Levelling,
    Position,
    Resources,
    Scenes,
    Water
  }

  alias Loka.Core.Contracts
  import Loka.Content.Source, only: [diag: 2, at: 2, schema: 4, ref: 3, of_kind: 2]
  import Loka.Content.Refs, only: [owners: 2, owned: 3]

  # manifest settings, beside entry, calendar and world
  @v2_settings ~w(chapters ancestries alternates speech)
  @engine_facts [
    Scenes,
    Loka.Content.Skills,
    Loka.Content.Trails,
    Loka.Content.DialogueOnce,
    Loka.Content.DialogueAsked,
    Loka.Content.ReactionOnce
  ]
  @facts_file %{
    "description" =>
      "World and player state tracked by key: true-or-false values, words from a list and whole numbers that remember progress and choices.",
    "type" => "object",
    "properties" => %{"facts" => %{"type" => "object", "additionalProperties" => %{}}},
    "required" => ["facts"],
    "additionalProperties" => false
  }

  @doc """
  The CompiledCartridge and its warnings, or all diagnostics (unsorted), `loaded` (the load
  diagnostics) included.
  """
  @spec compile([{String.t(), term(), term()}], [map()], [map()]) ::
          {:ok, map(), [map()]} | {:error, [map()]}
  def compile(files, loaded, registry) do
    {manifest, located, d1} = manifest(of(files, :manifest), registry)
    {defs, d2, reserved} = definitions(files, manifest)
    {located, v2, d3} = world_content(files, manifest, defs, located)

    case split(
           [loaded, d1, d2, d3, checks(manifest, defs, v2, located, registry, reserved)],
           files
         ) do
      {warnings, []} ->
        {:ok, Artifact.cartridge(manifest, defs, v2, located), warnings}

      {_, errors} ->
        {:error, errors}
    end
  end

  defp world_content(files, manifest, defs, located) do
    {text, d3} = text(of(files, :text))
    {positions, d4} = Loka.Content.Layout.source(of(files, :layout), manifest, defs)
    located = Loka.Content.Layout.settings(located, positions)
    {located, {elem(located, 0), text || %{}}, d3 ++ d4}
  end

  # {warnings, errors}; a refused bundle or actions/ file holds back UNRESOLVED_REFERENCE (Area
  # bundles), except an action's own: an action refused by its extends must not build.
  defp split(lists, files) do
    bundle? = Enum.any?(files, &match?({_, :area, :invalid}, &1))
    actions = for {rel, {:action, _, _}, :invalid} <- files, do: Path.rootname(rel) <> "."
    held? = &(bundle? or (actions != [] and not String.starts_with?(&1, actions)))

    lists
    |> Enum.concat()
    |> Enum.reject(&(&1["code"] == "UNRESOLVED_REFERENCE" and held?.(&1["path"])))
    |> Enum.split_with(&(&1["severity"] == "warning"))
  end

  # ponytail: one ordered check list; row 33 theft and row FD7 asks join it. # credo:disable-for-next-line /ABCSize|CyclomaticComplexity/
  defp checks(manifest, defs, v2, located, registry, reserved) do
    Enum.concat([
      Loka.Content.Calendar.check(elem(located, 1)["calendar"] || %{}, defs, manifest),
      Loka.Content.Alternates.check(manifest, defs, located, {v2, registry}),
      Resources.check(manifest, defs, v2, located, registry),
      Entities.carry(manifest, defs, located),
      Loka.Content.Fuel.check(manifest, defs),
      Loka.Content.Commerce.check(manifest, defs),
      Loka.Content.Topics.check(manifest, defs, v2),
      Loka.Content.Liquids.check(manifest, defs, v2),
      Loka.Content.Population.check(manifest, defs, v2, located),
      Loka.Content.Services.check(manifest, defs, v2),
      timed_checks(manifest, defs, v2, located),
      Loka.Content.Transports.check(manifest, defs, v2),
      Water.check(manifest, defs, located, v2),
      Loka.Content.Skills.check(manifest, defs, located, elem(v2, 1)),
      Loka.Content.Death.check(manifest, defs, located, v2),
      Loka.Content.Combat.check(manifest, defs, located, v2),
      Loka.Content.Theft.check(manifest, defs, located, v2),
      Loka.Content.Mounts.check(manifest, defs, located),
      Loka.Content.Asks.check(manifest, defs),
      Loka.Content.Emotes.check(manifest, defs, v2, registry),
      Resolve.check(manifest, defs, registry),
      Resolve.rooms(manifest, defs, v2, registry),
      ScriptedActions.check(manifest, defs, v2, registry),
      Quests.check(manifest, defs, v2, registry),
      Reactions.check(manifest, defs, v2, registry),
      Dialogues.check(manifest, defs, v2, located, registry),
      Loka.Content.Links.check(defs, v2),
      final_checks(manifest, defs, v2, located, registry, reserved)
    ])
  end

  # Food, bleed, status and moves, one call to keep `checks` within ABC.
  defp timed_checks(manifest, defs, v2, {_, settings}),
    do:
      Loka.Content.Food.check(manifest, defs, v2) ++
        Loka.Content.Bleed.check(manifest, defs, v2) ++
        Loka.Content.Status.check(manifest, defs, v2, settings) ++
        Loka.Content.Moves.check(manifest, defs, settings, elem(v2, 1))

  defp final_checks(manifest, defs, v2, located, registry, reserved),
    do:
      Loka.Content.BellCue.check(manifest, defs, located, v2) ++
        Position.check(manifest, defs, elem(located, 1), reserved) ++
        Loka.Content.Trails.check(manifest, defs, v2, located, registry) ++
        Loka.Content.Spells.check(manifest, defs, registry, elem(located, 1)) ++
        Scenes.check(manifest, defs, v2, registry) ++
        Ancestries.check(manifest, defs, located, elem(v2, 1)) ++
        Loka.Content.Standing.check(manifest, defs) ++
        Loka.Content.Replenish.check(manifest, defs) ++
        Loka.Content.Timers.check(defs, located) ++
        Loka.Content.Delayed.check(manifest, defs, Resolve.trees(defs)) ++
        Loka.Content.Construction.check(manifest, defs, v2, located, registry) ++
        Loka.Content.AreaRules.check(manifest, defs) ++ Ending.check(manifest, defs, located, v2)

  # cartridge.json calendar is owned by calendar@1.
  defp calendar(m, cal, registry) when cal != nil do
    required = {m["requires"]["capabilities"], owners(registry, ["definitions"])}
    owned(at("cartridge.json", ["calendar"]), "calendar", required)
  end

  defp calendar(_, _, _), do: []

  defp of(files, kind), do: for({rel, ^kind, v} <- files, do: {rel, v})

  defp manifest([], _), do: {nil, {nil, %{}}, [diag("MISSING_MANIFEST", "cartridge")]}
  defp manifest([{_, :invalid}], _), do: {nil, {nil, %{}}, []}

  # cartridge.json is the CartridgeManifest plus the optional entry room (00a §12), calendar and
  # world (WorldSettings) and chapters; settings travel beside the manifest in the cartridge.
  defp manifest([{rel, m}], registry) do
    defs = Loka.Content.Source.contracts()

    file = manifest_file(defs)

    case validated(rel, [], "ManifestFile", m, Map.put(defs, "ManifestFile", file)) do
      [] ->
        {extra, manifest} = Map.split(m, ~w(entry calendar world) ++ @v2_settings)
        located = {ref(extra["entry"], "room", m), settings(extra, m)}
        diags = Requires.check(rel, manifest, registry)
        manifest = requires(manifest, extra)
        {manifest, located, diags ++ calendar(manifest, extra["calendar"], registry)}

      diags ->
        {nil, {nil, %{}}, diags}
    end
  end

  defp requires(m, extra),
    do: m |> Position.requires() |> Scenes.requires() |> Ending.requires(extra)

  @doc false
  def manifest_file(defs) do
    v2 = defs["CompiledCartridge"]["properties"]

    defs["CartridgeManifest"]
    |> put_in(["properties", "entry"], %{
      "description" => "The room a fresh world puts the player's body in.",
      "$ref" => "DefinitionRef"
    })
    |> put_in(["properties", "calendar"], %{
      "description" =>
        "The game's clock: hours in a day, parts of the day, moon, seasons and weather.",
      "$ref" => "Calendar"
    })
    |> put_in(["properties", "world"], %{
      "description" => "Settings for the whole world: combat, death, movement, water and more.",
      "$ref" => "WorldSettings"
    })
    |> Map.update!("properties", &Map.merge(&1, Map.take(v2, @v2_settings)))
  end

  # alternates (text keys) and speech (words) are no references: kept out of expand.
  defp settings(extra, m),
    do:
      Map.drop(extra, ["entry", "alternates", "speech"])
      |> Water.settings(m)
      |> Derived.settings(m)
      |> Levelling.settings(m)
      |> Combat.settings(m)
      |> Loka.Content.Theft.settings(m)
      |> Loka.Content.Mounts.settings(m)
      |> Resolve.expand(m)
      |> Map.merge(Map.take(extra, ["alternates", "speech"]))

  # text.json is the TextCatalog; nil when absent, :unknown when rejected (keys then unresolved).
  defp text([]), do: {nil, []}
  defp text([{_, :invalid}]), do: {:unknown, []}

  defp text([{rel, t}]) do
    case validated(rel, [], "TextCatalog", t) do
      [] -> {t, []}
      diags -> {:unknown, diags}
    end
  end

  @kinds [
    {"action", :action, "ActionDefinition"},
    {"room", :room, "RoomDefinition"},
    {"item", :item, "ItemDefinition"},
    {"npc", :npc, "NpcDefinition"},
    {"scripted_action", :scripted_action, "ScriptedAction"},
    {"barrier", :barrier, "BarrierDefinition"},
    {"quest", :quest, "QuestDefinition"},
    {"reaction", :reaction, "ReactionRule"},
    {"dialogue", :dialogue, "DialogueDefinition"},
    {"scene", :scene, "SceneDefinition"},
    {"skill", :skill, "SkillDefinition"},
    {"topic", :topic, "TopicDefinition"},
    {"liquid", :liquid, "LiquidDefinition"},
    {"population", :population, "PopulationPlan"},
    {"replenish", :replenish, "ReplenishPlan"},
    {"service", :service, "ServiceDefinition"},
    {"transport", :transport, "TransportDefinition"},
    {"bleed", :bleed, "BleedDefinition"},
    {"status", :status, "StatusDefinition"},
    {"structure", :structure, "StructureDefinition"},
    {"emote", :emote, "EmoteDefinition"}
  ]

  @doc false
  def kind_contracts, do: @kinds
  @doc false
  def facts_file, do: @facts_file

  # credo:disable-for-next-line /ABCSize|CyclomaticComplexity/
  defp definitions(files, m) do
    {facts, d0} = facts(of(files, :facts))
    {facts, d4} = Position.facts(facts, m)
    {resources, d1} = Resources.load(of(files, :resources))
    {attributes, d3} = Resources.attributes(of(files, :attributes))
    {defs, d2} = kinds(files, m)
    {facts, d5} = Enum.reduce(@engine_facts, {facts, []}, &engine_facts(&1, &2, m, defs))
    loaded = %{"fact" => facts, "resource" => resources, "attribute" => attributes}
    # Read the authored `once`/`cooldown` here: the lowering drops them and their steps are
    # indistinguishable from the author's own afterwards.
    reserved = Loka.Content.ReactionOnce.names(defs)
    defs = Loka.Content.DialogueOnce.lower(defs) |> then(&Loka.Content.ReactionOnce.lower(&1, m))

    {Map.merge(expanded(defs, m), loaded), Enum.concat([d0, d1, d2, d3, d4, d5]), reserved}
  end

  # The facts a module adds for its own declarations (@engine_facts: scene, skill, trail, once).
  defp engine_facts(mod, {facts, ds}, m, defs),
    do: with({facts, d} <- mod.facts(facts, m, defs), do: {facts, ds ++ d})

  # The one-file-per-definition kinds (@kinds), the story points their claims derive, diagnostics.
  defp kinds(files, m) do
    loaded = for {kind, file, contract} <- @kinds, do: {kind, files(files, file, contract)}

    ds = for {_, {_, ds}} <- loaded, d <- ds, do: d
    Dialogues.points({Map.new(loaded, fn {kind, {ds, _}} -> {kind, ds} end), ds}, m)
  end

  # Short references become full ones once a valid manifest names the cartridge; without one
  # the build fails anyway and reference checks are skipped.
  defp expanded(defs, nil), do: Loka.Content.DialogueAsked.lower(defs)

  defp expanded(defs, m) do
    for {kind, ds} <- Loka.Content.DialogueAsked.lower(defs), into: %{} do
      {kind, Map.new(ds, fn {k, d} -> {k, expand(d, m)} end)}
    end
  end

  defp expand({rel, steps, v}, m),
    do: {rel, steps, v |> Resolve.expand(m) |> Construction.expand(m) |> Replenish.consume(m)}

  defp expand(:invalid, _), do: :invalid

  defp files(files, kind, contract),
    do: collect(for {k, r, v} <- of_kind(files, kind), do: {k, definition(r, [], k, v, contract)})

  # {key => definition | :invalid, diagnostics}. An invalid definition stays known, so a
  # reference to it resolves instead of adding a second, false cause (08 §6); any
  # diagnostic stops the build, so :invalid never reaches the artifact.
  defp collect(results) do
    {Map.new(results, fn
       {k, {:ok, d}} -> {k, d}
       {k, {:error, _}} -> {k, :invalid}
     end), for({_, {:error, ds}} <- results, d <- ds, do: d)}
  end

  # facts.json: {"facts": {authored name: FactSpec without key}}; each . in a name becomes _.
  # A present but rejected facts.json leaves the fact namespace :unknown, so fact
  # references are not resolved against it.
  defp facts([]), do: {%{}, []}
  defp facts([{_, :invalid}]), do: {:unknown, []}

  defp facts([{rel, file}]) do
    case validated(
           rel,
           [],
           "FactsFile",
           file,
           Map.put(Contracts.defs(), "FactsFile", @facts_file)
         ) do
      [] -> named_facts(rel, file["facts"])
      diags -> {:unknown, diags}
    end
  end

  defp named_facts(rel, named) do
    entries = for {name, spec} <- named, do: {String.replace(name, ".", "_"), name, spec}
    {facts, diags} = collect(Enum.map(entries, &fact(rel, &1)))
    defaults = for {_, {_, at, spec}} <- facts, d <- default(rel, at, spec), do: d
    {facts, diags ++ defaults ++ collisions(rel, entries)}
  end

  defp fact(rel, {key, name, spec}),
    do: {key, definition(rel, ["facts", name], key, spec, "FactSpec")}

  defp collisions(rel, entries) do
    for {_, [_, _ | _] = group} <- Enum.group_by(entries, &elem(&1, 0)),
        {_, name, _} <- group,
        do: diag("FACT_NAME_COLLISION", at(rel, ["facts", name]))
  end

  defp default(rel, steps, %{"value_type" => t}) do
    d = t["default"]

    ok =
      case t["type"] do
        "enum" -> d in t["values"]
        "int" -> d >= Map.get(t, "minimum", d) and d <= Map.get(t, "maximum", d)
        "bool" -> true
      end

    if ok,
      do: [],
      else: [diag("FACT_DEFAULT_INVALID", at(rel, steps ++ ["value_type", "default"]))]
  end

  # The key comes from the file stem or fact name, so an authored key is UNKNOWN_FIELD.
  defp definition(_, _, _, :invalid, _), do: {:error, []}

  defp definition(rel, steps, key, value, contract) do
    keyed = with_key(value, key)

    case authored_key(rel, steps, value) ++
           validated(rel, steps, "Key", key) ++ body(rel, steps, contract, keyed) do
      [] when contract == "ReactionRule" -> {:ok, {rel, steps, Map.delete(keyed, "silent")}}
      [] -> {:ok, {rel, steps, keyed}}
      diags -> {:error, diags}
    end
  end

  # Discard only key errors already reported against Key; definitions may narrow it.
  defp body(rel, steps, contract, value) do
    Enum.reject(
      validated(rel, steps, contract, value),
      &(&1["path"] == at(rel, steps ++ ["key"]) and
          validated(rel, steps, "Key", value["key"]) != [])
    )
  end

  defp with_key(value, key) when is_map(value), do: Map.put(value, "key", key)
  defp with_key(value, _), do: value

  defp authored_key(rel, steps, %{"key" => _}),
    do: [diag("UNKNOWN_FIELD", at(rel, steps ++ ["key"]))]

  defp authored_key(_, _, _), do: []

  defp validated(rel, steps, contract, value, defs \\ Loka.Content.Source.contracts()) do
    case Contracts.detailed(contract, value, defs) do
      :ok -> []
      {:error, es} -> schema(rel, steps, value, es)
    end
  end
end
