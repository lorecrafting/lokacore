defmodule Loka.Rules.Loop do
  @moduledoc """
  Loops. A body answers `:next` to go on, `:break`, or `{:return, value}` for a `return` out of the
  function around the loop; the loop answers what its last body did.
  """
  alias Loka.Rules.{Arr, Cell, Coll}

  @type step :: :next | :break | {:return, term()}

  @doc """
  `for (const x of over)`. An array, Map or Set read through a cell is read as it goes: what the
  body adds to it is still reached, which the kernel's queues rely on.
  """
  @spec each(term(), (term() -> step())) :: step()
  def each({:cell, _} = cell, body) do
    case Cell.open(cell) do
      list when is_list(list) -> live_list(cell, list, list, 0, body)
      collection -> live_items(cell, collection, Coll.since(collection, -1), body)
    end
  end

  def each(over, body), do: plain(Arr.items(over), body)

  defp plain([], _), do: :next

  defp plain([item | rest], body) do
    with :next <- body.(item), do: plain(rest, body)
  end

  defp live_list(_, _, [], _, _), do: :next

  defp live_list(cell, all, [item | rest], i, body) do
    with :next <- body.(item) do
      now = Cell.open(cell)
      rest = if :erts_debug.same(now, all), do: rest, else: Enum.drop(now, i + 1)
      live_list(cell, now, rest, i + 1, body)
    end
  end

  defp live_items(_, _, [], _), do: :next

  defp live_items(cell, all, [{turn, item} | rest], body) do
    with :next <- body.(item) do
      now = Cell.open(cell)
      rest = if :erts_debug.same(now, all), do: rest, else: Coll.since(now, turn)
      live_items(cell, now, rest, body)
    end
  end

  @doc "`for (; go; next) body` and `while (go) body`."
  @spec while((-> boolean()), (-> step()), (-> term())) :: step()
  def while(go, body, next) do
    if go.(), do: at_least_once(go, body, next), else: :next
  end

  @doc "`do body while (go)`."
  @spec at_least_once((-> boolean()), (-> step()), (-> term())) :: step()
  def at_least_once(go, body, next) do
    with :next <- body.() do
      next.()
      while(go, body, next)
    end
  end
end
