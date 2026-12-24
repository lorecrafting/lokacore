defmodule Loka.ContentSpellStarterTest do
  use ExUnit.Case, async: true
  @moduletag :tmp_dir
  alias Loka.Content.Starters

  # Breaks: a spell named by a word no player can type (the compile refuses it, with the file already written), or
  # one cast by a word other than its name or known from the start.
  test "a new spell is cast by its name once its own fact is true", %{tmp_dir: tmp} do
    dir = Path.join(tmp, "mine")
    assert {:ok, _} = Starters.write(dir, "cartridge", dir)
    read = &(dir |> Path.join(&1) |> File.read!() |> JSON.decode!())

    for bad <- ["my_spell", "lux2", String.duplicate("a", 33)],
        do:
          assert({:error, "a spell's name is its word" <> _} = Starters.write(dir, "spell", bad))

    assert {:ok, _} = Starters.write(dir, "spell", "lux")
    target = %{"kind" => "spell", "word" => "lux", "learned" => "lux_known"}
    assert %{"target" => ^target, "aliases" => ["lux"]} = read.("actions/lux.json")
    assert %{"facts" => %{"lux_known" => fact}} = read.("facts.json")
    assert %{"value_type" => %{"default" => false}, "scopes" => ["player"]} = fact
  end
end
