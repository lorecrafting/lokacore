defmodule Loka.Content.LintDeadQuest do
  @moduledoc """
  Three ways to write a quest that no one can finish, found by playing the prompting audit's small
  game (docs/guides/dialogue-cookbook.md, Bring something and hand it over): the quest's item can be given away, the
  hand-in's reaction looks for the item just handed over, and a talk needs the item before it can
  offer the job. Each finding is one line naming its file.
  """

  import Loka.Content.LintSource, only: [walk: 1, units: 2, named: 2]

  @doc "The dead-quest findings for decoded source files, keyed by their path in the cartridge."
  @spec run(%{String.t() => map()}) :: [String.t()]
  def run(files) do
    held =
      for {quest, rel, q} <- units(files, "quests"),
          %{"op" => "has_item"} = m <- walk(q["objective"]),
          do: %{quest: quest, item: named(m, "item"), ends: is_map_key(q, "deadline"), rel: rel}

    given_away(files, held) ++ handed_in(files, held) ++ locked(files)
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
end
