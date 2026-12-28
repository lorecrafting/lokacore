defmodule Loka.ContentTheftTest do
  use ExUnit.Case, async: true

  # Breaks (rows 33 and 34; twin of case 8 in kernel/ts/test/theft.test.ts): a bank vault NPC
  # without a get lock, an authored write to the stolen fact, a stolen offer with stock, a
  # non-stolen offer naming another NPC's item, a stolen fact of the wrong scope, or an NPC
  # lock or a stolen offer without world.theft compiles.
  test "theft declarations keep their boundaries" do
    dir = Loka.ContentSource.copy("cartridges/theft_sampler")
    bare = {"cartridge.json", &(&1 |> pop_in(["world", "theft"]) |> elem(1))}
    no_shop = {"npcs/fence.json", &Map.delete(&1, "shop")}
    no_lock = {"npcs/vault.json", &Map.delete(&1, "locks")}
    offer = &{"npcs/fence.json", fn n -> update_in(n, ["shop", "offers", Access.at(0)], &1) end}
    stolen = %{"op" => "fact.assign", "fact" => "stolen", "value" => true}
    vault = {"SCHEMA_VIOLATION", "services/deposit.benefit.vault"}

    diags = fn edits ->
      assert {:error, ds} = Loka.ContentSource.compile(dir, edits)
      Enum.map(ds, &{&1["code"], &1["path"]})
    end

    assert {:ok, _, _} = Loka.ContentSource.compile(dir, [])
    assert diags.([no_lock]) == [vault]

    assert diags.([
             {"reactions/theft_seen.json", &update_in(&1, ["steps"], fn a -> a ++ [stolen] end)}
           ]) ==
             [{"RESERVED_FACT", "reactions/theft_seen.steps[1].fact"}]

    stock = %{"items" => ["purse", "coin"], "buy" => [6, 6]}

    assert diags.([offer.(&Map.put(&1, "stock", stock))]) ==
             [{"SCHEMA_VIOLATION", "npcs/fence.shop.offers[0].stolen"}]

    # Ruling 2026-10-15: nothing reads an NPC lock or a stolen offer without world.theft.
    assert diags.([bare, no_shop]) == [{"SCHEMA_VIOLATION", "npcs/vault.locks"}]

    assert diags.([bare, no_lock]) ==
             for(i <- 0..1, do: {"SCHEMA_VIOLATION", "npcs/fence.shop.offers[#{i}].stolen"})

    assert diags.([offer.(&Map.delete(&1, "stolen"))]) == [
             {"UNRESOLVED_REFERENCE", "npcs/fence.shop"}
           ]

    # Another NPC's item exists, so the row never says nothing defines it (loka-hcnlh.126 re-check).
    assert {:error, [held]} = Loka.ContentSource.compile(dir, [offer.(&Map.delete(&1, "stolen"))])
    refute held["data"]["target"]

    # Breaks (loka-mgcff.30): the row does not say whose shop lacks which item, or that a stolen one has no holder.
    assert [line] = Loka.Content.Explain.lines([held], dir)
    assert line =~ "`fence` does not carry `purse`", line

    loose = {"items/purse.json", &put_in(&1, ["location"], %{"in" => "room", "room" => "square"})}
    assert {:error, [nobody]} = Loka.ContentSource.compile(dir, [loose])
    assert [line] = Loka.Content.Explain.lines([nobody], dir)
    assert line =~ "Nobody carries `purse`", line

    # Pass-1 GE3: a fence names its refusal of honest goods.
    assert diags.([{"text.json", &Map.delete(&1, "shop.not_stolen")}]) == [
             {"UNRESOLVED_REFERENCE", "npcs/fence.shop.offers"}
           ]

    assert diags.([{"facts.json", &put_in(&1, ["facts", "stolen", "scopes"], ["player"])}]) ==
             [{"FACT_SCOPE_UNSUPPORTED", "cartridge.world.theft.stolen"}]

    theft = &{"cartridge.json", fn c -> put_in(c, ["world", "theft" | &1], "nope") end}

    assert diags.([theft.(["skill"])]) == [
             {"UNRESOLVED_REFERENCE", "cartridge.world.theft.skill"}
           ]

    assert diags.([theft.(["narration", "seen"])]) == [
             {"UNRESOLVED_REFERENCE", "cartridge.world.theft.narration.seen"}
           ]

    nope = %{"op" => "fact_compare", "fact" => "nope", "equals" => true}

    assert diags.([{"npcs/vault.json", &put_in(&1, ["locks", "get"], nope)}]) ==
             [{"UNRESOLVED_REFERENCE", "npcs/vault.locks.get.fact"}]
  end
end
