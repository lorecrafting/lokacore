defmodule Loka.Content.LintDeadQuest do
  @moduledoc """
  Four ways to write a quest that no one can finish (docs/guides/dialogue-cookbook.md, Bring something and hand it over).
  Three were found by playing the prompting audit's small game: the quest's item can be given away, the
  hand-in's reaction looks for the item just handed over, and a talk needs the item before it can
  offer the job. The fourth is a hand-in to a person whose `capacity` the player can use up first.
  Each finding is one line naming its file.
  """

  import Loka.Content.LintSource, only: [walk: 1, units: 2, named: 2]

  @doc "The dead-quest findings for decoded source files, keyed by their path in the cartridge."
  @spec run(%{String.t() => map()}) :: [String.t()]
  def run(files) do
    held =
      for {quest, rel, q} <- units(files, "quests"),
          %{"op" => "has_item"} = m <- walk(q["objective"]),
          do: %{quest: quest, item: named(m, "item"), ends: is_map_key(q, "deadline"), rel: rel}

    given_away(files, held) ++ handed_in(files, held) ++ locked(files) ++ filled(files)
  end

  # Anyone takes any item by plain Give, before the quest starts too. A deadline still ends the quest.
  defp given_away(files, held) do
    for {item, rel, i} <- units(files, "items"),
        i["give_allowed"] != false,
        h <- held,
        h.item == item and not h.ends,
        do:
          "#{rel}: the player can give this away, and then quest #{h.quest} can never finish; " <>
            "add \"give_allowed\": false (a hand_over still works)"
  end

  # A current_state objective is read again when the step runs, after the choice's hand_over.
  defp handed_in(files, held) do
    for {_, rel, %{"on" => %{"event" => "choice_resolved"} = on} = r} <- units(files, "reactions"),
        %{"op" => "quest.resolve"} = step <- walk(r["steps"]),
        h <- held,
        h.quest == named(step, "quest"),
        {_, _, d} <- units(files, "dialogues"),
        named((d["choices"] || %{})[on["choice"]]["hand_over"] || %{}, "item") == h.item,
        do:
          "#{rel}: choice #{on["choice"]} hands over #{h.item}, which quest #{h.quest} still looks for here; " <>
            "name the quest on a dialogue of its own for the hand-in instead"
  end

  # Every choice of a talk needs each item in its roles, the one that accepts the job too.
  defp locked(files) do
    for {_, rel, d} <- units(files, "dialogues"),
        {role, %{"role" => "item"}} <- d["roles"] || %{},
        {choice, %{"accept" => _}} <- d["choices"] || %{},
        do:
          "#{rel}: roles.#{role} is an item, so choice #{choice} cannot accept the job without it; " <>
            "name the item only in the hand-in's dialogue"
  end

  # Anyone takes a plain Give until their `capacity` is reached, and a hand_over needs a place too. Counts only the things
  # that start loose in a room; what a talk, rule, craft or restock may bring first is a guess, so it is left out.
  defp filled(files) do
    world = files["cartridge.json"]["world"] || %{}
    all = Enum.flat_map(files, fn {_, v} -> walk(v) end)

    if world["theft"] || Enum.any?(all, &(&1["op"] == "item.move")),
      do: [],
      else: filled(files, all, world["carry"]["max_grams"] || :infinity)
  end

  defp filled(files, all, most) do
    for {_, rel, d} <- units(files, "dialogues"),
        {choice, %{"hand_over" => h}} <- d["choices"] || %{},
        npc = bound(d, h["to"], "npc"),
        %{"capacity" => n} <- [files["npcs/#{npc}.json"]],
        not emptied?(files, all, npc),
        most_held = holdable(files, npc, bound(d, h["item"], "item"), most),
        most_held >= n,
        do:
          "#{rel}: #{npc}'s capacity is #{n}, and the player can give them other things first, so choice #{choice} " <>
            "could never be picked; take \"capacity\" out of npcs/#{npc}.json, or raise it above #{most_held}"
  end

  defp bound(dialogue, role, kind), do: named(dialogue["roles"][role] || %{}, kind)

  # What the person starts with, and every other thing the player can bring them.
  defp holdable(files, npc, handed, most) do
    Enum.count(units(files, "items"), fn {key, _, i} ->
      named(i["location"] || %{}, "npc") == npc or (key != handed and givable?(i, most))
    end)
  end

  # An integer sorts before the atom, so a world with no carry limit has none here.
  defp givable?(i, most) do
    is_map_key(i["location"] || %{}, "room") and i["give_allowed"] != false and
      is_nil(i["locks"]["get"]) and (i["mass_grams"] || 0) <= most
  end

  # A shop that sells, a talk that gives something back, or a restock or craft that takes from them makes a place again.
  defp emptied?(files, all, npc) do
    is_map_key(files["npcs/#{npc}.json"], "shop") or
      Enum.any?(all, &(is_map(&1["from"]) and named(&1["from"], "npc") == npc)) or
      Enum.any?(units(files, "dialogues"), fn {_, _, d} ->
        Enum.any?(
          Map.values(d["choices"] || %{}),
          &(bound(d, &1["receive"]["from"], "npc") == npc)
        )
      end)
  end
end
