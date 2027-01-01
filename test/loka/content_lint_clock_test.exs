defmodule Loka.ContentLintClockTest do
  # What a rule that time sets off cannot do, said before play (loka-biqt2).
  use ExUnit.Case, async: true

  alias Loka.Content.LintClock

  defp rule(on, steps, policy \\ nil), do: %{"on" => on, "steps" => steps, "when" => policy}
  @hourly %{"event" => "clock_hour"}
  @timed [
    @hourly,
    %{"event" => "status_ticked"},
    %{"event" => "status_expired", "status" => "ill"}
  ]
  @ends [%{"op" => "quest.resolve", "quest" => "key", "outcome" => "done"}]
  @ready %{"op" => "quest_ready", "quest" => "key"}

  defp seeks(item),
    do: %{"evidence" => "current_state", "policy" => %{"op" => "has_item", "item" => item}}

  # Breaks: the rule is not found, or only an hourly one, one that asks for the goal itself or by a condition's name is
  # (the linter reads both written out, so this goes by a folder), another quest's goal will do, or a player's own act is
  # told off too.
  @tag :tmp_dir
  test "a rule on time that ends a quest without asking for its goal is a finding", %{
    tmp_dir: dir
  } do
    lint = fn on, policy ->
      files = %{
        "cartridge" => %{},
        "quests/key" => %{"objective" => seeks("rope")},
        "quests/other" => %{"objective" => seeks("bead")},
        "quests/picked" => %{"objective" => %{"evidence" => "post_activation_event"}},
        "conditions/found" => %{"op" => "all", "items" => [@ready]},
        "reactions/end" => Map.reject(rule(on, @ends, policy), &(elem(&1, 1) == nil))
      }

      for {rel, v} <- files do
        File.mkdir_p!(Path.dirname("#{dir}/#{rel}"))
        File.write!("#{dir}/#{rel}.json", Jason.encode!(v))
      end

      Enum.filter(Loka.Content.lint_faults(dir), &(&1 =~ "resolves quest"))
    end

    for on <- @timed do
      assert ["reactions/end.json: resolves quest key when time sets it off" <> _] =
               lint.(on, nil)

      assert lint.(on, @ready) == []
    end

    assert [_] = lint.(@hourly, %{@ready | "quest" => "other"})
    assert [_] = lint.(@hourly, %{@ready | "quest" => "picked"})
    assert lint.(@hourly, %{"op" => "all", "items" => [@ready]}) == []
    assert lint.(@hourly, %{"op" => "named", "key" => "found"}) == []
    assert lint.(%{"event" => "status_applied"}, nil) == []
  end

  # Breaks: the bell is not found, only by an hourly rule, or one that time only stills is.
  test "a rule on time that rings the bell of a pack is a finding" do
    bell =
      rule(%{"event" => "fact_changed", "fact" => "rung"}, [%{"op" => "population.suppress"}])

    lint = fn on, value ->
      ring = rule(on, [%{"op" => "fact.assign", "fact" => "rung", "value" => value}])
      LintClock.run(%{"reactions/dawn.json" => ring, "reactions/bell.json" => bell})
    end

    for on <- @timed do
      assert ["reactions/dawn.json: sets rung, which quiets a pack by rule bell" <> _] =
               lint.(on, true)
    end

    assert lint.(@hourly, false) == []
    assert lint.(%{"event" => "status_applied"}, true) == []
  end
end
