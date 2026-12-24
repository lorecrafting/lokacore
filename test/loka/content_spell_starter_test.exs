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

    assert {:error, "ignite is a word the game has" <> _} = Starters.write(dir, "spell", "ignite")
    assert {:ok, _} = Starters.write(dir, "spell", "lux")
    target = %{"kind" => "spell", "word" => "lux", "learned" => "lux_known"}
    assert %{"target" => ^target, "aliases" => ["lux"]} = read.("actions/lux.json")
    assert %{"facts" => %{"lux_known" => fact}} = read.("facts.json")
    assert %{"value_type" => %{"default" => false}, "scopes" => ["player"]} = fact
  end

  # Breaks (review of slice 13): two spells cast by one word, which the compile refuses once both are written; one
  # in the file of an area named as the word too; or a rerun of a spell taken for another.
  test "a word another spell is cast by is refused, whatever its key and wherever it is", %{
    tmp_dir: tmp
  } do
    for {file, wrap} <- [
          {"actions/old.json", & &1},
          {"areas/fen/actions/far.json", & &1},
          {"areas/fen.json", &%{"actions" => %{"old" => &1}}},
          {"areas/lux.json", &%{"actions" => %{"old" => &1}}}
        ] do
      dir = Path.join(tmp, Path.basename(file, ".json") <> "_world")
      assert {:ok, _} = Starters.write(dir, "cartridge", dir)
      path = Path.join(dir, file)
      File.mkdir_p!(Path.dirname(path))
      File.write!(path, JSON.encode!(wrap.(%{"target" => %{"kind" => "spell", "word" => "lux"}})))
      assert {:error, said} = Starters.write(dir, "spell", "lux")
      assert said == "#{file} is cast by lux: choose another word"
      refute File.exists?(Path.join(dir, "actions/lux.json"))
      assert {:ok, _} = Starters.write(dir, "spell", "nox")
      assert {:ok, []} = Starters.write(dir, "spell", "nox")
    end
  end
end
