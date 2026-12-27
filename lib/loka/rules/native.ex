defmodule Loka.Rules.Native do
  @moduledoc """
  The kernel functions that are not translated, each named as in TypeScript: the canonical encoding
  and hash (`kernel/ts/src/foundation/canonical.ts`, `sha256.ts`), which the compiler already has in
  Elixir, and text order. The conformance fixtures hold both sides to one answer.
  """
  # credo:disable-for-this-file Credo.Check.Readability.FunctionNames
  alias Loka.Core.Canonical
  alias Loka.Rules.{Cell, Obj, Value}

  @doc "`SAFE`, the largest whole number the profile allows."
  @spec f_SAFE() :: pos_integer()
  def f_SAFE, do: 9_007_199_254_740_991

  @doc "Canonical text of a value; throws `invalid_canonical` for one outside the profile."
  @spec f_encode(term()) :: String.t()
  def f_encode(value) do
    case value |> Cell.settle(nil) |> bare() |> Canonical.encode() do
      {:ok, text} -> text
      {:error, code} -> fail(code)
    end
  end

  @spec f_hash(term()) :: String.t()
  def f_hash(value), do: :sha256 |> :crypto.hash(f_encode(value)) |> Base.encode16(case: :lower)

  @doc "Parses JSON by the profile, keeping each object's key order."
  @spec f_decode(term()) :: term()
  def f_decode(text) do
    case Canonical.decode(text) do
      {:ok, _} -> parse(text)
      {:error, code} -> fail(code)
    end
  end

  # A string is its UTF-8 bytes here, so the two conversions have nothing to do.
  @spec f_utf8(String.t()) :: String.t()
  def f_utf8(text), do: text

  @spec f_fromUtf8(binary()) :: String.t()
  def f_fromUtf8(bytes), do: if(String.valid?(bytes), do: bytes, else: fail(:invalid_json))

  @doc "The 32 bytes of the digest."
  @spec f_sha256(binary()) :: [byte()]
  def f_sha256(bytes), do: :sha256 |> :crypto.hash(bytes) |> :binary.bin_to_list()

  @spec f_sha256Hex(binary()) :: String.t()
  def f_sha256Hex(bytes), do: :sha256 |> :crypto.hash(bytes) |> Base.encode16(case: :lower)

  @doc "`new DataView(bytes).getUint32(at)`."
  @spec uint32([byte()], non_neg_integer()) :: non_neg_integer()
  def uint32(bytes, at), do: bytes |> Enum.slice(at, 4) |> Integer.undigits(256)

  @doc "`cmp` of validate.ts: code point order, which is the order of UTF-8 bytes."
  @spec f_cmp(String.t(), String.t()) :: -1 | 0 | 1
  def f_cmp(a, a), do: 0
  def f_cmp(a, b), do: if(a < b, do: -1, else: 1)

  @doc "`JSON.parse(text)`, keeping each object's key order."
  @spec parse(String.t()) :: term()
  def parse(text) do
    finish = fn pairs, acc -> {pairs |> Enum.reverse() |> object(), acc} end
    {value, _, ""} = JSON.decode(text, nil, null: nil, object_finish: finish)
    value
  end

  defp object(pairs), do: Obj.put_order(Map.new(pairs), for({k, _} <- pairs, do: k))

  @doc "`JSON.stringify(text)`, the only kind of value the kernel passes it."
  @spec stringify(String.t()) :: String.t()
  def stringify(text) when is_binary(text), do: f_encode(text)

  # The encoder takes plain JSON: no key order, and a whole number is an integer.
  defp bare(m) when is_map(m), do: for({k, v} <- m, k != :order, into: %{}, do: {k, bare(v)})
  defp bare(l) when is_list(l), do: Enum.map(l, &bare/1)
  defp bare(n) when is_float(n) and n == trunc(n), do: trunc(n)
  defp bare(v), do: v

  defp fail(code), do: Value.throw(Value.error("KernelError", [Atom.to_string(code)]))
end
