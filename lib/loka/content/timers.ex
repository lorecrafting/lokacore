defmodule Loka.Content.Timers do
  @moduledoc """
  The jobs a new world starts with (docs/system/mechanics.md, schedule@1), against
  the engine's `pending_jobs`: past it time could never move, so the world is refused; past half
  of it the author is warned, as play adds jobs no source can count. One job each: a restock, a
  population, an NPC's daily routine, the hourly rules together and the group's wage
  (`firstJobs` and `initialPopulation` in kernel/ts).
  """

  alias Loka.Content.Source

  @profile Path.expand("../../../docs/spec/conformance/composition-profile.json", __DIR__)
  @external_resource @profile
  @limit @profile |> File.read!() |> JSON.decode!() |> get_in(["limits", "pending_jobs"])

  @spec check(map(), {term(), map()}) :: [map()]
  def check(defs, {_, settings}) do
    wage = if(settings["world"]["group"]["wage"], do: 1, else: 0)
    timers = timers(defs) + wage

    if timers > div(@limit, 2),
      do: [
        Source.diag("TIMERS_CROWDED", "cartridge", %{"timers" => timers, "limit" => @limit})
        |> Map.put("severity", if(timers > @limit, do: "error", else: "warning"))
      ],
      else: []
  end

  defp timers(defs) do
    map_size(defs["replenish"] || %{}) + map_size(defs["population"] || %{}) +
      count(defs["npc"], &((&1["daily_schedule"] || %{}) != %{})) +
      min(count(defs["reaction"], &(&1["on"]["event"] == "clock_hour")), 1)
  end

  # A definition that failed an earlier check has no map here.
  defp count(defs, held?),
    do: length(for {_, {_, _, %{} = d}} <- defs || %{}, held?.(d), do: d)
end
