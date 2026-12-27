# Asks the Elixir rules everything the TypeScript kernel was asked (kernel/ts/elixir/record.ts) and
# fails on the first difference in each recording. Run by bin/rules_elixir.sh.
#   mix run --no-start bin/rules_replay.exs GENERATED_DIR RECORD_DIR
defmodule Generated do
  @doc "Compiles the generated modules; a call to a function that is not there is an error."
  def compile(dir) do
    Code.put_compiler_option(:infer_signatures, false)

    modules =
      Path.wildcard(Path.join(dir, "*.ex"))
      |> Task.async_stream(&file/1, timeout: 60_000)
      |> Enum.flat_map(fn {:ok, compiled} -> compiled end)

    missing = modules |> Enum.flat_map(&missing/1) |> Enum.uniq()
    if missing != [], do: raise("no such function: " <> Enum.join(missing, ", "))
    length(modules)
  end

  # Its warnings are dropped: they are names the translator binds and the rule does not read.
  defp file(path) do
    case Code.with_diagnostics(fn -> compiled(path) end) do
      {{:ok, modules}, _} -> modules
      {{:error, message}, found} -> raise(Enum.join([message | errors(found)], "\n"))
    end
  end

  defp compiled(path) do
    {:ok, Code.compile_file(path)}
  rescue
    e -> {:error, Exception.message(e)}
  end

  defp errors(found),
    do: for(%{severity: :error, message: m, position: at} <- found, do: "#{inspect(at)} #{m}")

  defp missing({_, beam}) do
    {:ok, {_, [imports: calls]}} = :beam_lib.chunks(beam, [:imports])
    for {m, f, a} <- calls, not exported?(m, f, a), do: "#{inspect(m)}.#{f}/#{a}"
  end

  defp exported?(m, f, a), do: Code.ensure_loaded?(m) and function_exported?(m, f, a)
end

defmodule Replay do
  alias Loka.Rules
  alias Loka.Rules.{Native, Obj}

  @doc "Replays one recording: the calls answered the same, both times in ms, and any difference."
  def file(path) do
    # A process that was stopped while it wrote leaves half a line.
    path
    |> File.stream!()
    |> Stream.filter(&String.ends_with?(&1, "\n"))
    |> Enum.reduce_while({%{}, []}, fn text, {parts, done} ->
      line(Native.parse(text), parts, done)
    end)
    |> elem(1)
  end

  defp line(["value", id, value], parts, done), do: {:cont, {Map.put(parts, id, value), done}}

  defp line(["bytes", id, base64], parts, done),
    do: {:cont, {Map.put(parts, id, Base.decode64!(base64)), done}}

  defp line(["object", id, keys], parts, done) do
    object = Map.new(keys, fn {k, v} -> {k, if(k == :order, do: v, else: parts[v])} end)
    {:cont, {Map.put(parts, id, object), done}}
  end

  defp line(["call", door, ids, answer, ms], parts, done) do
    args = Enum.map(ids, &argument(parts[&1]))
    {time, got} = :timer.tc(fn -> ask(door, args) end)

    case difference(got, wanted(answer, parts)) do
      nil -> {:cont, {parts, [{:same, door, time / 1000, ms} | done]}}
      at -> {:halt, {parts, [{:differs, door, at} | done]}}
    end
  end

  # The recorder has no undefined, and no door is given null.
  defp argument(nil), do: :undefined
  defp argument(v), do: v

  defp ask(door, args) do
    {module, name} = door(door)
    arity = for({^name, n} <- module.__info__(:functions), do: n) |> hd()
    # As in JavaScript, an argument not given is undefined and one too many is dropped.
    args = Enum.take(args ++ List.duplicate(:undefined, arity), arity)
    Rules.run(fn -> apply(module, name, args) end, base(args))
  rescue
    e -> {:raised, Exception.format(:error, e, __STACKTRACE__)}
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

  defp wanted(%{"ok" => id}, parts), do: {:ok, parts[id]}
  defp wanted(%{"error" => code}, _), do: {:error, code}

  defp difference({:raised, text}, _), do: "raised " <> text
  defp difference({:error, code}, {:error, code}), do: nil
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
modules = Generated.compile(generated)

results =
  Path.wildcard(Path.join(recorded, "*.ndjson"))
  |> Task.async_stream(&{&1, Replay.file(&1)}, timeout: 600_000, ordered: false)
  |> Enum.map(fn {:ok, result} -> result end)

for {path, [{:differs, door, what} | _]} <- results do
  IO.puts(:stderr, "#{Path.basename(path)}: #{door} differs: #{what}")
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

failed = Enum.count(results, &match?({_, [{:differs, _, _} | _]}, &1))
IO.puts("#{modules} modules, #{length(results)} recordings, #{failed} with a difference")
if calls == [], do: IO.puts(:stderr, "no recorded call was answered the same")
if failed > 0 or calls == [], do: System.halt(1)
