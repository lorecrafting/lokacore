defmodule Loka.Content.NpcFields do
  @moduledoc "Expands an NPC definition's schedule, immune list, (toolbox row G3) attributes and (row W6) text variants (row G11) disposition conditions and (row 35) arrest room and (row G7) lock conditions and (row FD7) ask answers and (emote@1) ambient sets to local DefinitionRefs; part of Loka.Content.Resolve.expand."
  import Loka.Content.Source, only: [ref: 3]
  import Loka.Content.Refs, only: [reference: 6]

  # `expand` is Loka.Content.Resolve.expand/2, passed in so this module does not call back into it.
  def expand(npc, m, expand) do
    npc
    |> update("daily_schedule", fn s -> Map.new(s, fn {h, r} -> {h, room(r, m, expand)} end) end)
    |> refs(m)
    |> update("ask", &ask(&1, m, expand))
    |> update("ambient", &Loka.Content.Emotes.expand(&1, m, expand))
    |> Map.merge(variants(npc, m, expand))
    |> update("room_line_variants", fn v -> Enum.map(v, &line(&1, m)) end)
    |> arrest(m)
  end

  defp refs(npc, m) do
    npc
    |> update("immune", fn c -> Enum.map(c, &ref(&1, "status", m)) end)
    |> update("attributes", fn c ->
      Enum.map(c, fn a -> Map.update!(a, "attribute", &ref(&1, "attribute", m)) end)
    end)
  end

  # Toolbox row 35: the room an arrest moves the body to (after `variants`, which rewrites disposition).
  defp arrest(%{"disposition" => %{"arrest" => _}} = npc, m),
    do: update_in(npc, ["disposition", "arrest", "to"], &ref(&1, "room", m))

  defp arrest(npc, _), do: npc

  # Toolbox row FD7: each answer's topic, granted topic and condition.
  defp ask(a, m, expand),
    do: Map.update!(a, "answers", &Enum.map(&1, fn x -> answer(x, m, expand) end))

  defp answer(a, m, expand) do
    a
    |> Map.update!("topic", &ref(&1, "topic", m))
    |> update("grants", &ref(&1, "topic", m))
    |> update("when", &expand.(&1, m))
  end

  @doc "Refuses a room an NPC names that is not there: its start, its stops, its own lines' rooms."
  @spec rooms(String.t(), map(), map(), map()) :: list()
  def rooms(rel, npc, m, defs) do
    Enum.flat_map([{[], "room", npc} | stops(npc) ++ lines(npc)], fn {at, field, in_} ->
      reference(rel, at, {field, "room"}, in_, m, defs)
    end)
  end

  defp stops(npc) do
    schedule = Map.get(npc, "daily_schedule", %{})

    for {h, r} <- schedule,
        is_map(r) and not is_map_key(r, "room"),
        do: {["daily_schedule"], h, schedule}
  end

  defp lines(npc) do
    for {%{"room" => _} = v, i} <- Enum.with_index(npc["room_line_variants"] || []),
        do: {["room_line_variants", i], "room", v}
  end

  # A line of its own for one room (loka-a3juf).
  defp line(%{"room" => r} = v, m), do: %{v | "room" => ref(r, "room", m)}
  defp line(v, _), do: v

  # Toolbox row W6: the conditions of its text variants; (row G11) disposition and (row G7) lock conditions.
  defp variants(npc, m, expand) do
    for {f, v} <-
          Map.take(
            npc,
            ~w(name_variants description_variants room_line_variants disposition locks)
          ),
        into: %{},
        do: {f, expand.(v, m)}
  end

  # A schedule hour's room, or (toolbox row W10) its cases' rooms and conditions and its fallback.
  defp room(list, m, expand) when is_list(list), do: Enum.map(list, &room(&1, m, expand))

  defp room(%{"room" => r} = c, m, expand) do
    c = %{c | "room" => ref(r, "room", m)}
    if is_map_key(c, "when"), do: Map.update!(c, "when", &expand.(&1, m)), else: c
  end

  defp room(r, m, _), do: ref(r, "room", m)

  defp update(npc, field, f) when is_map_key(npc, field), do: Map.update!(npc, field, f)
  defp update(npc, _, _), do: npc
end
