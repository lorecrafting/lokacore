# size: allow 312, death@1 decay adds its job binding (loka-kgd.203); a pack is found where its moves left it
defmodule Loka.Core.ComposeEncounter do
  @moduledoc "Portable encounter and bound-job lifecycle over composition's current rows."
  alias Loka.Core.Int
  alias Loka.Core.Canonical

  @spec open(map(), term(), map(), (String.t() -> term()), map()) ::
          {:ok, map()} | {:error, String.t()}
  # `room_of`: where an entity stands after the proposal's earlier moves.
  def open(op, row, state, room_of, encounters) do
    known = Map.get(state, "known_entities", %{})

    valid =
      row == nil and
        participants?(op, known, room_of.(op["body_id"]), room_of.(op["npc_id"])) and
        participants_free?(op, encounters) and admission_shape?(op, state) and
        Enum.all?(op["active_ids"] || [], &(room_of.(&1) == op["room_id"]))

    if valid,
      do:
        {:ok,
         Map.take(op, ~w(character_id body_id npc_id room_id job_id active_ids next_opponent_id))
         |> Map.merge(%{"status" => "open", "round" => 1})},
      else: {:error, "precondition_failed"}
  end

  defp admission_shape?(op, state) do
    origin = get_in(state, ["created", op["npc_id"], "origin"])

    spec =
      if is_map(origin) and origin["kind"] == "spawned",
        do: get_in(state, ["population_specs", key(origin["by"])])

    opted = is_map(get_in(spec || %{}, ["plan", "pack"]))
    roster = op["active_ids"]

    roster != nil == opted and
      ((roster == nil and op["next_opponent_id"] == nil) or
         (roster != nil and pack_members?(op, state)))
  end

  defp participants_free?(op, encounters) do
    ids = [op["body_id"] | op["active_ids"] || [op["npc_id"]]]

    Enum.all?(encounters, fn {_, row} ->
      row["status"] != "open" or
        Enum.all?([row["body_id"] | row["active_ids"] || [row["npc_id"]]], &(&1 not in ids))
    end)
  end

  defp pack_members?(op, state) do
    ids = op["active_ids"]
    origin = get_in(state, ["created", op["npc_id"], "origin"])

    spec =
      if is_map(origin) and origin["kind"] == "spawned",
        do: get_in(state, ["population_specs", key(origin["by"])])

    is_map(origin) and origin["kind"] == "spawned" and origin["role"] == "hunter" and
      is_map(spec) and is_map(get_in(spec, ["plan", "pack"])) and
      roster_shape?(ids, op, spec["cap"]) and
      Enum.all?(ids, &pack_member?(&1, origin["by"], state))
  end

  defp roster_shape?(ids, op, cap) do
    is_list(ids) and ids != [] and length(ids) <= 64 and is_integer(cap) and
      length(ids) <= cap and ids == Enum.sort(Enum.uniq(ids)) and
      op["npc_id"] in ids and op["next_opponent_id"] == op["npc_id"]
  end

  defp pack_member?(id, plan, state) do
    member = get_in(state, ["created", id, "origin"])

    get_in(state, ["known_entities", id, "kind"]) == "npc" and
      member_provenance?(member, id, plan) and slot_membership?(member, id, state)
  end

  defp member_provenance?(member, id, plan),
    do:
      is_map(member) and member["kind"] == "spawned" and member["role"] == "hunter" and
        member["member_id"] == id and member["by"] == plan

  defp slot_membership?(member, id, state) do
    slot =
      get_in(state, [
        "population_slots",
        key(%{
          "kind" => "population_slot",
          "plan" => member["by"],
          "slot" => member["slot"]
        })
      ])

    is_map(slot) and slot["member_id"] == id and slot["generation"] == member["generation"] and
      slot["replacement_due"] == nil
  end

  defp key(value) do
    {:ok, text} = Canonical.encode(value)
    text
  end

  defp participants?(op, known, body_room, npc_room) do
    get_in(known, [op["body_id"], "kind"]) == "body" and
      get_in(known, [op["body_id"], "owner_id"]) == op["character_id"] and
      get_in(known, [op["npc_id"], "kind"]) == "npc" and
      get_in(known, [op["room_id"], "kind"]) == "room" and
      op["body_id"] != op["npc_id"] and body_room == op["room_id"] and
      npc_room == op["room_id"]
  end

  @spec change(map(), term(), (String.t(), String.t() -> boolean()), (String.t(), String.t() ->
                                                                        boolean())) ::
          {:ok, map()} | {:error, String.t()}
  def change(op, row, present?, initially_present?) do
    cond do
      not current_encounter?(op, row) ->
        {:error, "precondition_failed"}

      op["op"] == "encounter.close" ->
        {:ok,
         Map.merge(
           row,
           if(row["active_ids"] == nil,
             do: %{"status" => "closed"},
             else: %{"status" => "closed", "active_ids" => [], "next_opponent_id" => nil}
           )
         )}

      op["op"] == "encounter.target" ->
        target(op, row, present?)

      row["round"] != op["round"] or op["job_id"] == op["next_job_id"] ->
        {:error, "precondition_failed"}

      true ->
        advance(op, row, present?, initially_present?)
    end
  end

  # Toolbox row 6a: another present active member becomes the primary.
  defp target(op, row, present?) do
    if row["active_ids"] != nil and op["npc_id"] in row["active_ids"] and
         op["npc_id"] != row["npc_id"] and present?.(op["npc_id"], row["room_id"]),
       do: {:ok, Map.put(row, "npc_id", op["npc_id"])},
       else: {:error, "precondition_failed"}
  end

  defp current_encounter?(op, row),
    do:
      row["status"] == "open" and row["job_id"] == op["job_id"] and
        (row["active_ids"] == nil or row == op["expected"])

  defp advance(op, row, present?, initially_present?) do
    valid = row["active_ids"] == nil or advance_pack?(op, row, present?, initially_present?)

    case {valid, Int.add(op["round"], 1)} do
      {true, {:ok, next}} ->
        {:ok,
         Map.merge(row, %{"round" => next, "job_id" => op["next_job_id"]})
         |> Map.merge(
           if(row["active_ids"] == nil,
             do: %{},
             else: Map.take(op, ~w(active_ids npc_id next_opponent_id))
           )
         )}

      _ ->
        {:error, "precondition_failed"}
    end
  end

  defp advance_pack?(op, row, present?, initially_present?) do
    ids = op["active_ids"]

    is_list(ids) and ids != [] and ids == Enum.sort(Enum.uniq(ids)) and
      Enum.all?(ids, &(&1 in row["active_ids"])) and op["npc_id"] in ids and
      op["next_opponent_id"] in ids and
      Enum.all?(row["active_ids"], fn id -> id in ids == present?.(id, row["room_id"]) end) and
      rotation?(op, row, ids, initially_present?)
  end

  defp rotation?(op, row, ids, initially_present?) do
    start = Enum.filter(row["active_ids"], &initially_present?.(&1, row["room_id"]))
    cursor = row["next_opponent_id"]

    selected =
      if cursor in start,
        do: cursor,
        else: Enum.find(start, &(&1 > cursor)) || List.first(start)

    selected != nil and
      op["npc_id"] == if(row["npc_id"] in ids, do: row["npc_id"], else: hd(ids)) and
      op["next_opponent_id"] == (Enum.find(ids, &(&1 > selected)) || hd(ids))
  end

  @doc "A job op's row; a schedule is due later than `at`, the scheduling job's own due time."
  @spec job(map(), term(), integer(), integer()) :: {:ok, map()} | {:error, String.t()}
  def job(%{"op" => "job.schedule"} = op, row, _horizon, at) do
    cond do
      row != nil ->
        {:error, "precondition_failed"}

      op["due_time"] <= at ->
        {:error, "nonfuture_job"}

      not binding?(op) ->
        {:error, "precondition_failed"}

      true ->
        {:ok,
         Map.take(
           op,
           ~w(job due_time encounter_id quest_instance_id actor_id water_generation water_body_id bleed_body_id bleed_generation crow_member_id crow_generation crow_phase corpse_id)
         )
         |> Map.put("status", "pending")}
    end
  end

  def job(op, row, horizon, _at) do
    cancel = op["op"] == "job.cancel"

    valid = if cancel, do: cancel_binding?(op, row), else: row["due_time"] <= horizon

    if row["status"] == "pending" and valid,
      do: {:ok, Map.put(row, "status", if(cancel, do: "cancelled", else: "completed"))},
      else: {:error, "precondition_failed"}
  end

  defp cancel_binding?(%{"crow_member_id" => member} = op, row) when not is_nil(member) do
    row["crow_member_id"] == member and
      row["crow_generation"] == op["crow_generation"] and
      op["encounter_id"] == nil and op["water_generation"] == nil
  end

  defp cancel_binding?(%{"bleed_body_id" => body} = op, row) when not is_nil(body) do
    row["bleed_body_id"] == body and
      row["bleed_generation"] == op["bleed_generation"] and op["encounter_id"] == nil
  end

  defp cancel_binding?(%{"water_generation" => generation} = op, row)
       when not is_nil(generation) do
    row["water_generation"] == generation and
      row["actor_id"] == op["actor_id"] and op["encounter_id"] == nil
  end

  defp cancel_binding?(op, row) do
    op["encounter_id"] != nil and row["encounter_id"] == op["encounter_id"]
  end

  # death@1 decay: bound by the corpse only.
  defp binding?(%{"corpse_id" => _} = op), do: decay_binding?(op)
  defp binding?(%{"job" => %{"kind" => "decay"}} = op), do: decay_binding?(op)

  defp binding?(op) do
    cond do
      op["crow_member_id"] != nil or op["crow_generation"] != nil or op["crow_phase"] != nil ->
        crow_binding?(op)

      op["bleed_body_id"] != nil or op["bleed_generation"] != nil or
          get_in(op, ["job", "kind"]) == "bleed" ->
        bleed_binding?(op)

      true ->
        other_binding?(op)
    end
  end

  defp decay_binding?(op) do
    op["corpse_id"] != nil and get_in(op, ["job", "kind"]) == "decay" and
      Enum.all?(Map.keys(op), &(&1 in ~w(op writer_group job_id job due_time corpse_id)))
  end

  defp crow_binding?(op) do
    op["crow_member_id"] != nil and op["crow_generation"] != nil and
      op["crow_phase"] in ~w(acquire leg return) and
      get_in(op, ["job", "kind"]) == "population" and
      Enum.all?(
        ~w(encounter_id quest_instance_id water_generation water_body_id actor_id sight bleed_body_id bleed_generation),
        &(op[&1] == nil)
      )
  end

  defp bleed_binding?(op) do
    op["bleed_body_id"] != nil and op["bleed_generation"] != nil and
      get_in(op, ["job", "kind"]) == "bleed" and op["encounter_id"] == nil and
      op["quest_instance_id"] == nil and op["water_body_id"] == nil and
      op["water_generation"] == nil and
      op["actor_id"] == nil and op["sight"] == nil
  end

  defp other_binding?(op) do
    case {op["quest_instance_id"] != nil, op["water_generation"] != nil, op["actor_id"] != nil,
          op["water_body_id"] != nil} do
      {false, false, false, false} ->
        get_in(op, ["job", "kind"]) != "reaction"

      {false, false, true, false} ->
        get_in(op, ["job", "kind"]) in ["reaction", "order"] and
          [op["encounter_id"], op["sight"]] == [nil, nil]

      {true, false, true, false} ->
        get_in(op, ["job", "kind"]) == "quest" and op["encounter_id"] == nil

      {false, true, true, true} ->
        get_in(op, ["job", "kind"]) == "room" and op["encounter_id"] == nil

      _ ->
        false
    end
  end
end
