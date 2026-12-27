defmodule Loka.Rules.Coll do
  @moduledoc """
  JavaScript's Map, Set and WeakMap. A Map or Set is `{:map | :set, entries, next}` in a cell; each
  entry carries the turn it was added, because both list what they hold in that order.
  """
  alias Loka.Rules.{Cell, Value}

  # What a WeakMap keeps: the kernel only uses one to remember an answer it can work out again.
  @remembered 32

  @typedoc "A Map or a Set, or the cell that holds it."
  @type t :: {:map | :set, map(), non_neg_integer()} | Cell.t()

  @doc "`new Map(pairs)`."
  @spec map(term()) :: Cell.t()
  def map(pairs) do
    for pair <- items(pairs), reduce: Cell.new({:map, %{}, 0}) do
      cell ->
        [k, v | _] = items(pair)
        set(cell, k, v)
    end
  end

  @doc "`new Set(items)`."
  @spec set(term()) :: Cell.t()
  def set(items) do
    for item <- items(items), reduce: Cell.new({:set, %{}, 0}), do: (cell -> add(cell, item))
  end

  @doc """
  `new WeakMap()`, named by its place in the code. It is kept by the process, not by a cell, so it
  answers from one rule to the next. A key is found by identity, so a miss is always possible.
  """
  @spec weak(term()) :: {:weak, term()}
  def weak(name), do: {:weak, name}

  defp recall([{k, v} | rest], key),
    do: if(:erts_debug.same(k, key), do: v, else: recall(rest, key))

  defp recall([], _), do: :undefined

  @doc """
  What a loop or a spread reads, in order: a Set's elements, a Map's `[key, value]` pairs, an
  array's elements or a text's characters.
  """
  @spec items(term()) :: [term()]
  def items(list) when is_list(list), do: list
  def items({:cell, _} = cell), do: cell |> Cell.open() |> items()

  def items({kind, _, _} = all) when kind in [:map, :set],
    do: Enum.map(since(all, -1), &elem(&1, 1))

  def items(text) when is_binary(text), do: String.codepoints(text)

  @doc "`items/1` added after turn `at`, each with its turn."
  @spec since(t(), integer()) :: [{non_neg_integer(), term()}]
  def since({:set, entries, _}, at),
    do: Enum.sort(for {item, turn} <- entries, turn > at, do: {turn, item})

  def since({:map, entries, _}, at),
    do: Enum.sort_by(for({k, {v, turn}} <- entries, turn > at, do: {turn, [k, v]}), &elem(&1, 0))

  @spec size(t()) :: non_neg_integer()
  def size(collection), do: collection |> Cell.open() |> elem(1) |> map_size()

  @spec keys(t()) :: [term()]
  def keys(map), do: Enum.map(items(map), &hd/1)

  @spec values(t()) :: [term()]
  def values(collection) do
    case Cell.open(collection) do
      {:set, _, _} = set -> items(set)
      map -> Enum.map(items(map), &List.last/1)
    end
  end

  @spec has?(t() | {:weak, term()}, term()) :: boolean()
  def has?({:weak, _} = weak, key), do: get(weak, key) != :undefined
  def has?(collection, key), do: collection |> Cell.open() |> elem(1) |> is_map_key(key)

  @spec add(Cell.t(), term()) :: Cell.t()
  def add(cell, item) do
    {:set, entries, next} = Cell.read(cell)

    if not is_map_key(entries, item),
      do: Cell.write(cell, {:set, Map.put(entries, item, next), next + 1})

    cell
  end

  @spec get(t() | {:weak, term()}, term()) :: term()
  def get({:weak, _} = weak, key), do: recall(Process.get(weak, []), key)

  def get(map, key) do
    case Cell.open(map) do
      {:map, %{^key => {value, _}}, _} -> value
      {:map, _, _} -> :undefined
    end
  end

  @spec set(Cell.t() | {:weak, term()}, term(), term()) :: term()
  def set({:weak, _} = weak, key, value) do
    # The key is only ever compared, never read, so it may be a cell or hold one.
    entry = {key, Cell.settle(value, nil)}
    Process.put(weak, [entry | Enum.take(Process.get(weak, []), @remembered - 1)])
    weak
  end

  def set(cell, key, value) do
    {:map, entries, next} = Cell.read(cell)

    case entries do
      %{^key => {_, turn}} -> Cell.write(cell, {:map, %{entries | key => {value, turn}}, next})
      _ -> Cell.write(cell, {:map, Map.put(entries, key, {value, next}), next + 1})
    end

    cell
  end

  @spec delete(Cell.t(), term()) :: boolean()
  def delete(cell, key) do
    {kind, entries, next} = Cell.read(cell)
    Cell.write(cell, {kind, Map.delete(entries, key), next})
    is_map_key(entries, key)
  end

  @spec each(t(), function()) :: :undefined
  def each(collection, f) do
    case Cell.open(collection) do
      {:set, _, _} = set -> Enum.each(items(set), &Value.call(f, [&1, &1]))
      map -> Enum.each(items(map), fn [k, v] -> Value.call(f, [v, k]) end)
    end

    :undefined
  end
end
