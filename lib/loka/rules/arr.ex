defmodule Loka.Rules.Arr do
  @moduledoc """
  JavaScript arrays as lists. A method that changes its array takes a cell: a list no cell holds may
  be shared, so changing it raises.
  """
  alias Loka.Rules.{Cell, Coll, Value}

  @typedoc "An array, or a cell that holds one."
  @type t :: [term()] | Cell.t()

  @doc "What `for (const x of v)` and `...v` read, in order."
  @spec items(term()) :: [term()]
  defdelegate items(v), to: Coll

  @doc "`Array.isArray(v)`."
  @spec array?(term()) :: boolean()
  def array?(v), do: is_list(Cell.open(v))

  @doc "`Array.from(v, f)`; `{length: n}` is n times undefined."
  @spec from(term()) :: [term()]
  def from(%{"length" => n}), do: List.duplicate(:undefined, n)
  def from(v), do: items(v)

  @spec from(term(), function()) :: [term()]
  def from(v, f), do: v |> from() |> map(f)

  @doc "`a.length`; the bytes of a text (`Loka.Rules.Native.f_utf8/1`) are its binary."
  @spec size(t() | binary()) :: non_neg_integer()
  def size(bytes) when is_binary(bytes), do: byte_size(bytes)
  def size(a), do: a |> list() |> length()

  @doc "`a[i]`."
  @spec at(term(), term()) :: term()
  def at(a, i) when is_integer(i) and i >= 0, do: a |> list() |> nth(i)
  def at(_, i) when is_integer(i), do: :undefined

  defp nth([h | _], 0), do: h
  defp nth([_ | t], i), do: nth(t, i - 1)
  defp nth([], _), do: :undefined

  @doc "`a.at(i)`, from the end when negative."
  @spec from_end(t(), integer()) :: term()
  def from_end(a, i) when i < 0, do: at(a, size(a) + i)
  def from_end(a, i), do: at(a, i)

  @doc "`list` after `a[i] = value` or `a.length = value`."
  @spec replace([term()], non_neg_integer() | String.t(), term()) :: [term()]
  def replace(list, "length", n), do: Enum.take(list, n)
  def replace(list, i, value) when i < length(list), do: List.replace_at(list, i, value)
  def replace(list, i, value) when i == length(list), do: list ++ [value]

  # ---- methods that change the array ----

  @doc "`a.push(...more)`."
  @spec push(Cell.t(), [term()]) :: non_neg_integer()
  def push({:cell, _} = a, more), do: length(Cell.write(a, Cell.read(a) ++ more))

  @spec unshift(Cell.t(), [term()]) :: non_neg_integer()
  def unshift({:cell, _} = a, more), do: length(Cell.write(a, more ++ Cell.read(a)))

  @spec pop(Cell.t()) :: term()
  def pop({:cell, _} = a) do
    {list, last} = Enum.split(Cell.read(a), -1)
    Cell.write(a, list)
    at(last, 0)
  end

  @spec shift(Cell.t()) :: term()
  def shift({:cell, _} = a) do
    list = Cell.read(a)
    Cell.write(a, Enum.drop(list, 1))
    at(list, 0)
  end

  @doc "`a.splice(start, count, ...more)`: the removed elements."
  @spec splice(Cell.t(), integer(), non_neg_integer() | :undefined, [term()]) :: [term()]
  def splice({:cell, _} = a, start, count, more) do
    list = Cell.read(a)
    {before, rest} = Enum.split(list, bound(start, length(list)))

    {removed, rest} =
      if count == :undefined, do: {rest, []}, else: Enum.split(rest, max(count, 0))

    Cell.write(a, before ++ more ++ rest)
    removed
  end

  @doc "`a.sort(compare)`; without one, by the elements as text."
  @spec sort(Cell.t(), function() | :undefined) :: Cell.t()
  def sort(a, compare \\ :undefined)
  def sort(a, :undefined), do: rewrite(a, &Enum.sort_by(&1, fn x -> Value.str(x) end))
  def sort(a, compare), do: rewrite(a, &Enum.sort(&1, fn x, y -> in_order?(compare.(x, y)) end))

  # NaN counts as equal.
  defp in_order?(n), do: n == :nan or Value.at_most?(n, 0)

  @spec reverse(Cell.t()) :: Cell.t()
  def reverse(a), do: rewrite(a, &Enum.reverse/1)

  defp rewrite({:cell, _} = a, change) do
    Cell.write(a, change.(Cell.read(a)))
    a
  end

  # ---- methods that take a function ----

  @spec map(t(), function()) :: [term()]
  def map(a, f), do: with_function(a, f, &Enum.map/2)

  @spec flat_map(t(), function()) :: [term()]
  def flat_map(a, f), do: a |> map(f) |> flat()

  @spec filter(t(), function()) :: [term()]
  def filter(a, f) when is_function(f, 1), do: Enum.filter(list(a), &Value.truthy(f.(&1)))

  def filter(a, f) do
    kept = map(a, f)
    for {x, keep} <- Enum.zip(list(a), kept), Value.truthy(keep), do: x
  end

  @spec some?(t(), function()) :: boolean()
  def some?(a, f), do: with_function(a, f, fn l, f -> Enum.any?(l, &Value.truthy(f.(&1))) end)

  @spec every?(t(), function()) :: boolean()
  def every?(a, f), do: with_function(a, f, fn l, f -> Enum.all?(l, &Value.truthy(f.(&1))) end)

  @doc "`a[name](f)`, for the two methods the kernel picks by name."
  @spec method(t(), String.t(), function()) :: boolean()
  def method(a, "every", f), do: every?(a, f)
  def method(a, "some", f), do: some?(a, f)

  @spec find(t(), function()) :: term()
  def find(a, f) when is_function(f, 1),
    do: Enum.find(list(a), :undefined, &Value.truthy(f.(&1)))

  def find(a, f), do: at(a, find_index(a, f))

  @spec find_index(t(), function()) :: integer()
  def find_index(a, f) do
    find = fn l, f -> Enum.find_index(l, &Value.truthy(f.(&1))) end
    with_function(a, f, find) || -1
  end

  @spec each(t(), function()) :: :undefined
  def each(a, f) do
    with_function(a, f, &Enum.each/2)
    :undefined
  end

  @spec reduce(t(), function()) :: term()
  def reduce(a, f) do
    [first | rest] = list(a)
    rest |> Enum.with_index(1) |> Enum.reduce(first, &fold(f, &1, &2))
  end

  @spec reduce(t(), function(), term()) :: term()
  def reduce(a, f, first) do
    a |> list() |> Enum.with_index() |> Enum.reduce(first, &fold(f, &1, &2))
  end

  defp fold(f, {x, i}, so_far), do: Value.call(f, [so_far, x, i])

  # JavaScript passes the element, its index and the array; `f` takes as many as it names.
  defp with_function(a, f, go) when is_function(f, 1), do: go.(list(a), f)

  defp with_function(a, f, go) do
    go.(Enum.with_index(list(a)), fn {x, i} -> Value.call(f, [x, i, a]) end)
  end

  # ---- the rest ----

  @doc "`a.includes(x)` of a string, number or boolean."
  @spec member?(t(), term()) :: boolean()
  def member?(a, x), do: x in list(a)

  @spec index_of(t(), term()) :: integer()
  def index_of(_, :nan), do: -1
  def index_of(a, x), do: Enum.find_index(list(a), &(&1 == x)) || -1

  @doc "`a.includes(x)` of an array, object or function."
  @spec holds?(t(), term()) :: boolean()
  def holds?(a, x), do: Enum.any?(list(a), &Value.same?(&1, x))

  @doc "`a.indexOf(x)` of an array, object or function."
  @spec place(t(), term()) :: integer()
  def place(a, x), do: Enum.find_index(list(a), &Value.same?(&1, x)) || -1

  @doc "`[...new Set(a)]` of arrays, objects or functions: each one once."
  @spec distinct(t()) :: [term()]
  def distinct(a) do
    a
    |> items()
    |> Enum.reduce([], &if(holds?(&2, &1), do: &2, else: [&1 | &2]))
    |> Enum.reverse()
  end

  @spec concat(t(), [term()]) :: [term()]
  def concat(a, more), do: list(a) ++ flat(more)

  @doc "`a.flat()`: one level."
  @spec flat(t()) :: [term()]
  def flat(a) do
    Enum.flat_map(list(a), fn x ->
      case Cell.open(x) do
        inner when is_list(inner) -> inner
        _ -> [x]
      end
    end)
  end

  @spec slice(t(), integer(), integer() | :undefined) :: [term()]
  def slice(a, from \\ 0, to \\ :undefined) do
    list = list(a)
    {from, count} = range(from, to, length(list))
    Enum.slice(list, from, count)
  end

  @doc "Where `slice(from, to)` starts in `size` items, and how many it takes."
  @spec range(integer(), integer() | :undefined, non_neg_integer()) ::
          {non_neg_integer(), non_neg_integer()}
  def range(from, to, size) do
    from = bound(from, size)
    to = if to == :undefined, do: size, else: bound(to, size)
    {from, max(to - from, 0)}
  end

  defp bound(i, size) when i < 0, do: max(size + i, 0)
  defp bound(i, size), do: min(i, size)

  @spec entries(t()) :: [[term()]]
  def entries(a), do: a |> list() |> Enum.with_index() |> Enum.map(fn {x, i} -> [i, x] end)

  @spec join(t(), String.t()) :: String.t()
  def join(a, separator), do: Value.join(list(a), separator)

  defp list(a) when is_list(a), do: a
  defp list({:cell, _} = a), do: a |> Cell.open() |> list()
end
