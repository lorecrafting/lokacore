defmodule Loka.Content.LintClock do
  @moduledoc """
  What a rule cannot do, so that while time passes the whole rule or its answer does nothing, with no one there to be
  told (docs/system/cartridge.md, When a rule cannot do its step): end a quest whose goal is not met, and quiet a pack.
  """

  alias Loka.Content.Conditions
  import Loka.Content.LintSource, only: [walk: 1, units: 2, named: 2]

  # The events that come while time passes, a fight's round too. The compiler refuses `quest.resolve` in a delayed rule.
  @timed ~w(clock_hour status_ticked status_expired entity_died)

  @doc "The findings for decoded source files, keyed by their path in the cartridge."
  @spec run(%{String.t() => map()}) :: [String.t()]
  def run(files), do: unmet(files) ++ unheard(files)

  defp unmet(files) do
    for {_, rel, %{"on" => %{"event" => event}} = r} <- units(files, "reactions"),
        event in @timed,
        %{"op" => "quest.resolve"} = step <- walk(r["steps"]),
        quest = named(step, "quest"),
        not asks?(files, r["when"], quest),
        do:
          "#{rel}: resolves quest #{quest} without asking for its goal, and nothing of the rule happens while that is not met; " <>
            "add {\"op\": \"quest_ready\", \"quest\": \"#{quest}\"} to its when"
  end

  # The author asked for the goal. The source is read with `quest_ready` and named conditions already written out
  # (Conditions.lower/2), so this looks for the goal itself.
  defp asks?(files, policy, quest) do
    Conditions.goal(quest, files["quests/#{quest}.json"] || %{}) in walk(policy)
  end

  # `population.suppress` answers only a fact the player's own action sets: one a rule sets has no actor, whatever set the
  # rule off (population/shared.ts, suppress).
  defp unheard(files) do
    for {_, rel, r} <- units(files, "reactions"),
        %{"op" => "fact.assign", "value" => true} = step <- walk(r["steps"]),
        {key, _, %{"on" => %{"event" => "fact_changed"} = on} = bell} <- units(files, "reactions"),
        named(on, "fact") == named(step, "fact"),
        Enum.any?(walk(bell["steps"]), &(&1["op"] == "population.suppress")),
        do:
          "#{rel}: sets #{named(step, "fact")}, which quiets a pack by rule #{key}, and only the player's own action can do that, not a rule"
  end
end
