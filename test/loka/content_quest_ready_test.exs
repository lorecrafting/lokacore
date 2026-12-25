defmodule Loka.ContentQuestReadyTest do
  # {"op": "quest_ready", "quest": "<k>"}, replaced at compile by what the engine asks of that quest
  # before it resolves (kernel/ts/src/mechanics/quest/lifecycle.ts `resolution`); docs/system/cartridge.md,
  # Source shortcuts, Named conditions. The expected artifacts are the ones with that written by hand.
  use ExUnit.Case, async: true

  import Loka.ContentSource, only: [compile: 2]
  @src "cartridges/quest_sampler"
  setup_all do: %{dir: Loka.ContentSource.copy(@src)}

  @ready %{"op" => "quest_ready", "quest" => "find_key"}
  @has %{"op" => "has_item", "item" => "key"}

  defp src(rel), do: JSON.decode!(File.read!(Path.join(@src, rel)))
  defp state(state), do: %{"op" => "quest_state", "quest" => "find_key", "state" => state}
  defp held(policy), do: %{"op" => "all", "items" => [state("active"), policy]}

  defp quest(objective),
    do: %{"quests/find_key.json" => Map.put(src("quests/find_key.json"), "objective", objective)}

  defp goal(policy), do: quest(%{"evidence" => "current_state", "policy" => policy})

  # A rule that ends the quest as the player enters the hall, once `policy` holds.
  defp ends(policy) do
    %{
      "reactions/ends.json" => %{
        "on" => %{"event" => "entity_entered_room", "room" => "hall"},
        "when" => policy,
        "steps" => [%{"op" => "quest.resolve", "quest" => "find_key", "outcome" => "home"}]
      }
    }
  end

  defp built(dir, files) do
    assert {:ok, bytes, _} = compile(dir, files)
    bytes
  end

  defp faults(dir, files) do
    assert {:error, ds} = compile(dir, files)
    Enum.map(ds, &{&1["code"], &1["path"], &1["data"]})
  end

  # Break: the rule keeps the goal the quest had, or waits for the wrong state: one with a policy stays active until it is
  # resolved, one met by an event does not; or the leaf left in the artifact.
  test "a rule waits for the goal its quest has, whichever kind it is", %{dir: dir} do
    assert built(dir, ends(@ready)) == built(dir, ends(state("objectives_complete")))

    for policy <- [@has, %{"op" => "not", "item" => @has}],
        files = goal(policy) do
      assert built(dir, Map.merge(files, ends(@ready))) ==
               built(dir, Map.merge(files, ends(held(policy))))
    end
  end

  # Break: the goal of a quest that extends another read from its own file alone, or a condition in a goal left as it is.
  test "a goal is read whole: its parent's part, and the conditions it names", %{dir: dir} do
    whole = goal(@has)["quests/find_key.json"]
    child = whole |> Map.delete("objective") |> Map.put("extends", "base")

    files =
      Map.merge(ends(@ready), %{
        "quests/base.json" => %{
          "abstract" => true,
          "objective" => %{
            "evidence" => "current_state",
            "policy" => %{"op" => "named", "key" => "held"}
          }
        },
        "conditions/held.json" => @has,
        "quests/find_key.json" => child
      })

    assert built(dir, files) == built(dir, Map.merge(goal(@has), ends(held(@has))))
  end

  # Break: a quest that is not there, or that has no goal a rule can wait for, read as one whose goal is met; what is wrong
  # in a goal told again by each rule that reads it.
  test "a goal that cannot be waited for is refused where it is read", %{dir: dir} do
    at = "reactions/ends.when.quest"

    assert faults(dir, ends(%{@ready | "quest" => "gone"})) ==
             [{"UNRESOLVED_REFERENCE", at, %{"target" => "gone"}}]

    unset = Map.merge(quest(%{"evidence" => "current_state"}), ends(@ready))
    assert {"OUTCOME_MISMATCH", at, %{"why" => "quest_ready"}} in faults(dir, unset)

    itself = Map.put(goal(@has)["quests/find_key.json"], "exchange", %{})
    swap = Map.merge(%{"quests/find_key.json" => itself}, ends(@ready))
    assert {"OUTCOME_MISMATCH", at, %{"why" => "quest_ready"}} in faults(dir, swap)

    lost = goal(%{"op" => "named", "key" => "gone"})

    assert faults(dir, Map.merge(lost, ends(@ready))) ==
             [
               {"UNRESOLVED_REFERENCE", "quests/find_key.objective.policy.key",
                %{"target" => "gone"}}
             ]
  end

  # Break: a goal that waits for itself expanding without end.
  test "a goal that waits for itself is CONDITION_CYCLE at the goal", %{dir: dir} do
    assert faults(dir, Map.merge(goal(@ready), ends(@ready))) ==
             [{"CONDITION_CYCLE", "quests/find_key.objective.policy", %{}}]

    # one kept in an area's one file, told there
    lamp = goal(%{"op" => "quest_ready", "quest" => "lamp"})["quests/find_key.json"]

    assert {"CONDITION_CYCLE", "areas/attic.quests.lamp.objective.policy", %{}} in faults(dir, %{
             "areas/attic.json" => %{"quests" => %{"lamp" => lamp}}
           })
  end

  # Break: a quest named by its full reference looked for under another key, so a sound rule is refused.
  test "a quest is found by its full reference too", %{dir: dir} do
    full = %{
      "cartridge_id" => "quest_sampler",
      "cartridge_version" => src("cartridge.json")["version"],
      "kind" => "quest",
      "key" => "find_key"
    }

    assert built(dir, ends(%{@ready | "quest" => full})) == built(dir, ends(@ready))
  end

  # Break: the refusal's own words not found, so the author is told of a choice or a story point.
  test "the refusal says what to do" do
    d = %{
      "severity" => "error",
      "code" => "OUTCOME_MISMATCH",
      "path" => "reactions/ends.when.quest",
      "data" => %{"why" => "quest_ready"}
    }

    assert [line] = Loka.Content.Explain.lines([d], @src)
    assert line =~ "Set the quest's goal, or remove this condition."
  end
end
