defmodule Loka.Rules.Num do
  @moduledoc """
  JavaScript numbers. Whole ones are integers and exact at any size, where JavaScript rounds past
  2^53; the kernel refuses a result past that before it is used (`kernel/ts/src/foundation/int.ts`).
  Arithmetic on NaN or an infinity is worked out for sums only, which is all the kernel does.
  """
  @safe 9_007_199_254_740_991

  @type t :: number() | :nan | :infinity | :neg_infinity

  @doc "`a + b` of two numbers."
  @spec add(t(), t()) :: t()
  def add(a, b) when is_integer(a) and is_integer(b), do: a + b
  def add(a, b) when is_number(a) and is_number(b), do: whole(a + b)
  def add(a, b) when a in [:nan, :undefined] or b in [:nan, :undefined], do: :nan
  def add(a, b) when is_number(b), do: a
  def add(a, b) when is_number(a), do: b
  def add(a, a), do: a
  def add(_, _), do: :nan

  @doc "`a - b`."
  @spec subtract(t(), t()) :: t()
  def subtract(a, b) when is_integer(a) and is_integer(b), do: a - b
  def subtract(a, b), do: add(a, negate(b))

  @doc "`a * b`."
  @spec multiply(number(), number()) :: number()
  def multiply(a, b), do: whole(a * b)

  @doc "`a === b` of two numbers."
  @spec equal?(term(), term()) :: boolean()
  def equal?(:nan, _), do: false
  def equal?(a, b), do: a == b

  @doc "`-n`."
  @spec negate(t()) :: t()
  def negate(:infinity), do: :neg_infinity
  def negate(:neg_infinity), do: :infinity
  def negate(n) when n in [:nan, :undefined], do: :nan
  def negate(n), do: -n

  @doc "`a / b`, a whole number when it is one."
  @spec divide(number(), number()) :: number()
  def divide(a, b) when is_integer(a) and is_integer(b) and rem(a, b) == 0, do: div(a, b)
  def divide(a, b), do: whole(a / b)

  @doc "`Math.floor(a / b)`."
  @spec floor_divide(t(), number()) :: t()
  def floor_divide(a, b) when is_integer(a) and is_integer(b), do: Integer.floor_div(a, b)
  def floor_divide(a, b), do: Kernel.floor(a / b)

  @doc "`a % b`, with the sign of `a`."
  @spec remainder(integer(), integer()) :: integer()
  def remainder(a, b), do: rem(a, b)

  @spec floor(t()) :: t()
  def floor(n) when is_number(n), do: Kernel.floor(n)
  def floor(n), do: n

  @spec ceiling(t()) :: t()
  def ceiling(n) when is_number(n), do: ceil(n)
  def ceiling(n), do: n

  @spec magnitude(t()) :: t()
  def magnitude(n) when is_number(n), do: abs(n)
  def magnitude(:nan), do: :nan
  def magnitude(_), do: :infinity

  @spec sign(number()) :: -1 | 0 | 1
  def sign(n) when n > 0, do: 1
  def sign(n) when n < 0, do: -1
  def sign(_), do: 0

  # An atom sorts after every number, so the infinities are taken out first.
  @doc "`Math.max(...all)`."
  @spec largest([t()]) :: t()
  def largest(all) do
    cond do
      Enum.any?(all, &(&1 in [:nan, :undefined])) -> :nan
      :infinity in all -> :infinity
      true -> all |> Enum.reject(&(&1 == :neg_infinity)) |> Enum.max(fn -> :neg_infinity end)
    end
  end

  @doc "`Math.min(...all)`."
  @spec smallest([t()]) :: t()
  def smallest(all), do: negate(largest(Enum.map(all, &negate/1)))

  @spec finite?(term()) :: boolean()
  def finite?(n), do: is_number(n)

  @spec integer?(term()) :: boolean()
  def integer?(n) when is_float(n), do: n == trunc(n)
  def integer?(n), do: is_integer(n)

  @spec safe_integer?(term()) :: boolean()
  def safe_integer?(n), do: integer?(n) and abs(n) <= @safe

  @doc "`String(n)`."
  @spec to_text(number()) :: String.t()
  def to_text(n) when is_integer(n), do: Integer.to_string(n)

  # Elixir turns to an exponent sooner than JavaScript, and writes it differently.
  def to_text(n) when is_float(n) do
    text = n |> whole() |> to_string()
    if text =~ "e", do: raise("no JavaScript text for #{text}"), else: text
  end

  @doc "`n.toString(base)`."
  @spec to_text(integer(), 2..36) :: String.t()
  def to_text(n, base), do: n |> Integer.to_string(base) |> String.downcase()

  # A float past the safe whole numbers stays one: its digits are not all JavaScript's.
  defp whole(n) when is_float(n) and abs(n) <= @safe and n == trunc(n), do: trunc(n)
  defp whole(n), do: n

  # ---- 32-bit operators ----

  @spec bit_and(integer(), integer()) :: integer()
  def bit_and(a, b), do: signed(Bitwise.band(a, b))

  @spec bit_or(integer(), integer()) :: integer()
  def bit_or(a, b), do: signed(Bitwise.bor(a, b))

  @spec bit_xor(integer(), integer()) :: integer()
  def bit_xor(a, b), do: signed(Bitwise.bxor(a, b))

  @spec shift_left(integer(), 0..31) :: integer()
  def shift_left(a, b), do: signed(Bitwise.bsl(a, b))

  @doc "`a >>> b`."
  @spec shift_right_zero(integer(), 0..31) :: non_neg_integer()
  def shift_right_zero(a, b), do: a |> Bitwise.band(0xFFFFFFFF) |> Bitwise.bsr(b)

  @doc "`Math.imul(a, b)`."
  @spec multiply_32(integer(), integer()) :: integer()
  def multiply_32(a, b), do: signed(a * b)

  defp signed(n) do
    <<n::signed-32>> = <<n::32>>
    n
  end
end
