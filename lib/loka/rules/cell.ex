defmodule Loka.Rules.Cell do
  @moduledoc """
  The places a rule changes in place while it runs: a variable assigned again, an array pushed to.
  A cell lives in the calling process until `clear/0`, which `Loka.Rules.run/2` calls after each
  rule, so no change outlives a rule or is seen by another process.
  """

  @typedoc "A reference to a changeable value."
  @opaque t :: {:cell, pos_integer()}

  @doc "A new cell holding `value`."
  @spec new(term()) :: t()
  def new(value) do
    id = Process.get(:loka_cells, 0) + 1
    Process.put(:loka_cells, id)
    cell = {:cell, id}
    Process.put(cell, value)
    cell
  end

  @doc "`value` where it can be changed: an array or object just made gets a cell."
  @spec own(term()) :: term()
  def own(value) when is_list(value) or is_map(value), do: new(value)
  def own(value), do: value

  # Process.get/1 would read a stored nil and a missing cell alike; :erlang.get/1 tells them apart.
  @doc "What a cell holds."
  @spec read(t()) :: term()
  def read({:cell, _} = cell) do
    with {:kept, _} <- :erlang.get(cell), do: kept()
  end

  @doc "Changes what a cell holds and returns the new value."
  @spec write(t(), value) :: value when value: term()
  def write({:cell, _} = cell, value) do
    with {:kept, _} <- Process.put(cell, value), do: kept()
    value
  end

  defp kept, do: raise("a change to what a WeakMap keeps")

  @doc "`value` as a WeakMap keeps it, past this rule: its cells can be read and no longer written to."
  @spec keep(term()) :: term()
  def keep(value) do
    kept = settle(value, nil)
    for cell <- inside(value), do: Process.put(cell, {:kept, settle(cell, nil)})
    kept
  end

  defp inside({:cell, _} = cell), do: [cell | cell |> open() |> inside()]
  defp inside(value) when is_map(value), do: value |> Map.values() |> inside()
  defp inside(value) when is_list(value), do: Enum.flat_map(value, &inside/1)
  defp inside(value) when is_tuple(value), do: value |> Tuple.to_list() |> inside()
  defp inside(_), do: []

  @doc "The value itself: what a cell holds, or `value` when it is none."
  @spec open(term()) :: term()
  def open({:cell, _} = cell) do
    with {:kept, value} <- :erlang.get(cell), do: value
  end

  def open(value), do: value

  @doc "Forgets every cell this process made."
  @spec clear() :: :ok
  def clear do
    for id <- 1..Process.get(:loka_cells, 0)//1, do: Process.delete({:cell, id})
    Process.delete(:loka_cells)
    :ok
  end

  @doc "A module's constant, computed once for the whole node."
  @spec constant(term(), (-> term())) :: term()
  def constant(name, make) do
    key = {__MODULE__, name}

    case :persistent_term.get(key, key) do
      ^key ->
        value = settle(make.(), nil)
        :persistent_term.put(key, value)
        value

      value ->
        value
    end
  end

  @doc """
  `value` with every cell replaced by what it holds. A part that `base` holds in the same place is
  returned as it is, unread, so the cost follows what changed. A function has no plain form: only
  a constant may hold one, and it must not have closed over a cell.
  """
  @spec settle(term(), term()) :: term()
  def settle(value, base) do
    if :erts_debug.same(value, base), do: value, else: plain(value, base)
  end

  defp plain({:cell, _} = cell, base), do: settle(open(cell), base)

  defp plain(value, _) when is_struct(value, Regex), do: value

  defp plain(value, base) when is_map(value) do
    base = if is_map(base), do: base, else: %{}

    Enum.reduce(value, value, fn
      {:order, _}, acc ->
        acc

      {k, v}, acc ->
        new = settle(v, Map.get(base, k))
        if :erts_debug.same(new, v), do: acc, else: %{acc | k => new}
    end)
  end

  defp plain([_ | _] = value, base), do: items(value, if(is_list(base), do: base, else: []))

  defp plain({kind, entries, next}, _) when kind in [:map, :set],
    do: {kind, plain(entries, nil), next}

  defp plain({turn, k, v}, _) when is_integer(turn), do: {turn, settle(k, nil), settle(v, nil)}

  defp plain(value, _) when is_function(value) do
    {:env, env} = :erlang.fun_info(value, :env)
    if Enum.any?(env, &match?({:cell, _}, &1)), do: raise("a function kept a cell")
    value
  end

  defp plain(value, _), do: value

  defp items([], _), do: []
  defp items([h | t], [b | base]), do: [settle(h, b) | items(t, base)]
  defp items([h | t], []), do: [settle(h, nil) | items(t, [])]
end
