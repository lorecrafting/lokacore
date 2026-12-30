defmodule Loka.Content.Artifact do
  @moduledoc """
  Builds the CompiledCartridge (05 §8) from the parts the compiler's stages accepted: the
  manifest and its lock, each definition map keyed by DefinitionRefString, the
  entry, text, default pools and cartridge.json's calendar and world.
  """
  alias Loka.Content.Resources

  @doc "The cartridge from its {entry, text}, with cartridge.json's calendar and world."
  @spec cartridge(map(), map(), {term(), map()}, {term(), map()}) :: map()
  def cartridge(m, defs, v2, {_, settings} = located),
    do: Map.merge(cartridge(m, Loka.Content.Ending.facts(defs, located), v2), settings)

  @optional ~w(
    item
    npc
    scripted_action
    barrier
    quest
    reaction
    dialogue
    story_point
    scene
    attribute
    skill
    topic
    liquid
    service
    transport
    population
    bleed
    status
    replenish
    structure
    emote
  )

  # items, npcs, scripted actions, barriers, quests, reactions, dialogues, story points and attributes are optional maps (CompiledCartridge): absent when empty. The
  # default pools are always there, with resource@1 (Resources).
  defp cartridge(m, defs, {entry, text}) do
    m = Resources.requires(m)

    optional =
      for k <-
            @optional,
          defs[k] != %{},
          into: %{},
          do:
            {%{
               "status" => "statuses",
               "replenish" => "replenish"
             }[k] || k <> "s", keyed(m, k, defs)}

    %{
      "format" => "loka-cartridge-v2",
      "manifest" => m,
      "lock" => %{
        "format" => "loka-capability-lock-v1",
        "capabilities" => m["requires"]["capabilities"]
      },
      "facts" => keyed(m, "fact", defs),
      "actions" => keyed(m, "action", defs),
      "rooms" => keyed(m, "room", defs),
      "entry" => entry,
      "text" => text,
      "resources" => keyed(m, "resource", defs)
    }
    |> Map.merge(optional)
  end

  defp keyed(m, kind, defs),
    do:
      Map.new(defs[kind], fn {key, {_, _, v}} ->
        {"#{m["id"]}@#{m["version"]}:#{ref_kind(kind)}/#{key}", Loka.Content.Schedules.split(v)}
      end)

  defp ref_kind("scripted_action"), do: "action"
  defp ref_kind(kind), do: kind
end
