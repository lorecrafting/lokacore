# loka-325f8: what the compiler says of `world.ending`, the end_story step and the engine's story_ended.
defmodule Loka.ContentEndingTest do
  use ExUnit.Case, async: true

  setup_all do: %{dir: Loka.ContentSource.copy("cartridges/ending_sampler")}

  defp rule(change), do: {"reactions/ledger_closed.json", change}
  defp on(event), do: rule(&Map.put(&1, "on", event))
  defp steps(list), do: rule(&Map.put(&1, "steps", list))
  defp world(change), do: {"cartridge.json", &update_in(&1, ["world"], change)}

  defp refused(dir, edits) do
    assert {:error, diags} = Loka.ContentSource.compile(dir, edits)
    for d <- diags, do: {d["code"], d["path"], d["data"]["why"] || d["data"]["field"]}
  end

  @owned %{
    "version" => 1,
    "value_type" => %{"type" => "bool", "default" => false},
    "scopes" => ["player"],
    "meaning" => "x"
  }

  # Breaks: a rule closes a story that has no page to open, twice at once, or by the clock's hand
  # and not the player's (a story point and a choice opening may come with an hour that passes).
  test "end_story is once in a rule on the player's own act, in a world with an ending", %{
    dir: dir
  } do
    end_story = %{"op" => "end_story"}
    op = "reactions/ledger_closed.steps[0].op"
    assert {:ok, _, _} = Loka.ContentSource.compile(dir, [])

    for {edit, refusal} <- [
          {world(&Map.delete(&1, "ending")), {"OUTCOME_MISMATCH", op, "end_story_no_ending"}},
          {steps([end_story, end_story]),
           {"DUPLICATE_DEFINITION", "reactions/ledger_closed.steps[1]", nil}},
          {steps([%{"op" => "wait", "seconds" => 30}, end_story]),
           {"SCHEMA_VIOLATION", "reactions/ledger_closed.steps[1].op", "wait_event"}},
          {on(%{"event" => "clock_hour"}), {"OUTCOME_MISMATCH", op, "end_story_event"}},
          {on(%{"event" => "choice_opened"}), {"OUTCOME_MISMATCH", op, "end_story_event"}},
          {on(%{"event" => "story_point_reached"}), {"OUTCOME_MISMATCH", op, "end_story_event"}}
        ],
        do: assert(refused(dir, [edit]) == [refusal])
  end

  # Breaks: a rule waits for an action no file defines, in a world with others or with none,
  # and compiles: it would never run (loka-mgcff.35).
  test "a rule waits only for an action there is", %{dir: dir} do
    waits = &on(%{"event" => "action_completed", "action" => &1})
    assert {:ok, _, _} = Loka.ContentSource.compile(dir, [waits.("close_ledger")])

    none = [{"actions/close_ledger.json", nil}, {"scenes/dedication.json", nil}]

    for edits <- [[waits.("close_legder")], none] do
      assert {:error, [%{"code" => "UNRESOLVED_REFERENCE", "path" => path} = d]} =
               Loka.ContentSource.compile(dir, edits)

      assert path == "reactions/ledger_closed.on.action"
      assert Enum.join(Loka.Content.Explain.lines([d], dir)) =~ "Nothing defines the action"
    end
  end

  # Breaks: a rule waits for a built-in command's action, which never completes, or is told that
  # nothing defines an action whose file is there.
  test "a rule cannot wait for a command's action", %{dir: dir} do
    grab = %{
      "name" => "actions.close_ledger",
      "command" => "take",
      "target" => %{"kind" => "none"},
      "input" => [],
      "priority" => 0,
      "accessibility" => "actions.close_ledger"
    }

    waits = on(%{"event" => "action_completed", "action" => "grab"})

    assert refused(dir, [{"actions/grab.json", grab}, waits]) ==
             [{"OUTCOME_MISMATCH", "reactions/ledger_closed.on.action", "command_action"}]
  end

  # Breaks: an author's own `story_ended` stands in for the engine's, in a world with the block or
  # one that may add it later; a file sets or reads the engine's; or the refusal sends its writer to
  # define the fact that is then refused.
  test "story_ended is the engine's alone", %{dir: dir} do
    fact = {"facts.json", &put_in(&1, ["facts", "story_ended"], @owned)}
    no_ending = [world(&Map.delete(&1, "ending")), {"reactions/ledger_closed.json", nil}]
    taken = [{"RESERVED_FACT", "facts.facts.story_ended", "story_ended"}]
    assert refused(dir, [fact]) == taken
    assert refused(dir, [fact | no_ending]) == taken

    set = %{"op" => "fact.assign", "fact" => "story_ended", "value" => true}
    read = %{"op" => "fact_compare", "fact" => "story_ended", "equals" => true}

    for {edit, path} <- [
          {steps([set]), "reactions/ledger_closed.steps[0].fact"},
          {rule(&Map.put(&1, "when", read)), "reactions/ledger_closed.when.fact"}
        ] do
      assert {:error, [%{"code" => "UNRESOLVED_REFERENCE", "path" => ^path} = d]} =
               Loka.ContentSource.compile(dir, [edit])

      assert Enum.join(Loka.Content.Explain.lines([d], dir)) =~ "Only the engine reads and writes"
    end
  end

  # Breaks: a world with an ending and no fact of its own has nowhere to write that it ended, or
  # asks no engine for facts; or a world with no ending carries a fact it never reads.
  test "a world with an ending carries the engine's fact, and only such a world", %{dir: dir} do
    bare = [
      {"facts.json", nil},
      {"cartridge.json",
       &update_in(&1, ["requires", "capabilities"], fn c -> Map.drop(c, ["fact", "scene"]) end)},
      {"scenes/dedication.json", nil}
    ]

    assert {:ok, json, _} = Loka.ContentSource.compile(dir, bare)
    world = JSON.decode!(json)["cartridge"]
    assert [%{"key" => "story_ended", "scopes" => ["player"]}] = Map.values(world["facts"])
    assert world["manifest"]["requires"]["capabilities"]["fact"] == 1

    none = [world(&Map.delete(&1, "ending")), {"reactions/ledger_closed.json", nil}]
    assert {:ok, json, _} = Loka.ContentSource.compile(dir, none)
    refute json =~ "story_ended"
  end

  # Breaks: the last page shows a key for its words, or a link that is no web address, or reads as
  # one of the world's own links and goes nowhere.
  test "the afterword's words exist and link only to https", %{dir: dir} do
    path = "cartridge.world.ending.afterword[1]"
    text = &{"text.json", fn t -> Map.put(t, "afterword.two", &1) end}

    assert refused(dir, [{"text.json", &Map.delete(&1, "afterword.two")}]) ==
             [{"UNRESOLVED_REFERENCE", path, nil}]

    for prose <- ["[~](http://example.com/)", "[~](landing)", "[~]"],
        do: assert(refused(dir, [text.(prose)]) == [{"SCHEMA_VIOLATION", path, "afterword_link"}])
  end

  # Breaks: an unrelated slip in cartridge.json is told with a second one, that the ending is missing.
  test "a refused cartridge.json is not also called a world without an ending", %{dir: dir} do
    slip = {"cartridge.json", &Map.put(&1, "x", 1)}
    assert [{"UNKNOWN_FIELD", "cartridge.x", nil}] = refused(dir, [slip])
  end
end
