defmodule Loka.Content.Starters.Area do
  @moduledoc """
  Area folders for `Loka.Content.Starters`: which file holds a definition, and where `--area` puts a
  new one (cartridge area layout design, section 7).
  """

  @doc "The one area folder's copy of `rel` (`areas/<area>/<rel>`), else the root one (a new file)."
  def home(dir, rel) do
    case Path.wildcard(Path.join([dir, "areas/*", rel])) do
      [found] -> Path.relative_to(found, dir)
      _ -> rel
    end
  end

  @doc "Writes `bytes` beside `path`, then in its place: a run cut short leaves the author's file whole."
  def write!(path, bytes) do
    File.rm("#{path}.tmp")
    File.write!("#{path}.tmp", bytes, [:exclusive])
    File.rename!("#{path}.tmp", path)
  end

  @doc "The decoded JSON at `path`, `%{}` when it is missing; throws `{:bad_json, path}`."
  def read(path) do
    case File.read(path) do
      {:ok, text} ->
        case JSON.decode(text) do
          {:ok, value} -> value
          _ -> throw({:bad_json, path})
        end

      _ ->
        %{}
    end
  end

  @doc "The area a starter goes into: `area` once checked, else the `from` room's area folder."
  def pick(_, _, nil, nil), do: {:ok, nil}

  # A bundled or root room's new neighbour, or cutscene (`--from <room>`), goes to the root.
  def pick(dir, _, nil, from) when is_tuple(from) or is_binary(from) do
    room = if is_tuple(from), do: elem(from, 0), else: from

    case Path.split(home(dir, "rooms/#{room}.json")) do
      ["areas", area | _] -> {:ok, area}
      _ -> {:ok, nil}
    end
  end

  def pick(dir, kind, area, _) do
    cond do
      !(area =~ ~r/^[a-z][a-z0-9_]{0,63}$/) ->
        {:error, "--area: an area is lowercase letters, digits and _, 64 at most (got #{area})"}

      kind != "rooms" and first_room(dir, area) == nil ->
        {:error, "no rooms in areas/#{area} yet: bin/loka new areas #{area} first"}

      true ->
        {:ok, area}
    end
  end

  @doc "The first concrete room file in `areas/<area>/rooms/`, else of `areas/<area>.json`, or nil."
  def first_room(dir, area) do
    # An abstract room is no place: the compile drops it (Extends.flatten; loka-hcnlh.156).
    files = Path.wildcard(Path.join([dir, "areas", area, "rooms/*.json"]))

    case for(f <- files, !match?(%{"abstract" => true}, read(f)), do: Path.basename(f, ".json")) do
      [first | _] ->
        first

      # The compiler counts a bundle's rooms as its area's (Loka.Content.Areas.check/1).
      [] ->
        for({k, r} <- bundled(dir, area), r["abstract"] != true, do: k) |> Enum.min(fn -> nil end)
    end
  end

  @doc "The rooms object of the bundle `areas/<area>.json`, `%{}` when it has none."
  def bundled(dir, area) do
    case read(Path.join([dir, "areas", area <> ".json"])) do
      %{"rooms" => %{} = rooms} -> rooms
      _ -> %{}
    end
  end

  @doc """
  A patch to a room only a bundle holds (`--from`'s back exit) goes into that bundle at
  `rooms.<room>`; a `rooms/<room>.json` beside it would be a second definition.
  """
  def into_bundles(files, dir) do
    held =
      for bundle <- Path.wildcard(Path.join(dir, "areas/*.json")),
          area = Path.basename(bundle, ".json"),
          {room, _} <- bundled(dir, area),
          Map.has_key?(files, "rooms/#{room}.json"),
          do: {room, "areas/#{area}.json"}

    Enum.reduce(held, files, fn {room, bundle}, files ->
      {patch, files} = Map.pop(files, "rooms/#{room}.json")
      new = %{"rooms" => %{room => patch}}
      Map.update(files, bundle, new, &Loka.Content.Starters.Merge.merge(&1, new))
    end)
  end

  @doc """
  When `own` is `areas/<area>/<rel>`, moves it and every other new definition file of the template
  into `areas/<area>/` (section 7); a file that already exists (at the root or in an area folder)
  stays where it is.
  """
  def moved(files, dir, "areas/" <> _ = own) do
    [_, area | rest] = Path.split(own)
    root_own = Path.join(rest)

    Map.new(files, fn {rel, body} ->
      new? = rel == root_own or !File.exists?(Path.join(dir, home(dir, rel)))
      if new? and rel =~ "/", do: {"areas/#{area}/#{rel}", body}, else: {rel, body}
    end)
  end

  def moved(files, _dir, _root), do: files
end
