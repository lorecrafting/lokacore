defmodule Loka.Content.Starters.Spell do
  @moduledoc false
  # A new spell: an action cast by one word, its name, with the facts that say it is learned and was cast.
  import Loka.Content.Starters.Parts
  alias Loka.Content.{Refs, Starters.Area}

  # An action cast by its word (the name itself), and the facts that say it is learned and was cast
  # (an action needs a step: the author puts what it does in its place).
  def files(word, _) do
    cast = %{"op" => "fact.assign", "fact" => "#{word}_cast", "value" => true}

    %{
      "facts.json" => %{"facts" => %{"#{word}_known" => fact(), "#{word}_cast" => fact()}},
      "actions/#{word}.json" => %{
        "name" => p(),
        "aliases" => [word],
        "target" => %{"kind" => "spell", "word" => word, "learned" => "#{word}_known"},
        "priority" => 0,
        "outcomes" => %{"success" => %{"steps" => [cast], "narration" => %{"actor" => p()}}}
      }
    }
  end

  @doc "`:ok`, or why no spell may be cast by `word`: a command's, or another spell's (Loka.Content.Spells)."
  def free(dir, "spell", word) do
    cond do
      word in Refs.commands() -> {:error, "#{word} is a word the game has: choose another"}
      at = holder(dir, word) -> {:error, "#{at} is cast by #{word}: choose another word"}
      true -> :ok
    end
  end

  def free(_, _, _), do: :ok

  # The file of another action cast by `word`; its own (a rerun) has the word as its key.
  defp holder(dir, word) do
    Enum.find_value(actions(dir), fn {f, key, d} ->
      if match?(%{"target" => %{"word" => ^word}}, d) and key != word,
        do: Path.relative_to(f, dir)
    end)
  end

  # Each action with its key and the file it is in: its own, or its area's one file.
  defp actions(dir) do
    own = glob(dir, "actions/*.json") ++ glob(dir, "areas/*/actions/*.json")

    for(f <- own, do: {f, Path.basename(f, ".json"), Area.read(f)}) ++
      for f <- glob(dir, "areas/*.json"),
          {key, d} <- Area.read(f)["actions"] || %{},
          do: {f, key, d}
  end

  defp glob(dir, wild), do: Path.wildcard(Path.join(dir, wild))
end
