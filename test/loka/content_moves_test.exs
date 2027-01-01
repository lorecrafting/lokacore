defmodule Loka.ContentMovesTest do
  use ExUnit.Case, async: true

  # Breaks (cartridge.md "Move declarations"): the compiler takes a move no round could use as written. One row
  # each: no length for the queue; a duration, a craft, a luck check or one against a detail's rating; no reason; a step that is not status.apply,
  # names its own npc, or applies a status that outlives the round (by a second, or for good); steps sent to the foe
  # where there are none; neither a strike nor a step; an unknown line. And an action that is no move has no step.
  test "a move the round cannot use is refused" do
    dir = Loka.ContentSource.copy("cartridges/spell_effects_sampler")
    ward = JSON.decode!(File.read!(dir <> "/actions/ward.json"))
    strike = %{"attacks" => 1, "chance" => 0, "damage" => 0}
    step = ["outcomes", "success", "steps", Access.at(0)]

    guard =
      Map.merge(ward, %{"target" => %{"kind" => "move"}, "reason" => "narration.ward"})

    queue = {"cartridge.json", &put_in(&1, ["world", "combat", "queue"], 3)}
    unqueued = {"cartridge.json", &(pop_in(&1, ["world", "combat", "queue"]) |> elem(1))}
    brief = {"statuses/warded.json", &Map.merge(&1, %{"duration" => 149})}

    refused = fn change, rest ->
      edits = [queue, brief, {"actions/ward.json", change.(guard)} | rest]

      case Loka.ContentSource.compile(dir, edits) do
        {:ok, _, []} -> []
        {:error, diags} -> Enum.map(diags, &{&1["path"], &1["data"]["error"] || &1["code"]})
      end
    end

    put = fn path, value -> &put_in(&1, path, value) end
    move = "actions/ward"
    bare = put.(["outcomes", "success", "steps"], [])
    none = {move <> ".outcomes.success.steps", "too_few_items"}
    status = &[{"statuses/warded.json", fn s -> Map.merge(s, &1) end}]

    words = %{"hit" => "gone", "miss" => "narration.ward"}
    worded = put.(["target", "strike"], Map.put(strike, "narration", words))
    hall = %{"in" => "room", "room" => "hall"}
    craft = %{"yield" => %{"items" => ["glowdust"], "from" => hall}}
    rated = %{"key" => "ward", "kind" => "opposed", "attribute" => "might"}
    luck = %{"key" => "ward", "kind" => "luck", "chance" => 50}

    for {change, rest, want} <- [
          {& &1, [], []},
          {&put_in(bare.(&1), ["target", "strike"], strike), [], []},
          {& &1, [unqueued], [{"cartridge.world.combat.queue", "missing_property"}]},
          {put.(["duration"], 60), [], [{move <> ".duration", "invalid_value"}]},
          {&Map.delete(&1, "reason"), [], [{move <> ".reason", "missing_property"}]},
          {put.(step, %{"op" => "damage", "npc" => "wight", "kind" => "fire", "amount" => 1}), [],
           [{move <> ".outcomes.success.steps[0].op", "invalid_value"}]},
          {put.(step ++ ["npc"], "wight"), [],
           [{move <> ".outcomes.success.steps[0].npc", "invalid_value"}]},
          {& &1, status.(%{"duration" => 150}),
           [{move <> ".outcomes.success.steps[0].status", "invalid_value"}]},
          {& &1, status.(%{"duration" => "permanent"}),
           [{move <> ".outcomes.success.steps[0].status", "invalid_value"}]},
          {&put_in(bare.(&1), ["target"], %{"kind" => "move", "at" => "foe", "strike" => strike}),
           [], [{move <> ".target.at", "invalid_value"}]},
          {bare, [], [none]},
          {worded, [], [{move <> ".target.strike.narration.hit", "UNRESOLVED_REFERENCE"}]},
          {put.(["craft"], craft), [], [{move <> ".craft", "invalid_value"}]},
          {put.(["check"], luck), [], [{move <> ".check.kind", "invalid_value"}]},
          {put.(["check"], rated), [], [{move <> ".check", "invalid_value"}]},
          {fn _ -> bare.(ward) end, [], [none]}
        ] do
      got = refused.(change, rest)

      # the sampler lacks what a duration, a craft and a check need, so those rows are refused for that too
      assert {want -- got, got == []} == {[], want == []}
    end
  end
end
