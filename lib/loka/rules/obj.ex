defmodule Loka.Rules.Obj do
  @moduledoc """
  JavaScript objects as maps with string keys.

  JavaScript lists an object's keys as whole numbers ascending, then the others as they were added.
  A map without `:order` was added to in sorted order. Otherwise `:order` holds every key that is
  not a whole number, newest first.
  """
  alias Loka.Rules.{Arr, Cell}

  @typedoc "An object, or a cell that holds one."
  @type t :: map() | Cell.t()

  @doc "`o.key`; reading null or undefined is a mistake in the rules, as in JavaScript."
  @spec get(term(), String.t()) :: term()
  def get(o, key) when is_map(o) do
    case o do
      %{^key => v} -> v
      _ -> :undefined
    end
  end

  def get({:cell, _} = o, key), do: o |> Cell.open() |> get(key)
  def get(o, "length") when is_list(o), do: length(o)

  def get(o, key) when is_list(o) do
    case Integer.parse(key) do
      {n, ""} -> Arr.at(o, n)
      _ -> :undefined
    end
  end

  def get(o, key) when o in [nil, :undefined], do: raise("#{key} read of #{inspect(o)}")
  def get(o, _) when is_binary(o) or is_number(o) or is_boolean(o), do: :undefined

  @doc "`o.key = value` on a cell; a value no cell holds may be shared, so writing to it raises."
  @spec put(Cell.t(), term(), value) :: value when value: term()
  def put({:cell, _} = o, key, value) do
    case Cell.open(o) do
      map when is_map(map) -> Cell.write(o, set(map, key, value))
      list when is_list(list) -> Cell.write(o, Arr.replace(list, key, value))
    end

    value
  end

  @doc "`o.key = change(o.key)`."
  @spec update(Cell.t(), term(), (term() -> value)) :: value when value: term()
  def update(o, key, change) when is_binary(key), do: put(o, key, change.(get(o, key)))
  def update(o, key, change), do: put(o, key, change.(Arr.at(o, key)))

  @doc "`delete o.key`."
  @spec delete(Cell.t(), String.t()) :: true
  def delete({:cell, _} = o, key) do
    Cell.write(o, drop(Cell.open(o), key))
    true
  end

  @doc "`{...o}`."
  @spec copy(term()) :: map()
  def copy(o), do: merge(%{}, o)

  @doc "`{...a, ...b}`."
  @spec merge(term(), term()) :: map()
  def merge(a, b) do
    a = fields(a)
    b = fields(b)
    if a == %{}, do: b, else: join(a, b)
  end

  # Only a key `a` does not have changes the order.
  defp join(a, b) do
    joined = Map.merge(a, b)

    case for k <- Enum.reverse(newest(b)), not is_map_key(a, k), do: k do
      [] when is_map_key(a, :order) -> %{joined | order: a.order}
      [] -> Map.delete(joined, :order)
      added -> Map.put(joined, :order, Enum.reverse(added, newest(a)))
    end
  end

  @doc "`Object.assign(o, a, b)`, into the cell `o`."
  @spec assign(Cell.t(), [term()]) :: Cell.t()
  def assign({:cell, _} = o, sources) do
    Cell.write(o, Enum.reduce(sources, Cell.open(o), &merge(&2, &1)))
    o
  end

  def assign(o, sources) when is_map(o), do: Enum.reduce(sources, o, &merge(&2, &1))

  @doc "The rest of `const {a, ...rest} = o`."
  @spec without(term(), [String.t()]) :: map()
  def without(o, keys), do: Enum.reduce(keys, fields(o), &drop(&2, &1))

  @doc "`Object.hasOwn(o, key)`."
  @spec has?(term(), term()) :: boolean()
  def has?(o, key) do
    case Cell.open(o) do
      map when is_map(map) -> is_map_key(map, key)
      list when is_list(list) -> Arr.at(list, String.to_integer(key)) != :undefined
    end
  end

  @doc "`key in o`."
  @spec key_in?(term(), term()) :: boolean()
  def key_in?(key, o), do: has?(o, key)

  @doc "`Object.keys(o)`."
  @spec keys(term()) :: [String.t()]
  def keys(o) do
    case Cell.open(o) do
      map when is_map(map) -> indexes(map) ++ Enum.reverse(newest(map))
      list when is_list(list) -> Enum.map(0..(length(list) - 1)//1, &Integer.to_string/1)
    end
  end

  @spec values(term()) :: [term()]
  def values(o) do
    case Cell.open(o) do
      map when is_map(map) -> Enum.map(keys(map), &Map.fetch!(map, &1))
      list when is_list(list) -> list
    end
  end

  @spec entries(term()) :: [[term()]]
  def entries(o), do: Enum.zip_with(keys(o), values(o), &[&1, &2])

  @doc "`Object.fromEntries(pairs)`."
  @spec from_entries(term()) :: map()
  def from_entries(pairs) do
    pairs = Enum.map(Arr.items(pairs), &Arr.items/1)
    map = Map.new(pairs, fn [k, v] -> {k, v} end)
    put_order(map, for([k, _] <- pairs, do: k))
  end

  @doc "`map` with its keys in the order of `keys`, oldest first; a repeated key keeps its first place."
  @spec put_order(map(), [String.t()]) :: map()
  def put_order(map, keys) do
    keys = Enum.reject(keys, &index?/1)

    if ascending?(keys),
      do: map,
      else: Map.put(map, :order, keys |> Enum.uniq() |> Enum.reverse())
  end

  defp ascending?([a | [b | _] = rest]), do: a < b and ascending?(rest)
  defp ascending?(_), do: true

  # What a spread takes from any value: `...(n && {a: 1})` spreads null, false or 0, which have nothing.
  defp fields(o) do
    case Cell.open(o) do
      map when is_map(map) -> map
      none when none in [nil, :undefined] or is_boolean(none) or is_number(none) -> %{}
    end
  end

  defp set(map, key, value) when is_map_key(map, key), do: %{map | key => value}

  defp set(map, key, value) when is_binary(key) do
    if index?(key),
      do: Map.put(map, key, value),
      else: map |> Map.put(key, value) |> Map.put(:order, [key | newest(map)])
  end

  defp drop(%{order: order} = map, key),
    do: map |> Map.delete(key) |> Map.put(:order, List.delete(order, key))

  defp drop(map, key), do: Map.delete(map, key)

  # The keys that are not whole numbers, newest first.
  defp newest(%{order: order}), do: order
  defp newest(map), do: map |> Map.keys() |> Enum.reject(&index?/1) |> Enum.sort(:desc)

  defp indexes(map) do
    for(k <- Map.keys(map), index?(k), do: k) |> Enum.sort_by(&String.to_integer/1)
  end

  # A canonical whole number below 2^32 - 1 is an index (ECMA-262, integer index).
  defp index?(:order), do: false
  defp index?("0"), do: true

  defp index?(<<c, rest::binary>>) when c in ?1..?9 and byte_size(rest) < 10,
    do: digits?(rest) and String.to_integer(<<c, rest::binary>>) < 4_294_967_295

  defp index?(_), do: false

  defp digits?(<<c, rest::binary>>) when c in ?0..?9, do: digits?(rest)
  defp digits?(rest), do: rest == ""
end
