defmodule Loka.ContentStartersSweepTest do
  use ExUnit.Case, async: true
  # mutate-covers: lib/loka/content/starters/world.ex, lib/loka/content/starters/area.ex
  @moduletag :tmp_dir
  @moduletag timeout: 300_000
  alias Loka.Content
  alias Loka.Content.Starters

  # Breaks: Fights, Death or New spawn writing what the compiler refuses into a world that already has
  # something of its own: a day of 10 hours (a sunrise past its end), nothing that holds a thing (corpses
  # need `containment`), people who fight beside the player (two lines more), a pool of less than 10,
  # an action that takes time of its own (no clock may start beside it).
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

    # a fight needs the clock going: none is left without one, but where an action takes time of its own
    timed = for s <- samples, takes_time?(s), do: Path.basename(s)
    assert "check_sampler" in timed
    still = for {{sample, kind}, _, :still} <- done, kind != "death", uniq: true, do: sample
    assert still -- timed == []

    # only a spawn asks first: its camp is east of the first room, where most samples have a way already
    assert for({{_, kind}, _, :asked} <- done, uniq: true, do: kind) == ["populations"]
  end

  # Break: the author's file written in place, so a run cut short leaves it half written (loka-hcnlh.179): what has the
  # file open then sees its bytes go.
  test "a starter puts a whole file in the place of the author's", %{tmp_dir: tmp} do
    dir = Path.join(tmp, "world")
    File.cp_r!("cartridges/resource_sampler", dir)
    was = File.read!(Path.join(dir, "facts.json"))
    File.ln!(Path.join(dir, "facts.json"), Path.join(tmp, "opened"))
    {:ok, _} = Starters.write(dir, "facts", "aa")
    assert File.read!(Path.join(tmp, "opened")) == was
    assert File.read!(Path.join(dir, "facts.json")) =~ ~s("aa")
  end

  defp added(sample, tmp) do
    for kind <- ~w(fights death populations) do
      dir = Path.join([tmp, kind, Path.basename(sample)])
      File.mkdir_p!(Path.dirname(dir))
      File.cp_r!(sample, dir)
      before = files(dir)

      case Starters.write(dir, kind, "body") do
        {:ok, _} ->
          {{Path.basename(sample), kind}, match?({:ok, _, _}, Content.compile(dir)), clock(dir)}

        {:error, _} ->
          {{Path.basename(sample), kind}, files(dir) == before, :asked}
      end
    end
  end

  defp clock(dir) do
    cart = dir |> Path.join("cartridge.json") |> File.read!() |> JSON.decode!()
    if cart["time_policy"], do: :going, else: :still
  end

  defp takes_time?(dir) do
    Enum.any?(Path.wildcard(dir <> "/actions/*.json"), &(File.read!(&1) =~ ~s("duration")))
  end

  defp files(dir) do
    for f <- Path.wildcard(dir <> "/**"), File.regular?(f), into: %{}, do: {f, File.read!(f)}
  end
end
