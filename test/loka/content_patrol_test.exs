Code.require_file("test/fixtures/patrol_source.exs")

defmodule Loka.ContentPatrolTest do
  use ExUnit.Case, async: true

  setup_all do: %{dir: Loka.PatrolSource.copy()}

  # Breaks: new short NPC/route/checkpoint/trust/quest references remain strings, compiling an artifact the loader refuses.
  test "authored patrol references expand at their own boundary", %{dir: dir} do
    assert {:ok, bytes, []} = Loka.Content.compile(dir)
    c = JSON.decode!(bytes)["cartridge"]
    q = c["quests"]["cellar_sampler@0.0.11:quest/watch_rounds"]

    assert q["patrol"]["npc"] == %{
             "cartridge_id" => "cellar_sampler",
             "cartridge_version" => "0.0.11",
             "kind" => "npc",
             "key" => "tobin"
           }

    assert Enum.map(q["patrol"]["route"], & &1["key"]) ==
             ~w(watch_post north_gate village_green east_gate village_green north_gate)

    assert Enum.all?(q["patrol"]["route"], &(&1["kind"] == "room"))

    assert Enum.map(q["patrol"]["checkpoints"], & &1["key"]) ==
             ~w(north_gate village_green east_gate watch_post)

    assert q["patrol"]["trust_fact"]["kind"] == "fact"
    d = c["dialogues"]["cellar_sampler@0.0.11:dialogue/tobin_watch"]
    assert d["choices"]["start"]["patrol"]["quest"] == d["choices"]["start"]["accept"]
    assert d["choices"]["continue"]["patrol"]["quest"]["kind"] == "quest"
  end

  # Breaks: source authoring installs malformed finite routes, competing location writers or ordinary reserved trust consequences.
  test "compiler refuses bounded route and patrol ownership violations", %{dir: dir} do
    mutations = [
      {"quests/watch_rounds.json", "OUTCOME_MISMATCH",
       fn q -> put_in(q, ["patrol", "initial_cursor"], 6) end},
      {"quests/watch_rounds.json", "OUTCOME_MISMATCH",
       fn q ->
         put_in(
           q,
           ["patrol", "route"],
           ~w(watch_post chapel_nave village_green east_gate village_green north_gate)
         )
       end},
      {"quests/watch_rounds.json", "OUTCOME_MISMATCH",
       fn q ->
         put_in(q, ["patrol", "checkpoints"], ~w(north_gate north_gate east_gate watch_post))
       end},
      {"quests/watch_rounds.json", "OUTCOME_MISMATCH",
       fn q -> put_in(q, ["patrol", "required"], 5) end},
      {"npcs/tobin.json", "OUTCOME_MISMATCH",
       fn n ->
         Map.put(n, "hp", %{"minimum" => 0, "maximum" => 10, "start" => 10, "gain" => 0})
       end},
      {"dialogues/tobin_watch.json", "OUTCOME_MISMATCH",
       fn d -> update_in(d, ["choices", "start"], &Map.delete(&1, "patrol")) end},
      {"reactions/call.json", "OUTCOME_MISMATCH", reaction("watch_rounds")},
      {"facts.json", "OUTCOME_MISMATCH",
       &put_in(&1, ["facts", "watch_gate_trusts_player", "scopes"], ["instance"])},
      {"npcs/tobin.json", "OUTCOME_MISMATCH",
       &Map.put(&1, "daily_schedule", %{"23" => "watch_post"})},
      {"cartridge.json", "UNDECLARED_CAPABILITY",
       &update_in(&1, ["requires", "capabilities"], fn c -> Map.delete(c, "patrol") end)},
      {"dialogues/maud_turn_in.json", "OUTCOME_MISMATCH", &Map.put(&1, "quest", "watch_rounds")},
      # A choice's patrol naming a quest with no patrol is refused, not a BadBooleanError (loka-kgd.220).
      {"dialogues/tobin_watch.json", "OUTCOME_MISMATCH",
       &put_in(&1, ["choices", "continue", "patrol", "quest"], "mauds_cellar")},
      {"dialogues/tobin_watch.json", "RESERVED_FACT",
       fn d ->
         put_in(d, ["choices", "start", "steps"], [
           %{"op" => "fact.assign", "fact" => "watch_gate_trusts_player", "value" => true}
         ])
       end}
    ]

    # A rule that completes it is told once, and why (loka-7r71v).
    completes = %{"op" => "quest.resolve", "quest" => "watch_rounds", "outcome" => "done"}
    rule = %{reaction("watch_rounds") | "steps" => [completes]}
    assert {:error, [d]} = Loka.ContentSource.compile(dir, reacting(rule))
    assert d["data"] == %{"why" => "quest_ends_itself"}

    # Control: the same reaction activating an ordinary quest compiles.
    assert {:ok, _, _} = Loka.ContentSource.compile(dir, reacting(reaction("mauds_cellar")))

    for {file, expected, change} <- mutations do
      assert {:error, diagnostics} = Loka.ContentSource.compile(dir, [{file, change}])

      assert Enum.any?(diagnostics, &(&1["code"] == expected)),
             inspect({file, expected, diagnostics})
    end
  end

  defp reaction(quest) do
    %{
      "on" => %{"event" => "entity_entered_room", "room" => "well_lane"},
      "steps" => [%{"op" => "quest.activate", "quest" => quest}]
    }
  end

  defp reacting(reaction) do
    [
      {"cartridge.json", &put_in(&1, ["requires", "capabilities", "reaction"], 1)},
      {"reactions/call.json", reaction}
    ]
  end
end
