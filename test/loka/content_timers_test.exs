defmodule Loka.ContentTimersTest do
  use ExUnit.Case, async: true

  @kind "TIMERS_CROWDED"

  # Break: a kind of timer left out of the count or counted twice, or the warning early, late or
  # missing. The showcase starts with 30 jobs in the kernel (`newWorld`): 15 restocks, 5
  # populations, 9 routines and one for its 7 hourly rules; half of `pending_jobs` is 512.
  test "a world over half full of timers warns and still compiles" do
    dir = Loka.ContentSource.copy("cartridges/toolbox_showcase")
    home = Path.join(dir, "areas/homestead/replenish")
    eel = File.read!(Path.join(home, "eel.json"))
    for i <- 1..482, do: File.write!(Path.join(home, "eel_#{i}.json"), eel)
    assert {:ok, _, half} = Loka.ContentSource.compile(dir, [])
    refute Enum.any?(half, &(&1["code"] == @kind))

    File.write!(Path.join(home, "eel_483.json"), eel)
    assert {:ok, _, over} = Loka.ContentSource.compile(dir, [])

    assert [%{"severity" => "warning", "data" => data}] =
             Enum.filter(over, &(&1["code"] == @kind))

    assert data == %{"timers" => 513, "limit" => 1024}
  end

  # Break: a world whose time could never move compiles (mobile many_due.test.ts, 1,025 timers), or
  # one at the limit is refused; or the group's wage is not counted, or a rule that no hour sets off is.
  test "a world over the limit of timers is refused" do
    severity = fn restocks ->
      rule = {nil, nil, %{"on" => %{"event" => "item_acquired"}}}
      defs = %{"replenish" => Map.new(1..restocks, &{&1, nil}), "reaction" => %{"a" => rule}}
      waged = {nil, %{"world" => %{"group" => %{"wage" => %{}}}}}
      for d <- Loka.Content.Timers.check(defs, waged), do: d["severity"]
    end

    assert severity.(1023) == ["warning"]
    assert severity.(1024) == ["error"]
  end
end
