defmodule Loka.Content.LintClock do
  @moduledoc """
  What a rule on `clock_hour` cannot do, so that the whole rule or its answer does nothing, with no one there to be told
  (docs/system/cartridge.md, When a rule cannot do its step): end a quest whose goal is not met, and quiet a pack.
  """

  import Loka.Content.LintSource, only: [walk: 1, units: 2, named: 2]

  @doc "The findings for decoded source files, keyed by their path in the cartridge."
  @spec run(%{String.t() => map()}) :: [String.t()]
  def run(files) do
    hourly =
      for {_, rel, %{"on" => %{"event" => "clock_hour"}} = r} <- units(files, "reactions"),
          do: {rel, r}

    unmet(files, hourly) ++ unheard(files, hourly)
  end

  defp unmet(files, hourly) do
    for {rel, r} <- hourly,
        %{"op" => "quest.resolve"} = step <- walk(r["steps"]),
        quest = named(step, "quest"),
        not asks?(files, r["when"], quest),
        do:
          "#{rel}: resolves quest #{quest} at a set hour, and does nothing at all while its goal is not met; " <>
            "add {\"op\": \"quest_ready\", \"quest\": \"#{quest}\"} to its when"
  end

  # The author asked for the goal, in the rule or in a condition it names.
  defp asks?(files, policy, quest) do
    Enum.any?(walk(policy), fn
      %{"op" => "quest_ready"} = p ->
        named(p, "quest") == quest

      %{"op" => "quest_state", "state" => "objectives_complete"} = p ->
        named(p, "quest") == quest

      %{"op" => "named", "key" => key} ->
        asks?(Map.delete(files, "conditions/#{key}.json"), files["conditions/#{key}.json"], quest)

      _ ->
        false
    end)
  end

  # `population.suppress` answers a player's own act only (population/shared.ts, suppress).
  defp unheard(files, hourly) do
    for {rel, r} <- hourly,
        %{"op" => "fact.assign", "value" => true} = step <- walk(r["steps"]),
        {key, _, %{"on" => %{"event" => "fact_changed"} = on} = bell} <- units(files, "reactions"),
        named(on, "fact") == named(step, "fact"),
        Enum.any?(walk(bell["steps"]), &(&1["op"] == "population.suppress")),
        do:
          "#{rel}: sets #{named(step, "fact")}, which quiets a pack by rule #{key}, and that does nothing at a set hour"
  end
end
