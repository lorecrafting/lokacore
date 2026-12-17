defmodule Loka.Content.Zones do
  @moduledoc """
  Zones: a room's source-only `zones` lists the zones it belongs to (its area is one too), and a reaction with `"zone"`
  and no `on.room` stands for one copy `<rule>_<room>` per member room
  (docs/system/cartridge.md, Source shortcuts). A scene's `on.entered_area` gets that area's rooms as
  `on.rooms`, since areas do not reach the artifact. `expand/1` strips `zones` from every room. It
  returns faults; Source builds the diagnostics, so this module never calls Source.
  """

  alias Loka.Content.Areas
  alias Loka.Core.Contracts

  @typedoc "A loaded file, `{relative path, kind, decoded value}` (Loka.Content.Source.load/1)."
  @type entry :: {String.t(), term(), term()}
  @typedoc "A refusal: code, `{rel, steps}` and diagnostic data."
  @type fault :: {String.t(), {String.t(), [String.t() | non_neg_integer()]}, map()}

  @doc "Every zone rule replaced by its copies; a copy that repeats a definition key is refused."
  @spec expand([entry()]) :: {[entry()], [fault()]}
  def expand(files) do
    # A room with malformed `zones` joins no zone.
    {good, bad} = files |> rooms() |> Enum.split_with(&keys?(elem(&1, 3)))
    zones = members(good)
    areas = areas(files)
    {files, refused} = files |> Enum.map(&rule(&1, zones, areas)) |> Enum.unzip()
    {files, repeats} = Areas.unique(List.flatten(files))
    {files, Enum.map(bad, &malformed/1) ++ List.flatten(refused) ++ repeats}
  end

  defp rooms(files),
    do:
      for(
        {rel, {:room, room, steps}, %{} = v} <- files,
        do: {rel, room, steps, Map.get(v, "zones", [])}
      )

  defp malformed({rel, _, steps, _}),
    do: {"SCHEMA_VIOLATION", {rel, steps ++ ["zones"]}, invalid("type")}

  # Zone => member rooms; a room's area is a zone too. Copy order is irrelevant (the artifact
  # keys reactions by id).
  defp members(rooms) do
    pairs =
      for {rel, room, _, zs} <- rooms,
          zone <- List.wrap(Areas.area_of(rel)) ++ zs,
          uniq: true,
          do: {zone, room}

    pairs |> Enum.group_by(&elem(&1, 0), &elem(&1, 1))
  end

  # Area => its rooms, for a scene's `on.entered_area`.
  defp areas(files) do
    for {rel, room, _, _} <- rooms(files), area = Areas.area_of(rel), reduce: %{} do
      acc -> Map.update(acc, area, [room], &[room | &1])
    end
  end

  defp keys?(zones),
    do: is_list(zones) and Enum.all?(zones, &(Contracts.validate("Key", &1) == :ok))

  defp rule({rel, {:room, _, _} = id, %{} = value}, _, _),
    do: {[{rel, id, Map.delete(value, "zones")}], []}

  defp rule({rel, {:reaction, _, steps} = id, %{"zone" => zone, "on" => %{} = on} = v}, zones, _)
       when is_binary(zone) do
    cond do
      Map.has_key?(on, "room") ->
        {[{rel, id, :invalid}],
         [{"SCHEMA_VIOLATION", {rel, steps ++ ["zone"]}, invalid("value")}]}

      not Map.has_key?(zones, zone) ->
        target = %{"target" => zone}
        {[{rel, id, :invalid}], [{"UNRESOLVED_REFERENCE", {rel, steps ++ ["zone"]}, target}]}

      true ->
        {copies(rel, id, Map.delete(v, "zone"), zones[zone]), []}
    end
  end

  defp rule({rel, {:scene, _, steps} = id, %{"on" => %{"entered_area" => a} = on} = v}, _, areas)
       when is_binary(a) do
    at = {rel, steps ++ ["on", "entered_area"]}

    case areas do
      %{^a => rooms} -> {[{rel, id, %{v | "on" => Map.put(on, "rooms", Enum.sort(rooms))}}], []}
      _ -> {[{rel, id, :invalid}], [{"UNRESOLVED_REFERENCE", at, %{"target" => a}}]}
    end
  end

  defp rule(file, _, _), do: {[file], []}

  defp copies(rel, {:reaction, key, steps}, value, rooms) do
    for r <- rooms, do: {rel, {:reaction, "#{key}_#{r}", steps}, put_in(value, ["on", "room"], r)}
  end

  defp invalid(what), do: %{"error" => "invalid_" <> what}
end
