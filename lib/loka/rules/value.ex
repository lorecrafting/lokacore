defmodule Loka.Rules.Value do
  @moduledoc "JavaScript's rules for any value: truth, comparison, text, calls and thrown errors."
  alias Loka.Rules.{Cell, Num}

  @doc "Whether `if (v)` takes the branch."
  @spec truthy(term()) :: boolean()
  def truthy(v), do: v not in [false, nil, :undefined, 0, "", :nan] and v != 0

  @doc "`v ?? other`."
  @spec coalesce(term(), (-> term())) :: term()
  def coalesce(v, other) when v in [nil, :undefined], do: other.()
  def coalesce(v, _), do: v

  @doc "A parameter's or a pattern's default, which only `undefined` takes."
  @spec default(term(), (-> term())) :: term()
  def default(:undefined, other), do: other.()
  def default(v, _), do: v

  @spec void(term()) :: :undefined
  def void(_), do: :undefined

  @doc "`typeof v`."
  @spec typeof(term()) :: String.t()
  def typeof(:undefined), do: "undefined"
  def typeof(v) when is_boolean(v), do: "boolean"
  def typeof(v) when is_binary(v), do: "string"
  def typeof(v) when is_number(v) or v in [:nan, :infinity, :neg_infinity], do: "number"
  def typeof(v) when is_function(v), do: "function"
  def typeof(_), do: "object"

  @doc "`String(v)`."
  @spec str(term()) :: String.t()
  def str(v) when is_binary(v), do: v
  def str(v) when is_number(v), do: Num.to_text(v)
  def str(nil), do: "null"
  def str(:nan), do: "NaN"
  def str(:infinity), do: "Infinity"
  def str(:neg_infinity), do: "-Infinity"
  def str(v) when v in [true, false, :undefined], do: Atom.to_string(v)
  def str(v) when is_list(v), do: join(v, ",")
  def str({:cell, _} = v), do: v |> Cell.open() |> str()
  def str(v) when is_map(v), do: "[object Object]"

  @doc "`list.join(separator)`: null and undefined are blank."
  @spec join([term()], String.t()) :: String.t()
  def join(list, separator),
    do: Enum.map_join(list, separator, &if(&1 in [nil, :undefined], do: "", else: str(&1)))

  @doc "`a + b` where either may be text."
  @spec add(term(), term()) :: number() | String.t()
  def add(a, b) when is_number(a) and is_number(b), do: Num.add(a, b)
  def add(a, b) when is_binary(a) or is_binary(b), do: str(a) <> str(b)

  @doc "`a == b`, which the kernel only uses for null or undefined."
  @spec loosely_equal?(term(), term()) :: boolean()
  def loosely_equal?(a, b) when a in [nil, :undefined], do: b in [nil, :undefined]
  def loosely_equal?(_, b) when b in [nil, :undefined], do: false

  @doc "Whether JavaScript knows `v` by which one it is, and not by what is in it."
  @spec object?(term()) :: boolean()
  def object?(v), do: is_map(v) or is_list(v) or is_tuple(v) or is_function(v)

  @doc """
  `a === b`. Two arrays, objects or functions are the same when they are one, not when their contents
  are equal. One copied into another process or into a constant is another one here, and `[]` is always
  the same one, neither of which JavaScript says.
  """
  @spec same?(term(), term()) :: boolean()
  def same?(:nan, _), do: false
  def same?({:cell, a}, {:cell, b}), do: a == b

  def same?(a, b) do
    if object?(a), do: :erts_debug.same(Cell.open(a), Cell.open(b)), else: a == b
  end

  @doc "An array or object a name holds. The compiler would write a constant one again at each use."
  @spec once(value) :: value when value: term()
  def once(v), do: v

  # Text compares by code point, JavaScript by UTF-16 unit: they differ only between a character
  # past U+FFFF and one in U+E000..U+FFFF, and the kernel's keys and ids are ASCII.
  @doc "`a < b`."
  @spec less?(term(), term()) :: boolean()
  def less?(a, b) when is_number(a) and is_number(b), do: a < b
  def less?(a, b) when is_binary(a) and is_binary(b), do: a < b
  def less?(a, b), do: ordered(a, b, &Kernel.</2)

  @doc "`a <= b`."
  @spec at_most?(term(), term()) :: boolean()
  def at_most?(a, b) when is_number(a) and is_number(b), do: a <= b
  def at_most?(a, b) when is_binary(a) and is_binary(b), do: a <= b
  def at_most?(a, b), do: ordered(a, b, &Kernel.<=/2)

  @spec more?(term(), term()) :: boolean()
  def more?(a, b), do: less?(b, a)

  @spec at_least?(term(), term()) :: boolean()
  def at_least?(a, b), do: at_most?(b, a)

  defp ordered(a, b, _) when a in [:undefined, :nan] or b in [:undefined, :nan], do: false
  defp ordered(a, b, compare), do: compare.(rank(a), rank(b))

  # {-1 | 0 | 1, number}: the infinities on either side of every number.
  defp rank(:neg_infinity), do: {-1, 0}
  defp rank(:infinity), do: {1, 0}
  defp rank(nil), do: {0, 0}
  defp rank(n) when is_number(n), do: {0, n}

  @doc "Calls a function value, with `undefined` for what `args` leaves out."
  @spec call(function(), [term()]) :: term()
  def call(f, args) when is_function(f) do
    {:arity, n} = :erlang.fun_info(f, :arity)
    apply(f, fit(args, n))
  end

  @doc "`args` as exactly `n` arguments."
  @spec fit([term()], non_neg_integer()) :: [term()]
  def fit(_, 0), do: []
  def fit([h | t], n), do: [h | fit(t, n - 1)]
  def fit([], n), do: List.duplicate(:undefined, n)

  @doc "`new KernelError(code)`."
  @spec error(String.t(), [term()]) :: map()
  def error(class, [code | _]), do: %{"class" => class, "code" => code, "message" => code}

  @doc "`v instanceof Class`."
  @spec instance?(term(), String.t()) :: boolean()
  def instance?(v, class), do: is_map(v) and Map.get(v, "class") == class

  @spec throw(term()) :: no_return()
  def throw(error), do: :erlang.throw({:js_throw, error})

  @doc "`try`: a mistake in the translated code (a raise) is never caught, only a thrown value."
  @spec attempt((-> term()), (term() -> term())) :: term()
  def attempt(body, handler) do
    try do
      {:ok, body.()}
    catch
      :throw, {:js_throw, error} -> {:thrown, error}
    end
    |> case do
      {:ok, value} -> value
      {:thrown, error} -> handler.(error)
    end
  end
end
