defmodule Loka.ContentStartersSweepTest do
  use ExUnit.Case, async: true
  # mutate-covers: lib/loka/content/starters/world.ex
  @moduletag :tmp_dir
  @moduletag timeout: 300_000
  alias Loka.Content
  alias Loka.Content.Starters

  # Breaks: Fights, Death or New spawn writing what the compiler refuses into a world that already has
  # something of its own: a day of 10 hours (a sunrise past its end), nothing that holds a thing (corpses
  # need `containment`), people who fight beside the player (two lines more), a pool of less than 10.
  test "Fights, Death and New spawn compile on every sample world, or write nothing", %{
    tmp_dir: tmp
  } do
    samples = for f <- Path.wildcard("cartridges/*_sampler/cartridge.json"), do: Path.dirname(f)
    assert length(samples) > 100

    done =
      samples
      |> Task.async_stream(&added(&1, tmp), max_concurrency: 2, timeout: :infinity)
      |> Enum.flat_map(fn {:ok, rows} -> rows end)

    assert for({where, false, _} <- done, do: where) == []

    # only a spawn asks first: its camp is east of the first room, where most samples have a way already
    assert for({{_, kind}, _, :asked} <- done, uniq: true, do: kind) == ["populations"]
  end

  defp added(sample, tmp) do
    for kind <- ~w(fights death populations) do
      dir = Path.join([tmp, kind, Path.basename(sample)])
      File.mkdir_p!(Path.dirname(dir))
      File.cp_r!(sample, dir)
      before = files(dir)

      case Starters.write(dir, kind, "body") do
        {:ok, _} ->
          {{Path.basename(sample), kind}, match?({:ok, _, _}, Content.compile(dir)), :written}

        {:error, _} ->
          {{Path.basename(sample), kind}, files(dir) == before, :asked}
      end
    end
  end

  defp files(dir) do
    for f <- Path.wildcard(dir <> "/**"), File.regular?(f), into: %{}, do: {f, File.read!(f)}
  end
end
