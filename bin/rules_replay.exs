# Asks the Elixir rules everything the TypeScript kernel was asked (kernel/ts/elixir/record.ts) and
# fails on the first difference in each recording. Run by bin/rules_elixir.sh.
#   mix run --no-start bin/rules_replay.exs GENERATED_DIR RECORD_DIR
defmodule Replay do
  alias Loka.Rules
  alias Loka.Rules.{Native, Obj}

  @doc "Compiles the generated modules; a call to a function that is not there is an error."
  def compile(dir) do
    Code.put_compiler_option(:infer_signatures, false)

    modules =
      Path.wildcard(Path.join(dir, "*.ex"))
      |> Task.async_stream(&compile_file/1, timeout: 60_000)
      |> Enum.flat_map(fn {:ok, compiled} -> compiled end)

    calls = for {_, beam} <- modules, call <- imports(beam), uniq: true, do: call
    missing = for {m, f, a} <- calls, not exported?(m, f, a), do: "#{inspect(m)}.#{f}/#{a}"
    if missing != [], do: raise("no such function: " <> Enum.join(missing, ", "))
    length(modules)
  end

  # Its warnings are dropped: they are names the translator binds and the rule does not read.
  defp compile_file(path) do
    {result, found} =
      Code.with_diagnostics(fn ->
        try do
          {:ok, Code.compile_file(path)}
        rescue
          e -> {:error, Exception.message(e)}
        end
      end)

    with {:error, message} <- result do
      errors =
        for %{severity: :error, message: m, position: at} <- found, do: "#{inspect(at)} #{m}"

      raise(Enum.join([message | errors], "\n"))
    end
    |> elem(1)
  end

  defp imports(beam) do
    {:ok, {_, [imports: calls]}} = :beam_lib.chunks(beam, [:imports])
    calls
  end

  defp exported?(m, f, a), do: Code.ensure_loaded?(m) and function_exported?(m, f, a)

  @doc "Replays one recording: the calls answered the same, their microseconds, and any difference."
  def file(path) do
    # A process that was stopped while it wrote leaves half a line.
    path
    |> File.stream!()
    |> Stream.filter(&String.ends_with?(&1, "\n"))
    |> Enum.reduce_while({%{}, []}, &line/2)
    |> elem(1)
  end

  defp line(text, {parts, done}) do
    case Native.parse(text) do
      ["value", id, value] ->
        {:cont, {Map.put(parts, id, value), done}}

      ["object", id, keys] ->
        object = Map.new(keys, fn {k, v} -> {k, if(k == :order, do: v, else: parts[v])} end)
        {:cont, {Map.put(parts, id, object), done}}

      ["call", door, args, answer, ms] ->
        {result, parts} = call(door, args, answer, parts)
        result = with {:same, door, time} <- result, do: {:same, door, time / 1000, ms}
        {if(match?({:same, _, _, _}, result), do: :cont, else: :halt), {parts, [result | done]}}
    end
  end

  defp call(door, ids, answer, parts) do
    {module, name} = door(door)
    arity = for({^name, n} <- module.__info__(:functions), do: n) |> hd()
    args = Enum.map(ids, &(parts[&1] || :undefined))
    # As in JavaScript, an argument not given is undefined and one too many is dropped.
    args = Enum.take(args ++ List.duplicate(:undefined, arity), arity)
    {time, got} = :timer.tc(fn -> Rules.run(fn -> apply(module, name, args) end, base(args)) end)
    want = with %{"ok" => id} <- answer, do: {:ok, parts[id]}

    case difference(got, want) do
      nil -> {{:same, door, time}, share(parts, answer, got)}
      at -> {{:differs, door, at}, parts}
    end
  rescue
    e -> {{:raised, door, Exception.format(:error, e, __STACKTRACE__)}, parts}
  end

  # `runtime/world step`, as program.ts names it.
  defp door(door) do
    [path, name] = String.split(door, " ")

    words =
      for <<c, rest::binary>> <- String.split(path, ~r{[/._-]}), do: String.upcase(<<c>>) <> rest

    {Module.concat([Loka.Rules.Gen, Enum.join(words)]), String.to_atom("f_" <> name)}
  end

  # The new world shares what the move left alone with the one it was asked about.
  defp base([world | _]), do: %{"world" => world}
  defp base([]), do: nil

  # The next call is asked about the Elixir rules' own world, so a whole run is theirs.
  defp share(parts, %{"ok" => id}, {:ok, got}) when is_map(got), do: %{parts | id => got}
  defp share(parts, _, _), do: parts

  defp difference({:error, code}, %{"error" => code}), do: nil
  defp difference({:ok, got}, {:ok, want}), do: diff(got, want, "")
  defp difference(got, want), do: "answered #{short(got)}, not #{short(want)}"

  defp diff(same, same, _), do: nil

  defp diff(got, want, at) when is_map(got) and is_map(want) do
    keys = Enum.uniq(Map.keys(got) ++ Map.keys(want)) -- [:order]

    Enum.find_value(keys, &diff(field(got, &1), field(want, &1), "#{at}.#{&1}")) ||
      diff(listed(got), listed(want), at <> " keys")
  end

  defp diff([g | got], [w | want], at), do: diff(g, w, at <> "[]") || diff(got, want, at)
  defp diff(got, want, _) when got == want, do: nil
  defp diff(got, want, at), do: "#{at} is #{short(got)}, not #{short(want)}"

  # A later rule may walk the keys, so their order counts too.
  defp listed(map), do: for([k, v] <- Obj.entries(map), v != :undefined, do: k)
  defp field(map, key), do: Map.get(map, key, :undefined)
  defp short(v), do: v |> inspect(limit: 12) |> String.slice(0, 300)
end

[generated, recorded] = System.argv()
modules = Replay.compile(generated)

results =
  Path.wildcard(Path.join(recorded, "*.ndjson"))
  |> Task.async_stream(&{&1, Replay.file(&1)}, timeout: 600_000, ordered: false)
  |> Enum.map(fn {:ok, result} -> result end)

for {path, [{how, door, what} | _]} <- results, how != :same do
  IO.puts(:stderr, "#{Path.basename(path)}: #{door} #{how}: #{what}")
end

calls = for {_, done} <- results, {:same, door, ex, ts} <- done, do: {door, {ex, ts}}

for {door, times} <- Enum.group_by(calls, &elem(&1, 0), &elem(&1, 1)) |> Enum.sort() do
  [ex, ts] =
    for side <- [0, 1] do
      sorted = times |> Enum.map(&elem(&1, side)) |> Enum.sort()

      at = fn part ->
        Float.round(Enum.at(sorted, trunc((length(sorted) - 1) * part)) * 1.0, 1)
      end

      "#{at.(0.5)} / #{at.(0.95)} / #{at.(1.0)} ms"
    end

  IO.puts("#{door}: #{length(times)} the same; median, 95th and slowest #{ex} (TypeScript #{ts})")
end

failed = Enum.count(results, fn {_, done} -> not match?([{:same, _, _, _} | _], done) end)
IO.puts("#{modules} modules, #{length(results)} recordings, #{failed} with a difference")
if calls == [], do: IO.puts(:stderr, "no recorded call was answered the same")
if failed > 0 or calls == [], do: System.halt(1)
