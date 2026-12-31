defmodule Loka.ContentLintClockTest do
  # What an hourly rule cannot do, said before play (loka-biqt2).
  use ExUnit.Case, async: true

  alias Loka.Content.LintClock

  defp rule(on, steps, policy \\ nil), do: %{"on" => on, "steps" => steps, "when" => policy}
  @hourly %{"event" => "clock_hour"}
  @ends [%{"op" => "quest.resolve", "quest" => "key", "outcome" => "done"}]
  @ready %{"op" => "quest_ready", "quest" => "key"}

  # Breaks: the rule is not found, one that asks for the goal itself or by a condition's name is, another quest's goal
  # will do, or a player's own act is told off too.
  test "an hourly rule that ends a quest without asking for its goal is a finding" do
    lint = fn on, policy ->
      conditions = %{
        "conditions/found.json" => %{
          "op" => "all",
          "items" => [%{"op" => "named", "key" => "deep"}]
        },
        "conditions/deep.json" => @ready,
        "conditions/loop.json" => %{"op" => "named", "key" => "loop"}
      }

      LintClock.run(Map.put(conditions, "reactions/end.json", rule(on, @ends, policy)))
    end

    assert ["reactions/end.json: resolves quest key at a set hour" <> _] = lint.(@hourly, nil)
    assert [_] = lint.(@hourly, %{@ready | "quest" => "other"})
    assert [_] = lint.(@hourly, %{"op" => "named", "key" => "loop"})
    assert lint.(@hourly, %{"op" => "all", "items" => [@ready]}) == []
    assert lint.(@hourly, %{"op" => "named", "key" => "found"}) == []

    done = %{"op" => "quest_state", "quest" => "key", "state" => "objectives_complete"}
    assert lint.(@hourly, done) == []
    assert lint.(%{"event" => "item_acquired"}, nil) == []
  end

  # Breaks: the bell is not found, or one the clock only stills is.
  test "an hourly rule that rings the bell of a pack is a finding" do
    bell =
      rule(%{"event" => "fact_changed", "fact" => "rung"}, [%{"op" => "population.suppress"}])

    lint = fn value ->
      ring = rule(@hourly, [%{"op" => "fact.assign", "fact" => "rung", "value" => value}])
      LintClock.run(%{"reactions/dawn.json" => ring, "reactions/bell.json" => bell})
    end

    assert ["reactions/dawn.json: sets rung, which quiets a pack by rule bell" <> _] = lint.(true)
    assert lint.(false) == []
  end
end
