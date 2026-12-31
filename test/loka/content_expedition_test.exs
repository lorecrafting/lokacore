defmodule Loka.ContentExpeditionTest do
  use ExUnit.Case, async: true

  @dir "cartridges/expedition_sampler"
  @kat JSON.decode!(File.read!("protocol/fixtures/expedition_sampler_hash.json"))

  # Breaks: an expedition short ref left a string or an authored edge reshaped in the artifact
  # (protocol/fixtures/expedition_sampler_hash.json, pinned compiler output).
  test "expedition_sampler compiles to its pinned artifact without warnings" do
    expected = ~s({"cartridge":#{@kat["canonical"]},"content_hash":"#{@kat["sha256"]}"})
    assert Loka.Content.compile(@dir) == {:ok, expected, []}
  end

  # Breaks: a declared route accepts a direction that cannot perform its claimed physical transfer.
  test "a nonexistent physical edge is refused at the expedition declaration" do
    dir = Loka.ContentSource.copy(@dir)
    north = &put_in(&1, ["expedition", "route", Access.at(0), "direction"], "north")
    assert {:error, diags} = Loka.ContentSource.compile(dir, [{"quests/night_walk.json", north}])

    assert {"OUTCOME_MISMATCH", "quests/night_walk.expedition.route"} in Enum.map(
             diags,
             &{&1["code"], &1["path"]}
           )
  end

  # Breaks: a rule completes the quest its last step ends: the rule's step faults, and with it the player's move or the
  # world's clock. Failing it is an ending of the author's own.
  test "a rule cannot complete an expedition's quest, and can fail it" do
    dir = Loka.ContentSource.copy(@dir)

    ends = fn op, on ->
      Loka.ContentSource.compile(dir, [
        {"cartridge.json", &put_in(&1, ["requires", "capabilities", "reaction"], 1)},
        {"reactions/early.json",
         %{"on" => on, "steps" => [%{"op" => op, "quest" => "night_walk", "outcome" => "done"}]}}
      ])
    end

    for on <- [
          %{"event" => "entity_entered_room", "room" => "glade"},
          %{"event" => "clock_hour"}
        ] do
      assert {:error, [d]} = ends.("quest.resolve", on)

      assert {d["code"], d["path"], d["data"]} ==
               {"OUTCOME_MISMATCH", "reactions/early.steps[0].op",
                %{"why" => "quest_ends_itself"}}

      assert [line] = Loka.Content.Explain.lines([d], dir)
      assert line =~ "ends this quest itself" and line =~ "Remove this step"
      assert {:ok, _, _} = ends.("quest.fail", on)
    end
  end
end
