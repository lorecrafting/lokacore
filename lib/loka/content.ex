defmodule Loka.Content do
  @moduledoc """
  Cartridge parsing, compiler and definition registry. Compile-time definitions, not runtime authority.

  Dependency rules: spec document 02 §1.

  R4 minimal source layout (PM decision, 14 §R4): a cartridge source is a directory holding
  `cartridge.json` (the CartridgeManifest object form), `facts.json` (`{"facts": {name:
  FactSpec without key}}`, a dotted name mapping to its snake_case key) and one file per
  definition, `actions/<key>.json`, the frozen shape without `key`.
  R5 adds `rooms/<key>.json` (RoomDefinition without `key`), `text.json` (the TextCatalog)
  and an optional `entry` room in `cartridge.json`; a source with any of them compiles to
  loka-cartridge-v2. R5 S4 adds `items/<key>.json` and `npcs/<key>.json` (ItemDefinition and
  NpcDefinition without `key`); R5 S5 `actions/<key>.json` without `command` (ScriptedAction without `key`); R5
  S6b `resources.json` (`Loka.Content.Resources`: overrides of the default pools every v2
  cartridge gets, and further resources). A reference is a full DefinitionRef object naming
  this cartridge, or short: the key alone, of the kind its field takes (owner decision
  2026-09-25, `Loka.Content.Resolve.expand/2`). A definition may `extends` another of its kind,
  flattened before any stage reads it, and an area bundle `areas/<name>.json` may hold
  definitions of several kinds, and a text field may hold `{"prose": "<words>"}`, lowered to
  a generated text key (docs/system/cartridge.md, Source shortcuts). Other files are ignored, except that a `.json`
  file anywhere else is UNKNOWN_FIELD.
  """
  use Boundary, deps: [Loka.Core], exports: []

  alias Loka.Content.{Compiler, Source}
  alias Loka.Core.{Canonical, Contracts}

  @registry_path Path.expand("../../protocol/capability_registry.json", __DIR__)
  @external_resource @registry_path
  @registry @registry_path |> File.read!() |> JSON.decode!()

  @doc "Compile diagnostics as plain lines, located in the source at `dir`."
  @spec explained([map()], Path.t()) :: [String.t()]
  defdelegate explained(diags, dir), to: Loka.Content.Explain, as: :lines

  @doc "Compile diagnostics split as `explained/2` places them, for `mix loka.compile --json`."
  @spec explained_entries([map()], Path.t()) :: [map()]
  defdelegate explained_entries(diags, dir), to: Loka.Content.Explain, as: :entries

  @doc """
  Compiles the source directory into CartridgeArtifact bytes (one canonical JSON document)
  and its warnings (severity warning), or returns its diagnostics, each list in the order
  Diagnostic defines. Options: `:max_bytes`
  (default ArtifactSize's maximum) and `:registry`, the decoded capability registry the
  cartridge is checked against (default protocol/capability_registry.json).
  """
  @spec compile(Path.t(), keyword()) :: {:ok, binary(), [map()]} | {:error, [map()]}
  def compile(dir, opts \\ []) do
    max_bytes = Keyword.get(opts, :max_bytes, Contracts.defs()["ArtifactSize"]["maximum"])
    {files, diags} = Source.load(dir)

    with {:ok, cartridge, warnings} <-
           compiled(files, diags, Keyword.get(opts, :registry, @registry)) do
      artifact = artifact(cartridge)

      if byte_size(artifact) <= max_bytes,
        do: {:ok, artifact, sorted(warnings ++ stray_tildes(artifact, dir))},
        else: too_large(byte_size(artifact), max_bytes)
    end
  end

  @doc """
  The release check (docs/system/cartridge.md, Still to write): one `placeholder_text` per text
  key of artifact `bytes` with a line that trims to `~`, at the path of the source under `dir`
  that wrote it (an inline word's file, else `text.json`), for `explained/2`. A person's or
  thing's own line in a room is no such key while it is all blank: the room only says it is here.
  """
  @spec placeholders(binary(), Path.t()) :: [map()]
  def placeholders(bytes, dir) do
    free = blank_lines(JSON.decode!(bytes)["cartridge"])
    for {key, d} <- held(bytes, dir), key not in free, do: d
  end

  # The all-blank room lines; not one whose key a name or a description shares.
  defp blank_lines(cartridge) do
    {lines, others} =
      cartridge |> Map.delete("text") |> leaves([]) |> Enum.split_with(&room_line?(elem(&1, 1)))

    for key <- MapSet.difference(keys(lines), keys(others)),
        String.trim(cartridge["text"][key] || "") == "~",
        into: MapSet.new(),
        do: key
  end

  defp keys(leaves), do: MapSet.new(leaves, &elem(&1, 0))

  defp room_line?(steps) do
    List.last(steps) == "room_line" or
      match?(["description", _, "room_line_variants" | _], Enum.reverse(steps))
  end

  @doc """
  Each `placeholders/2` key => the `file:line` that wrote it, for the author preview's in-Book
  editor: two `~` lines hold the same words, so only the compile knows which key is whose.
  """
  @spec placeholder_lines(binary(), Path.t()) :: %{String.t() => String.t()}
  def placeholder_lines(bytes, dir) do
    held = held(bytes, dir)
    # no `~`, no source index: it is most of a resident preview compile's time
    index = if held == [], do: %{}, else: Loka.Content.SourceLines.index(dir)

    # an inline `{"prose": "~"}` over lines: its words' own line, not its field's
    prose =
      &if(Map.has_key?(index, &1["path"] <> ".prose"),
        do: "#{&1["path"]}.prose",
        else: &1["path"]
      )

    for {key, d} <- held,
        %{"rel" => rel, "line" => line} when is_binary(rel) <- [
          Loka.Content.Explain.Place.of(%{d | "path" => prose.(d)}, index)
        ],
        into: %{},
        do: {key, "#{rel}:#{line}"}
  end

  @doc """
  A tilde a writer left at the head of a written line (`~See the quarry`), as `[map()]`
  warnings for `explained/2`. Only a line that trims to `~` alone is a placeholder, so these
  words ship; naming them is a warning, never a refusal (docs/system/cartridge.md, Still to write).
  """
  @spec stray_tildes(binary(), Path.t()) :: [map()]
  def stray_tildes(bytes, dir) do
    keys =
      for {key, text} <- Map.get(JSON.decode!(bytes)["cartridge"], "text", %{}),
          text |> String.split("\n") |> Enum.any?(&head?/1),
          do: key

    # no stray tilde, no source index: it is most of a resident preview compile's time
    index = if keys == [], do: %{}, else: Loka.Content.SourceLines.index(dir)

    for key <- keys,
        do:
          Source.diag("PLACEHOLDER_TILDE", path(key, index), %{})
          |> Map.put("severity", "warning")
  end

  # `~` and more on the line (`~See the quarry`, `~ See`): a bare `~` alone is the placeholder.
  defp head?(line) do
    t = String.trim(line)
    String.starts_with?(t, "~") and String.trim(String.replace_prefix(t, "~", "")) != ""
  end

  # An inline word's key sits at its own `.prose` line; a text.json key at its own entry.
  defp path(key, index) do
    if Map.has_key?(index, key <> ".prose"),
      do: key <> ".prose",
      else: Source.at("text.json", [key])
  end

  defp held(bytes, dir) do
    keys =
      for {key, text} <- Map.get(JSON.decode!(bytes)["cartridge"], "text", %{}),
          text |> String.split("\n") |> Enum.any?(&(String.trim(&1) == "~")),
          into: MapSet.new(),
          do: key

    written = written(keys, dir)

    for key <- Enum.sort(keys),
        do:
          {key,
           %{
             "severity" => "error",
             "code" => "placeholder_text",
             "path" => Map.get(written, key, Source.at("text.json", [key])),
             "data" => %{}
           }}
  end

  # Each inline word's generated key, at the source path that wrote it (text.json keys stay out).
  defp written(keys, dir) do
    inline = MapSet.difference(keys, catalog(dir))
    # Lowering left each inline word's generated key where the word was written.
    {files, _} = if inline == MapSet.new(), do: {[], []}, else: Source.load(dir)

    for {rel, kind, value} <- Enum.reverse(files),
        {key, steps} <- leaves(value, []),
        key in inline,
        into: %{},
        do: {key, Source.at(rel, inside(kind) ++ steps)}
  end

  defp catalog(dir) do
    case File.read(Path.join(dir, "text.json")) do
      {:ok, text} -> text |> JSON.decode!() |> Map.keys() |> MapSet.new()
      _ -> MapSet.new()
    end
  end

  defp leaves(v, at) when is_binary(v), do: [{v, at}]
  defp leaves(v, at) when is_map(v), do: Enum.flat_map(v, fn {k, x} -> leaves(x, at ++ [k]) end)

  defp leaves(v, at) when is_list(v),
    do: v |> Enum.with_index() |> Enum.flat_map(fn {x, i} -> leaves(x, at ++ [i]) end)

  defp leaves(_, _), do: []

  # A bundled definition sits at its steps inside the bundle file.
  defp inside({_, _, steps}) when is_list(steps), do: steps
  defp inside(_), do: []

  @doc "The author-time lint findings for a story cartridge source (Loka.Content.Lint)."
  @spec lint(Path.t()) :: [String.t()]
  defdelegate lint(dir), to: Loka.Content.Lint, as: :run

  @doc "`lint/1` without what Build leaves out (Loka.Content.Lint)."
  @spec lint_faults(Path.t()) :: [String.t()]
  defdelegate lint_faults(dir), to: Loka.Content.Lint, as: :faults

  @doc "Writes a compiling starter of one source kind into a cartridge (Loka.Content.Starters)."
  @spec new(Path.t(), String.t(), String.t(), {String.t(), String.t()} | String.t() | nil) ::
          {:ok, [Path.t()]} | {:error, String.t()}
  def new(dir, kind, name, from), do: new(dir, kind, name, from, fn _, _ -> :ok end)

  @doc """
  `new/4` calling `before_write.(path, old bytes or nil)` before each file it writes, its own
  file in `areas/<area>/` when `place` is `{area, _}` and a child of the abstract `extends` when it
  is `{_, extends}`;
  `scene`'s `from` is its NPC (Loka.Content.Starters.Scene).
  """
  def new(dir, kind, name, from, before_write, place \\ {nil, nil})

  def new(dir, "scene", key, npc, before_write, {nil, nil}) when is_binary(npc),
    do: Loka.Content.Starters.Scene.write(dir, key, npc, before_write)

  def new(dir, kind, name, from, before_write, place),
    do: Loka.Content.Starters.write(dir, kind, name, from, before_write, place)

  @doc "The kinds `new/4` knows."
  defdelegate kinds(), to: Loka.Content.Starters

  @doc "The source JSON Schema files, name => text (Loka.Content.SourceSchema)."
  @spec source_schema() :: %{String.t() => binary()}
  defdelegate source_schema(), to: Loka.Content.SourceSchema, as: :files

  # Checked values encode: NESTING_TOO_DEEP guards the only limit they can reach.
  defp artifact(cartridge) do
    {:ok, bytes} = Canonical.encode(cartridge)
    hash = :crypto.hash(:sha256, bytes) |> Base.encode16(case: :lower)
    {:ok, artifact} = Canonical.encode(%{"content_hash" => hash, "cartridge" => cartridge})
    artifact
  end

  # An undecodable file's definitions are missing, so every other fault would follow from it.
  defp compiled(files, diags, registry) do
    case Enum.filter(diags, &(&1["code"] == "INVALID_JSON")) do
      [] ->
        case Compiler.compile(files, diags, registry) do
          {:ok, cartridge, warnings} -> {:ok, cartridge, sorted(warnings)}
          {:error, ds} -> {:error, sorted(ds)}
        end

      undecodable ->
        {:error, sorted(undecodable)}
    end
  end

  defp too_large(bytes, max) do
    data = %{"bytes" => bytes, "maximum" => max}
    {:error, [Source.diag("ARTIFACT_TOO_LARGE", "", data)]}
  end

  # Diagnostic: by path, then code (UTF-8 bytes), then canonical encoding; no repeats.
  defp sorted(diags) do
    diags
    |> Enum.uniq()
    |> Enum.sort_by(fn d -> {d["path"], d["code"], elem(Canonical.encode(d), 1)} end)
  end
end
