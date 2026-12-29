defmodule Loka.Content.Ending do
  @moduledoc """
  The end of the story (cartridge.md, Ending declarations): `world.ending`, the `end_story` step and
  the engine's `story_ended` fact. The fact joins the cartridge only once every check has passed, so
  content that reads or writes it names a fact nothing defines.
  """
  import Loka.Content.Source, only: [diag: 2, diag: 3, at: 2]

  @fact %{
    "key" => "story_ended",
    "version" => 1,
    "value_type" => %{"type" => "bool", "default" => false},
    "scopes" => ["player"],
    "meaning" => "The story has ended for good (reaction@1): only its end_story step writes it."
  }

  @doc "The manifest with fact@1 required when the world has an ending, else unchanged."
  @spec requires(map(), map()) :: map()
  def requires(m, %{"world" => %{"ending" => _}}),
    do: update_in(m, ["requires", "capabilities"], &Map.put(&1, "fact", 1))

  def requires(m, _), do: m

  @doc "`defs` with the engine's fact when the world has an ending."
  @spec facts(map(), {term(), map()}) :: map()
  def facts(defs, {_, %{"world" => %{"ending" => _}}}),
    do: put_in(defs, ["fact", "story_ended"], {"cartridge.json", [], @fact})

  def facts(defs, _), do: defs

  @doc "The reserved name, the step without its block, and the afterword's text and links."
  @spec check(map() | nil, map(), {term(), map()}, {map(), map() | :unknown}) :: [map()]
  # A refused cartridge.json has its own diagnostics, and leaves no settings to judge by.
  def check(nil, _, _, _), do: []

  def check(_, defs, {_, settings}, {_, text}) do
    ending = get_in(settings, ["world", "ending"])

    reserved(defs["fact"]) ++
      if(ending, do: afterword(ending["afterword"], text), else: blockless(defs["reaction"]))
  end

  # In every world, so that adding the block later never meets an authored fact of its name.
  defp reserved(%{"story_ended" => {rel, steps, _}}),
    do: [diag("RESERVED_FACT", at(rel, steps), %{"field" => "story_ended"})]

  defp reserved(_), do: []

  defp blockless(rules) do
    for {_, {rel, steps, %{"steps" => then}}} <- rules,
        {%{"op" => "end_story"}, i} <- Enum.with_index(then),
        do:
          diag("OUTCOME_MISMATCH", at(rel, steps ++ ["steps", i, "op"]), %{
            "why" => "end_story_no_ending"
          })
  end

  defp afterword(keys, text) do
    for {key, i} <- Enum.with_index(keys),
        text != :unknown,
        d <- line("cartridge.world.ending.afterword[#{i}]", text[key]),
        do: d
  end

  defp line(path, nil), do: [diag("UNRESOLVED_REFERENCE", path)]

  # The afterword stands outside the world, so prose's `[words](key)` and `[words]` lead nowhere here.
  defp line(path, prose) do
    if Regex.replace(~r{\[[^\[\]]+\]\(https://[^\s()]+\)}, prose, "") =~ ~r/[\[\]]/,
      do: [diag("SCHEMA_VIOLATION", path, %{"why" => "afterword_link"})],
      else: []
  end
end
