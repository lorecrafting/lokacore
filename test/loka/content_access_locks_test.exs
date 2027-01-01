defmodule Loka.ContentAccessLocksTest do
  use ExUnit.Case, async: true

  @ada %{
    "cartridge_id" => "access_sampler",
    "cartridge_version" => "0.0.1",
    "kind" => "npc",
    "key" => "ada"
  }

  # Breaks (toolbox row G7): the compiler accepts a put lock on an item that is no container; a lock root is no condition (its
  # references go unchecked) or its short references stay unexpanded (the loader would reject
  # the artifact).
  test "access locks need a container for put; their roots are checked conditions" do
    dir = Loka.ContentSource.copy("cartridges/access_sampler")
    lock = %{"op" => "all", "items" => []}
    bad = %{"op" => "fact_compare", "fact" => "nope", "npc" => "ada", "equals" => "guest"}
    root = &put_in(&1, &2, bad)

    rows = [
      {[{"items/ring.json", &Map.put(&1, "locks", %{"put" => lock})}], "SCHEMA_VIOLATION",
       "items/ring.locks.put"},
      {[{"rooms/hut.json", &root.(&1, ["locks", "enter"])}], "UNRESOLVED_REFERENCE",
       "rooms/hut.locks.enter.fact"},
      {[{"rooms/lane.json", &root.(&1, ["exits", "east", "locks", "traverse"])}],
       "UNRESOLVED_REFERENCE", "rooms/lane.exits.east.locks.traverse.fact"},
      {[{"items/chest.json", &root.(&1, ["locks", "get"])}], "UNRESOLVED_REFERENCE",
       "items/chest.locks.get.fact"}
    ]

    for {changes, code, path} <- rows do
      assert {:error, diags} = Loka.ContentSource.compile(dir, changes)
      assert {code, path} in Enum.map(diags, &{&1["code"], &1["path"]}), inspect(diags)
    end

    assert {:ok, artifact, _} = Loka.ContentSource.compile(dir, [])
    c = JSON.decode!(artifact)["cartridge"]
    lane = c["rooms"]["access_sampler@0.0.1:room/lane"]
    assert lane["exits"]["east"]["locks"]["traverse"]["npc"] == @ada
    hut = c["rooms"]["access_sampler@0.0.1:room/hut"]
    assert hd(hut["locks"]["enter"]["items"])["npc"] == @ada
    assert c["items"]["access_sampler@0.0.1:item/chest"]["locks"]["put"]["npc"] == @ada
  end

  # Breaks: a lock's or a barrier's line that no catalog has is compiled (the player reads a key), at any place that
  # takes one; a line without its condition is accepted; or closes_when is no condition (its references go unchecked).
  test "a reason is a text key beside its condition; closes_when is a checked condition" do
    gone = "no.such.line"
    never = %{"op" => "not", "item" => %{"op" => "all", "items" => []}}
    unresolved = "UNRESOLVED_REFERENCE"
    get = %{"get" => never, "get_reason" => gone}

    rows = [
      {"rooms/hut", &put_in(&1, ["locks", "enter_reason"], gone), unresolved,
       "locks.enter_reason"},
      {"rooms/lane", &put_in(&1, ["exits", "east", "locks", "traverse_reason"], gone), unresolved,
       "exits.east.locks.traverse_reason"},
      {"items/chest", &put_in(&1, ["locks", "get_reason"], gone), unresolved, "locks.get_reason"},
      {"items/chest", &put_in(&1, ["locks", "put_reason"], gone), unresolved, "locks.put_reason"},
      {"npcs/ada", &Map.put(&1, "locks", get), unresolved, "locks.get_reason"},
      {"rooms/hut", &update_in(&1, ["locks"], fn l -> Map.delete(l, "enter") end),
       "SCHEMA_VIOLATION", "locks.enter"}
    ]

    dir = Loka.ContentSource.copy("cartridges/access_sampler")
    for {file, edit, code, at} <- rows, do: refused(dir, file, edit, code, at)

    dir = Loka.ContentSource.copy("cartridges/barrier_sampler")
    nope = %{"op" => "fact_compare", "fact" => "nope", "equals" => true}

    rows = [
      {"iron_door", &Map.put(&1, "opens_reason", gone), unresolved, "opens_reason"},
      {"wooden_door", &Map.put(&1, "closes_reason", gone), unresolved, "closes_reason"},
      {"wooden_door", &Map.put(&1, "closes_when", nope), unresolved, "closes_when.fact"}
    ]

    for {file, edit, code, at} <- rows, do: refused(dir, "barriers/#{file}", edit, code, at)
  end

  defp refused(dir, file, edit, code, at) do
    assert {:error, diags} = Loka.ContentSource.compile(dir, [{file <> ".json", edit}])
    assert {code, file <> "." <> at} in Enum.map(diags, &{&1["code"], &1["path"]}), inspect(diags)
  end
end
