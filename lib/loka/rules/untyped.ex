defmodule Loka.Rules.Untyped do
  @moduledoc "Members of a value that TypeScript gives no type, picked by what the value is."
  alias Loka.Rules.{Arr, Cell, Obj, Text, Value}

  @doc "`v[key]`."
  @spec member(term(), term()) :: term()
  def member(v, key) do
    case Cell.open(v) do
      list when is_list(list) and is_integer(key) -> Arr.at(list, key)
      text when is_binary(text) and is_integer(key) -> Text.at(text, key)
      other -> Obj.get(other, Value.str(key))
    end
  end

  @doc "`v.length`."
  @spec size(term()) :: term()
  def size(v) do
    case Cell.open(v) do
      text when is_binary(text) -> Text.size(text)
      other -> Obj.get(other, "length")
    end
  end

  @doc "`v.includes(x)`."
  @spec member?(term(), term()) :: boolean()
  def member?(v, x) do
    case Cell.open(v) do
      text when is_binary(text) -> String.contains?(text, x)
      list -> Arr.member?(list, x)
    end
  end
end
