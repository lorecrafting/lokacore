defmodule Loka.ContentVoicesTest do
  use ExUnit.Case, async: true

  # Breaks (toolbox row FD2; twin of voices.test.ts): the compiler stops walking the
  # skill_compare leaf, so an undeclared skill compiles and fails in play, the leaf loses its
  # skill@1 owner, or a retired `asides` field compiles; or an NPC's `room_line_variants` do not, their
  # words' key missing unsaid (the Book draws them, owner 2026-12-24).
  test "skill_compare: reference and owner; asides refused; an NPC's room_line_variants read" do
    dir = Loka.ContentSource.copy("cartridges/voices_sampler")
    assert {:ok, _, _} = Loka.ContentSource.compile(dir, [])
    no_scripted = {"actions/read_glyphs.json", nil}

    unowned =
      {"cartridge.json",
       &update_in(&1, ["requires", "capabilities"], fn c -> Map.delete(c, "skill") end)}

    for {changes, path, data} <- [
          {[
             {"npcs/sage.json",
              &put_in(&1, ["description_variants", Access.at(0), "when", "skill"], "ghost")}
           ], "npcs/sage.description_variants[0].when.skill",
           %{"target" => "voices_sampler@0.0.1:skill/ghost"}},
          {[unowned, no_scripted], "npcs/sage.description_variants[0].when.op",
           %{"capability" => "skill"}}
        ] do
      assert {:error, diags} = Loka.ContentSource.compile(dir, changes)
      assert %{"data" => ^data} = Enum.find(diags, &(&1["path"] == path)), inspect(diags)
    end

    asides = {"rooms/hall.json", &Map.put(&1, "asides", [])}
    assert {:error, diags} = Loka.ContentSource.compile(dir, [asides])
    assert [%{"code" => "UNKNOWN_FIELD", "path" => "rooms/hall.asides"}] = diags

    line = fn key ->
      variant = %{
        "when" => %{"op" => "skill_compare", "skill" => "lore", "at_least" => 2},
        "description" => key
      }

      {"npcs/sage.json", &Map.put(&1, "room_line_variants", [variant])}
    end

    assert {:ok, _, _} = Loka.ContentSource.compile(dir, [line.("npc.sage.line")])
    assert {:error, diags} = Loka.ContentSource.compile(dir, [line.("npc.sage.nothing")])
    assert [%{"path" => "npcs/sage.room_line_variants[0].description"}] = diags

    # Breaks (owner 2026-12-24): a line for one room not compiled to that room, or a room that is not there let through.
    at = fn room ->
      variant = %{"room" => room, "description" => "npc.sage.line"}
      {"npcs/sage.json", &Map.put(&1, "room_line_variants", [variant])}
    end

    assert {:ok, bytes, _} = Loka.ContentSource.compile(dir, [at.("hall")])
    sage = JSON.decode!(bytes)["cartridge"]["npcs"]["voices_sampler@0.0.1:npc/sage"]
    assert [%{"room" => %{"kind" => "room", "key" => "hall"}}] = sage["room_line_variants"]
    assert {:error, diags} = Loka.ContentSource.compile(dir, [at.("nowhere")])
    assert [%{"path" => "npcs/sage.room_line_variants[0].room"}] = diags
  end
end
