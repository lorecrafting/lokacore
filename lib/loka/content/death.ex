defmodule Loka.Content.Death do
  @moduledoc "Corpse templates and shrine settings."
  import Loka.Content.Source, only: [diag: 2, diag: 3, diag: 4, at: 2, ref: 3]
  import Loka.Content.Refs, only: [reference: 6, resolve: 4]
  alias Loka.Content.Entities

  def expand(death, m) do
    death
    |> Map.update!("player_corpse", &ref(&1, "item", m))
    |> Map.update!("npc_corpse", &ref(&1, "item", m))
    |> Map.update!("shrine", &ref(&1, "room", m))
  end

  @doc "Expands an NPC's drop items (toolbox row 8), then its services."
  def npc(%{"drops" => drops} = n, m) do
    expanded = for d <- drops, do: Map.update!(d, "item", &ref(&1, "item", m))
    Loka.Content.Services.npc(%{n | "drops" => expanded}, m)
  end

  def npc(n, m), do: Loka.Content.Services.npc(n, m)

  def check(nil, _, _, _), do: []

  def check(m, defs, {_, settings}, v2) do
    death = get_in(settings, ["world", "death"])

    templates(m, defs, death) ++
      drops(m, defs, death) ++
      if(death,
        do:
          settings(m, defs, death) ++
            penalty(death["penalty"], settings, v2) ++
            narration(death["narration"], v2) ++
            revival(death["revival"], v2) ++
            decay(m, death) ++ waking(m, death) ++ place(death, v2),
        else: []
      )
  end

  # loka-3w3q: the authored fall and waking lines resolve in text.
  defp narration(nil, _), do: []

  defp narration(words, {_, text}) do
    for {field, key} <- words,
        text != :unknown and not is_map_key(text, key),
        do: diag("UNRESOLVED_REFERENCE", "cartridge.world.death.narration." <> field)
  end

  # loka-kgd.206: every revival line resolves in text.
  defp revival(nil, _), do: []

  defp revival(%{"lines" => lines}, {_, text}) do
    for {key, i} <- Enum.with_index(lines),
        text != :unknown and not is_map_key(text, key),
        do: diag("UNRESOLVED_REFERENCE", "cartridge.world.death.revival.lines[#{i}]")
  end

  # Corpse decay (owner decision 2026-11-02): a job whose sink is food@1's consumed holder.
  defp decay(m, death) do
    for field <- ~w(npc_corpse_decay player_corpse_decay),
        is_map_key(death, field),
        c <- ~w(schedule food),
        m["requires"]["capabilities"][c] != 1,
        do:
          diag("UNDECLARED_CAPABILITY", "cartridge.world.death." <> field, %{"capability" => c}, [
            c <> "@1"
          ])
  end

  # loka-czoln: the wait before the player wakes is a job the real clock reaches; any other profile
  # never runs it.
  defp waking(m, %{"wake_after" => _}) do
    path = "cartridge.world.death.wake_after"

    elapsed =
      if get_in(m, ["time_policy", "profile"]) == "real_elapsed",
        do: [],
        else: [diag("INVALID_TIME_POLICY", path)]

    schedule =
      if m["requires"]["capabilities"]["schedule"] == 1,
        do: [],
        else: [
          diag("UNDECLARED_CAPABILITY", path, %{"capability" => "schedule"}, ["schedule@1"])
        ]

    elapsed ++ schedule
  end

  defp waking(_, _), do: []

  # loka-dsq9y.3: {place} in the waking line is the room the body lies in; a body gone first lies in none,
  # and of two jobs due at one time either may run first.
  defp place(
         %{
           "wake_after" => wake,
           "player_corpse_decay" => decay,
           "narration" => %{"woke" => key}
         },
         {_, %{} = text}
       )
       when decay <= wake do
    if String.contains?(text[key] || "", "{place}"),
      do: [bad("cartridge.world.death.narration.woke")],
      else: []
  end

  defp place(_, _), do: []

  # Toolbox row 47: an experience penalty needs world.levelling and its narration in text.
  defp penalty(%{"experience" => lost}, settings, {_, text}) do
    path = "cartridge.world.death.penalty.experience"
    levelling = if get_in(settings, ["world", "levelling"]), do: [], else: [bad(path)]

    levelling ++
      if text == :unknown or is_map_key(text, lost["narration"]),
        do: [],
        else: [diag("UNRESOLVED_REFERENCE", path <> ".narration")]
  end

  defp penalty(_, _, _), do: []

  # Toolbox row 8: each drop names a distinct item its NPC holds at genesis.
  defp drops(m, defs, death) do
    tables = for {key, {rel, _, %{"drops" => _} = npc}} <- defs["npc"] || %{}, do: {key, rel, npc}

    Enum.flat_map(tables, &drop_table(&1, m, defs, death))
  end

  defp drop_table({key, rel, %{"drops" => list} = npc}, m, defs, death) do
    table = {rel, %{"in" => "npc", "npc" => ref(key, "npc", m)}, Enum.map(list, & &1["item"])}

    # Only combat kills an NPC: a table needs world.death and a genesis (not template) NPC whose
    # hp has gain 0, since a regenerating NPC would revive holding its failed drops and re-roll.
    owner =
      if death && get_in(npc, ["hp", "gain"]) == 0 && !npc["spawn_template"],
        do: [],
        else: [bad(at(rel, ["drops"]))]

    owner ++ Enum.flat_map(Enum.with_index(list), &drop(&1, table, m, defs))
  end

  defp drop({d, i}, {rel, held, items}, m, defs) do
    reference(rel, ["drops", i], {"item", "item"}, d, m, defs) ++
      if d["item"] in Enum.take(items, i) or location(d, m, defs, held) != held,
        do: [bad(at(rel, ["drops", i]))],
        else: []
  end

  # An unresolved item reports UNRESOLVED_REFERENCE only.
  defp location(d, m, defs, held) do
    case resolve(d["item"], "item", m, defs) do
      {_, _, item} -> item["location"]
      _ -> held
    end
  end

  defp templates(m, defs, death) do
    Enum.flat_map(Entities.all(defs), &template(&1, m, defs, death))
  end

  # ponytail: the one corpse template check keeps its population exception beside death validation. # credo:disable-for-next-line /ABCSize|CyclomaticComplexity/
  defp template({"item", rel, %{"location" => %{"in" => "template"}} = i}, m, defs, death) do
    item_ref = ref(i["key"], "item", m)
    corpse = death != nil and item_ref in [death["player_corpse"], death["npc_corpse"]]

    population_roles =
      for {_, {_, _, b}} <- defs["population"] || %{},
          b != :invalid,
          b["item"] == item_ref or b["corpse"] == item_ref,
          do: if(b["corpse"] == item_ref, do: :corpse, else: :loot)

    if(corpse or population_roles != [], do: [], else: [bad(at(rel, ["location"]))]) ++
      if(corpse or :corpse in population_roles,
        do: if(i["container"] == true, do: [], else: [bad(at(rel, ["container"]))]),
        else: if(i["container"] == nil, do: [], else: [bad(at(rel, ["container"]))])
      ) ++
      for(f <- ~w(capacity slot barrier), is_map_key(i, f), do: bad(at(rel, [f])))
  end

  defp template({"item", rel, %{"location" => %{"in" => "item", "item" => r}}}, m, defs, _) do
    case resolve(r, "item", m, defs) do
      {_, _, %{"location" => %{"in" => "template"}}} -> [bad(at(rel, ["location", "item"]))]
      _ -> []
    end
  end

  defp template(_, _, _, _), do: []

  defp settings(m, defs, d) do
    refs =
      for {field, kind} <- [{"shrine", "room"}, {"player_corpse", "item"}, {"npc_corpse", "item"}],
          error <- reference("cartridge.json", ["world", "death"], {field, kind}, d, m, defs),
          do: error

    requirements(m) ++ refs ++ values(m, defs, d)
  end

  defp values(m, defs, d) do
    kinds =
      for field <- ~w(player_corpse npc_corpse),
          {_, _, item} <- [resolve(d[field], "item", m, defs)],
          item["location"]["in"] != "template",
          do: bad("cartridge.world.death." <> field)

    distinct =
      if d["player_corpse"] == d["npc_corpse"],
        do: [bad("cartridge.world.death.npc_corpse")],
        else: []

    kinds ++ distinct ++ restoration(defs, d)
  end

  defp restoration(defs, d) do
    # A refused pool has its own line; its restore amount has no numbers to be wrong against.
    for pool <- ~w(hp mv),
        defs["resource"][pool] != :invalid,
        not restore_valid?(defs["resource"][pool], d["restore"][pool]),
        do: bad("cartridge.world.death.restore." <> pool)
  end

  defp requirements(m) do
    for c <- ~w(death containment position),
        m["requires"]["capabilities"][c] != 1,
        do:
          diag("UNDECLARED_CAPABILITY", "cartridge.world.death", %{"capability" => c}, [
            c <> "@1"
          ])
  end

  defp restore_valid?({_, _, spec}, amount),
    do: amount >= spec["minimum"] and amount <= spec["maximum"]

  defp restore_valid?(_, _), do: false
  defp bad(path), do: diag("SCHEMA_VIOLATION", path, %{"error" => "invalid_value"})
end
