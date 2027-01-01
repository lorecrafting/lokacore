defmodule Loka.ContentLintClockTest do
  # What a rule cannot do with no one there to be told, said before play (loka-biqt2).
  use ExUnit.Case, async: true

  @moduletag :tmp_dir

  @hourly %{"event" => "clock_hour"}
  @ends [%{"op" => "quest.resolve", "quest" => "key", "outcome" => "done"}]
  @ready %{"op" => "quest_ready", "quest" => "key"}

  defp rule(on, steps, more \\ %{}), do: Map.merge(%{"on" => on, "steps" => steps}, more)

  defp seeks(item),
    do: %{"evidence" => "current_state", "policy" => %{"op" => "has_item", "item" => item}}

  # By a folder, as the linter reads conditions and waits already written out.
  defp lint(dir, files, about) do
    for {rel, v} <- Map.put(files, "cartridge", %{}) do
      File.mkdir_p!(Path.dirname("#{dir}/#{rel}"))
      File.write!("#{dir}/#{rel}.json", Jason.encode!(v))
    end

    Enum.filter(Loka.Content.lint_faults(dir), &(&1 =~ about))
  end

  # Breaks: the rule is not found, or only an hourly one, one that asks for the goal itself or by a condition's name is,
  # another quest's goal will do, or a player's own act is told off too.
  test "a rule on time or a death that ends a quest without asking for its goal is a finding", %{
    tmp_dir: dir
  } do
    lint = fn on, policy ->
      files = %{
        "quests/key" => %{"objective" => seeks("rope")},
        "quests/other" => %{"objective" => seeks("bead")},
        "quests/picked" => %{"objective" => %{"evidence" => "post_activation_event"}},
        "conditions/found" => %{"op" => "all", "items" => [@ready]},
        "reactions/end" => rule(on, @ends, if(policy, do: %{"when" => policy}, else: %{}))
      }

      lint(dir, files, "resolves quest")
    end

    for on <- [
          @hourly,
          %{"event" => "status_ticked"},
          %{"event" => "status_expired", "status" => "ill"},
          %{"event" => "entity_died", "victim" => "rat"}
        ] do
      assert ["reactions/end.json: resolves quest key without asking for its goal" <> _] =
               lint.(on, nil)

      assert lint.(on, @ready) == []
    end

    assert [_] = lint.(@hourly, %{@ready | "quest" => "other"})
    assert [_] = lint.(@hourly, %{@ready | "quest" => "picked"})
    assert lint.(@hourly, %{"op" => "all", "items" => [@ready]}) == []
    assert lint.(@hourly, %{"op" => "named", "key" => "found"}) == []
    assert lint.(%{"event" => "status_applied"}, nil) == []
  end

  # Breaks: the bell is not found, only by a rule on time, not by one that is late (`after`, a wait), or a rule that only
  # stills it or the player's own action is told off too.
  test "a rule that rings the bell of a pack is a finding", %{tmp_dir: dir} do
    entered = %{"event" => "entity_entered_room", "room" => "pit"}
    ring = %{"op" => "fact.assign", "fact" => "rung", "value" => true}

    bell =
      rule(%{"event" => "fact_changed", "fact" => "rung"}, [%{"op" => "population.suppress"}])

    pull = %{"outcomes" => %{"success" => %{"steps" => [ring]}}}

    lint = fn on, steps, more ->
      files = %{
        "reactions/dawn" => rule(on, steps, more),
        "reactions/bell" => bell,
        "actions/pull" => pull
      }

      lint(dir, files, "quiets a pack")
    end

    for {on, steps, more} <- [
          {@hourly, [ring], %{}},
          {%{"event" => "entity_died"}, [ring], %{}},
          {entered, [ring], %{}},
          {entered, [ring], %{"after" => 600}},
          {entered, [%{"op" => "wait", "seconds" => 600}, ring], %{}}
        ] do
      assert ["reactions/dawn" <> said] = lint.(on, steps, more)
      assert said =~ "sets rung, which quiets a pack by rule bell"
    end

    assert lint.(@hourly, [%{ring | "value" => false}], %{}) == []
  end
end
