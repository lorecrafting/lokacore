defmodule Loka.Content.Moves do
  @moduledoc """
  Moves (mechanics.md "Moves"): a scripted action whose target is `move`. A cartridge with one sets
  `world.combat.queue`. A move strikes or has a step; its steps are `status.apply` alone, on the
  player or, with `at: foe`, on the foe (so no `npc`), each status over before the next round; it has
  a `reason`, told when its round drops it; and it has no `duration`, `craft` or luck check.
  Only a move may have no success step.
  """
  import Loka.Content.Source, only: [diag: 3, at: 2, ref: 3]
  alias Loka.Content.Refs

  def check(nil, _, _, _), do: []

  def check(m, defs, settings, text) do
    combat = get_in(settings, ["world", "combat"]) || %{}
    actions = for {_, {rel, [], r}} <- defs["scripted_action"] || %{}, do: {rel, r}
    {moves, others} = Enum.split_with(actions, &move?/1)

    queue(moves, combat) ++
      Enum.flat_map(others, &stepless/1) ++
      Enum.flat_map(moves, &move(&1, combat["interval"], m, defs, text))
  end

  defp move({rel, r}, interval, m, defs, text),
    do:
      shape(rel, r) ++
        idle(rel, r["target"], r["outcomes"]) ++
        steps(rel, r, interval, m, defs) ++ words(rel, r["target"], text)

  defp move?({_, r}), do: r["target"]["kind"] == "move"

  defp stepless({rel, %{"outcomes" => %{"success" => %{"steps" => []}}}}), do: [empty(rel)]
  defp stepless(_), do: []

  defp queue([_ | _], combat) when not is_map_key(combat, "queue"),
    do: [missing("cartridge.json", ["world", "combat", "queue"])]

  defp queue(_, _), do: []

  defp shape(rel, r),
    do:
      for({f, _} <- Map.take(r, ~w(duration craft)), do: invalid(rel, [f])) ++
        if(get_in(r, ["check", "kind"]) == "luck",
          do: [invalid(rel, ["check", "kind"])],
          else: []
        ) ++
        if(r["reason"], do: [], else: [missing(rel, ["reason"])])

  # `at` chooses whom the steps fall on; a move without a strike needs a step.
  defp idle(rel, target, outcomes) do
    cond do
      target["at"] != nil and Enum.all?(outcomes, fn {_, o} -> o["steps"] == [] end) ->
        [invalid(rel, ["target", "at"])]

      outcomes["success"]["steps"] == [] and target["strike"] == nil ->
        [empty(rel)]

      true ->
        []
    end
  end

  defp steps(rel, r, interval, m, defs) do
    for {name, o} <- r["outcomes"],
        {s, i} <- Enum.with_index(o["steps"]),
        path = ["outcomes", name, "steps", i],
        d <- step(rel, path, s, interval, m, defs),
        do: d
  end

  defp step(rel, path, %{"op" => "status.apply"} = s, interval, m, defs) do
    if(s["npc"], do: [invalid(rel, path ++ ["npc"])], else: []) ++
      case Refs.resolve(ref(s["status"], "status", m), "status", m, defs) do
        {_, [], %{"duration" => d}} when is_integer(d) and (interval == nil or d < interval) -> []
        {_, [], _} -> [invalid(rel, path ++ ["status"])]
        _ -> []
      end
  end

  defp step(rel, path, _, _, _, _), do: [invalid(rel, path ++ ["op"])]

  defp words(rel, %{"strike" => %{"narration" => said}}, text) when text != :unknown do
    for {f, key} <- said,
        not is_map_key(text, key),
        do:
          diag("UNRESOLVED_REFERENCE", at(rel, ["target", "strike", "narration", f]), %{
            "target" => key
          })
  end

  defp words(_, _, _), do: []

  # As the schema said it, before a move could have none.
  defp empty(rel),
    do:
      diag("SCHEMA_VIOLATION", at(rel, ["outcomes", "success", "steps"]), %{
        "error" => "too_few_items"
      })

  defp invalid(rel, path),
    do: diag("SCHEMA_VIOLATION", at(rel, path), %{"error" => "invalid_value"})

  defp missing(rel, path),
    do: diag("SCHEMA_VIOLATION", at(rel, path), %{"error" => "missing_property"})
end
